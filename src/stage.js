import {releasePaint} from './city/swatches.js'
import {debris} from './debris.js'
import {sceneShot} from './showcase.js'
import {paceFrame} from './pace.js'
import {createGhost} from './bike/ghost.js'
import {createGuide} from './guide.js'
import * as T from 'three'
import {createCoast} from './coast.js'
import {createEvent} from './event.js'
import {setLight} from './light.js'
import {createSun,bakeSun} from './sun.js'
import {createLens,pose} from './camera.js'
import {createBike} from './bike.js'
import {createCity} from './city.js'

// A city owns all its generated meshes and textures. Retain just one,
// sharing the renderer, camera and lens across the two races.
function recycle(scene,detach=true){
  const resources=new Set()
  function keep(item){if(item?.dispose)resources.add(item)}
  function material(mat){
    if(!mat||resources.has(mat))return
    if(Array.isArray(mat)){mat.forEach(material);return}
    keep(mat)
    for(const item of Object.values(mat))if(item?.isTexture)keep(item)
    if(mat.uniforms)for(const {value} of Object.values(mat.uniforms))if(value?.isTexture)keep(value)
  }
  scene.traverse(obj=>{
    keep(obj.geometry)
    if(obj.isInstancedMesh)keep(obj)
    material(obj.material)
    material(obj.customDepthMaterial)
    keep(obj.shadow?.map)
  })
  for(const resource of resources)resource.dispose()
  if(detach)scene.clear()
}

export function stage(m,params) {
  const canvas=document.createElement('canvas')
  canvas.addEventListener('webglcontextcreationerror',()=>{
    const entry=document.querySelector('#entry small')
    if(entry)entry.textContent=m.settings.locale==='zh'?'此裝置無法啟動 WebGL 2，請啟用硬體加速。':'WebGL 2 unavailable. Check hardware acceleration.'
  })
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  canvas.id='world'
  document.body.append(canvas)
  const lens=createLens(renderer)
  const camera=new T.PerspectiveCamera(90,1,.063,8000)
  let line,light,scene,sun,baked,city,coast,event,bike,grit,guide,frame,ghost,warmed
  function load(index){
    if(index===line)return
    if(scene){
      baked.dispose()
      recycle(scene)
      renderer.renderLists.dispose()
    }
    line=index
    ghost=frame=null
    warmed=false
    scene=new T.Scene()
    scene.background=new T.Color()
    scene.fog=new T.FogExp2(0xadc6e8,.00024)
    tuneLight()
    sun=createSun(scene)
    city=createCity(scene,line)
    event=createEvent(scene,line,city.stands)
    bike=createBike()
    baked=bakeSun(renderer,scene,m.settings.quality,bike.root,line,event.shade,city.lamps)
    coast=createCoast(scene,line)
    scene.add(bike.root)
    grit=debris(scene)
    guide=createGuide(scene,line)
    resize()
  }
  function tuneLight(){
    light=m.settings.light
    setLight(light)
    scene.background.set(light==='dusk'?0xff9466:0x5b9cee)
    if(light==='dusk')scene.fog.color.setRGB(.54,.268,.195)
    else scene.fog.color.set(0xadc6e8)
  }
  load(m.line)
  function resize(){
    const {quality}=m.settings
    sun.detail(quality)
    baked.detail(quality)
    const low=quality==='low',medium=quality==='balanced'
    const w=innerWidth,h=innerHeight
    const pixels=low?890000:medium?1700000:2300000
    const cap=low?(m.coarse?1:.75):medium?(m.coarse?Math.min(devicePixelRatio,1.5):.9):Math.min(devicePixelRatio,m.coarse?2:1.5)
    const scale=Math.min(Math.sqrt(pixels/(w*h)),cap)
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    const budget=Math.min(1.28,Math.sqrt(pixels/(canvas.width*canvas.height)))
    const supersample=quality==='high'?T.MathUtils.clamp(+params.get('ss')||budget,.9,1.5):1
    lens.resize(canvas.width*supersample,canvas.height*supersample,low?0:medium?2:4)
    if(!warmed&&params.get('warm')!=='0'){
      lens.warm(scene,camera)
      warmed=true
    }
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function draw(b,dt,ui) {
    if(b.line!==line)load(b.line)
    if(m.settings.light!==light){
      tuneLight()
      sun.refresh()
      baked.detail(m.settings.quality)
    }
    bike.kit(m.settings.kit||0)
    const warp=pose(camera,bike,b,m.cam,m.settings.distortion,m.settings.shake)
    const aim=m.cam==='scene'?sceneShot(camera,b,m.shot):null
    grit(b,bike,m.cam)
    if(m.pace&&!ghost){
      ghost=createGhost()
      scene.add(ghost.root)
    }
    const live=m.screen==='ride'
    if(ghost){
      const rival=live&&paceFrame(m.pace,b)
      if(rival)ghost.show(rival.pose,rival.opacity)
      else ghost.hide()
    }
    guide(b,!!(m.hud&&m.settings.guide&&live&&['helmet','chase'].includes(m.cam)),m.settings.attack)
    city.update(b,dt,camera,m.settings.quality)
    coast.update(b,dt,camera,m.settings.quality)
    event.update(b,dt,camera,m.settings.quality)
    sun.follow(aim?{position:aim}:bike.root)
    renderer.info.reset()
    lens.render(scene,camera,b,warp,m.cam==='helmet')
    ui.tick(b)
    frame=b
  }
  function memory(detail=false){
    // Typed array bytes retained for geometry in this scene. Static
    // shadow casters reuse positions and indices. Count each buffer once.
    const sizes={}
    if(detail){
      const seen=new Set()
      function tally(name,attr){
        const a=attr?.array
        if(!a||seen.has(a.buffer))return
        seen.add(a.buffer)
        sizes[name]=(sizes[name]||0)+a.buffer.byteLength
      }
      scene.traverse(obj=>{
        const g=obj.geometry
        if(!g)return
        tally('index',g.index)
        for(const [name,a] of Object.entries(g.attributes))tally(name,a)
        tally('matrices',obj.instanceMatrix)
        tally('tints',obj.instanceColor)
      })
      sizes.total=Object.values(sizes).reduce((n,b)=>n+b,0)
    }
    return {line,light,city:{lamps:city.lamps.count,trees:city.trees,total:city.total,mapped:city.mapped,spectators:city.stands.length},...renderer.info.memory,programs:renderer.info.programs.length,
      resolution:[canvas.width,canvas.height],moving:sun.light.shadow.mapSize.x,...(detail?{bytes:sizes}:{})}
  }
  canvas.addEventListener('webglcontextlost',()=>{
    warmed=false
    lens.release()
    baked.release()
    // Three attaches dispose callbacks to the objects it uploads. Drop
    // the old context's callbacks now. Retain the scene and CPU arrays
    // so the restored context can upload the same street and light rig.
    recycle(scene,false)
    releasePaint()
    sun.light.shadow.map=null
  })
  canvas.addEventListener('webglcontextrestored',resize)
  return {renderer,canvas,camera,get line(){return line},get scene(){return scene},load,resize,draw,memory,get frame(){return frame}}
}
