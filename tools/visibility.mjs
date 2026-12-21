// Sight-line audit for the real camera, posed rider and district meshes.
// node tools/visibility.mjs
// node tools/visibility.mjs --view chase,auto --deep --json
// node tools/visibility.mjs --surface --deep --strict
// node tools/visibility.mjs --line 1 --view chase,auto --surface --strict
// node tools/visibility.mjs --run attack --from 90 --to 145 --frames --json
//
// Node only. Textures are not rasterised. Statically posed, double-sided
// geometry includes roads, poles, doors, cables, parked vehicles, trees,
// gate frames and barriers. Exclude transparent transfers, animated crowds,
// dogs, moving lift cars and particles. Treat foliage as solid triangles.
import * as T from 'three'
import {createCity} from '../src/city.js'
import {createEvent} from '../src/event.js'
import {createBike} from '../src/bike.js'
import {pose} from '../src/camera.js'
import {productionCamera} from '../src/filming.js'
import {sceneShot} from '../src/showcase.js'
import {runout} from '../src/race.js'
import {COURSES,height,sectionAt,bounds,point,gapAt,bank} from '../src/route.js'
import {nearest} from '../src/ground.js'
import {smooth} from '../src/math.js'
import {spawn,DT,BAR} from '../src/dynamics.js'
import {run} from './ride.mjs'

const round=x=>Math.round(x*1000)/1000
const vector=()=>new T.Vector3()
const xyz=p=>p.toArray().map(round)

// Construct the full scene exactly once, including procedural buildings
// and the street furniture. Only canvas painting needs a stand-in. Restore
// both globals before returning, including when a scene constructor throws.
function sceneFor(line){
  const names=['document','Path2D'],prior=names.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
  const noop=()=>{},gradient=()=>({addColorStop:noop})
  const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  const brush=new Proxy({
    createLinearGradient:gradient,createRadialGradient:gradient,
    measureText:s=>({width:String(s).length*18}),
    getImageData:(x,y,w,h)=>pixels(w,h),createImageData:pixels
  },{get:(obj,key)=>obj[key]??noop})
  try{
    globalThis.document={createElement:()=>({getContext:()=>brush})}
    globalThis.Path2D=class{constructor(){return brush}}
    const scene=new T.Scene()
    const city=createCity(scene,line)
    createEvent(scene,line,city.stands)
    return {scene,bike:createBike()}
  }finally{
    names.forEach((name,i)=>{
      if(prior[i])Object.defineProperty(globalThis,name,prior[i])
      else delete globalThis[name]
    })
  }
}

function included(o){
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent)return false
  if(/^(Road transfers|Paper streamers)/.test(o.name))return false
  for(let p=o;p;p=p.parent)if(p.name==='Street dog')return false
  return true
}

// Small bounding-volume hierarchy over world-space triangles. Split the
// triangle index array in place. The bounds and positions also work for
// long rays from a distant tracking camera, with no street-width cutoff.
export function sightLines(scene,accept=included){
  const meshes=[]
  let triangles=0
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!accept(o))return
    const g=o.geometry
    meshes.push({o,first:triangles,name:o.name||o.parent.name||'Mesh'})
    triangles+=(g.index?.count??g.attributes.position.count)/3
  })
  if(!triangles)throw Error('No static triangles to audit')
  const points=new Float32Array(9*triangles),order=new Uint32Array(triangles)
  const owners=new Uint32Array(triangles),a=vector(),b=vector(),c=vector()
  const sources=meshes.map(({o,first,name},id)=>{
    const g=o.geometry,p=g.attributes.position,indices=g.index
    const n=indices?.count??p.count
    for(let i=0;i<n;i++){
      const index=indices?indices.getX(i):i
      a.fromBufferAttribute(p,index).applyMatrix4(o.matrixWorld)
      if(!Number.isFinite(a.x+a.y+a.z))throw Error('Nonfinite vertex in '+name)
      a.toArray(points,9*first+3*i)
      if(i%3===0){const f=first+i/3;owners[f]=id;order[f]=f}
    }
    return {first,name}
  })
  let nodes=0
  function split(lo,hi,depth){
    nodes++
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
    for(let i=lo;i<hi;i++){
      const t=9*order[i]
      x=Math.min(x,points[t],points[t+3],points[t+6])
      y=Math.min(y,points[t+1],points[t+4],points[t+7])
      z=Math.min(z,points[t+2],points[t+5],points[t+8])
      X=Math.max(X,points[t],points[t+3],points[t+6])
      Y=Math.max(Y,points[t+1],points[t+4],points[t+7])
      Z=Math.max(Z,points[t+2],points[t+5],points[t+8])
    }
    // A ray parallel to and exactly on a bounding face must still enter.
    const pad=1e-7
    const node={x:x-pad,y:y-pad,z:z-pad,X:X+pad,Y:Y+pad,Z:Z+pad,lo,hi,left:null,right:null}
    if(hi-lo<=10||depth>=45)return node
    const axis=X-x>Y-y?(X-x>Z-z?0:2):(Y-y>Z-z?1:2)
    const pivot=1.5*(axis===0?X+x:axis===1?Y+y:Z+z)
    let k=lo
    for(let i=lo;i<hi;i++){
      const j=9*order[i]+axis
      if(points[j]+points[j+3]+points[j+6]<pivot){
        const id=order[i];order[i]=order[k];order[k++]=id
      }
    }
    if(k===lo||k===hi)k=(lo+hi)>>1
    node.left=split(lo,k,depth+1)
    node.right=split(k,hi,depth+1)
    return node
  }
  const root=split(0,triangles,0)
  const ray=new T.Ray(),hit=vector()
  let dx,dy,dz,lower,upper,triangle
  function visit(node){
    const o=ray.origin
    const x=(node.x-o.x)*dx,X=(node.X-o.x)*dx
    const y=(node.y-o.y)*dy,Y=(node.Y-o.y)*dy
    const z=(node.z-o.z)*dz,Z=(node.Z-o.z)*dz
    const entry=Math.max(lower,Math.min(x,X),Math.min(y,Y),Math.min(z,Z))
    const exit=Math.min(upper,Math.max(x,X),Math.max(y,Y),Math.max(z,Z))
    if(entry>exit)return
    if(node.left){
      visit(node.left);visit(node.right)
      return
    }
    for(let i=node.lo;i<node.hi;i++){
      const index=order[i],j=index*9
      a.fromArray(points,j);b.fromArray(points,j+3);c.fromArray(points,j+6)
      if(ray.intersectTriangle(a,b,c,false,hit)){
        const d=hit.distanceTo(o)
        if(d>lower&&d<upper){upper=d;triangle=index}
      }
    }
  }
  // Distances in metres. Return the first obstruction on a finite
  // segment. Keep the original triangle number for mesh inspection.
  function trace(eye,target,near=0,tail=0){
    const length=eye.distanceTo(target)
    lower=near;upper=length-tail;triangle=-1
    if(length<1e-8||upper<=lower)return null
    ray.origin.copy(eye)
    const d=ray.direction.subVectors(target,eye).multiplyScalar(1/length)
    dx=1/(d.x||1e-30);dy=1/(d.y||1e-30);dz=1/(d.z||1e-30)
    visit(root)
    if(triangle<0)return null
    const source=sources[owners[triangle]]
    return {mesh:source.name,face:triangle-source.first,distance:upper,
      remaining:length-upper,point:ray.at(upper,vector())}
  }
  return {trace,meshes:sources.length,triangles,nodes}
}

function objectName(hit,line){
  const {x,y,z}=hit.point,p=nearest(line,x,z)
  let kind=hit.mesh.replace(/\s-?\d+$/,'')
  if(!p)return {kind}
  const {s}=p,c=COURSES[line],door=c.house
  const h=y-height(line,s,p.x)
  if(kind==='Distribution wires')kind=h<4?'Pole':'Cable'
  if(door&&kind==='Sashes'&&s>door.s-.5&&s<door.end+.5)
    kind=Math.min(Math.abs(s-door.s),Math.abs(s-door.end))<.55?'Doorway':'House'
  if(kind==='Parked vehicles'){
    const o=c.obstacles.find(o=>s>=o.s-.6&&s<=o.end+.6)
    if(o)kind=o.kind
  }
  if(kind==='Race barriers'){
    if(s<10)kind='Hut'
    else if(Math.abs(c.finish-s)<2)kind='Arch'
    else if(c.sections.some(g=>Math.abs(g.s-s)<1))kind='Gantry'
  }
  return {kind,s:round(s),x:round(p.x),h:round(h)}
}

function build(line){
  const {scene,bike}=sceneFor(line)
  return {bike,...sightLines(scene)}
}
function part(bike,name){
  const node=bike.root.getObjectByName(name)
  if(!node)throw Error('Bike model is missing '+name)
  return node
}

// Match bike/contact.js. Tyre spin changes the wheel's local Y and Z,
// so project the bike down vector into the wheel plane via its axle.
function tread(bike,wheel,hub){
  const axle=vector().setFromMatrixColumn(wheel.matrixWorld,0).normalize()
  const down=vector().set(0,-1,0).applyQuaternion(bike.root.quaternion)
  down.addScaledVector(axle,-down.dot(axle)).normalize()
  return hub.clone().addScaledVector(down,.36)
}

// The lens pass warps the screen rectangle. Along a projected ray from
// the optical centre, compare its radius with the last visible texel.
function inFrame(camera,warp,world){
  const p=world.clone().project(camera)
  const size=Math.max(Math.abs(p.x),Math.abs(p.y))
  if(p.z< -1||p.z>1)return false
  if(!size)return true
  const k=.14*smooth(1,1.7,camera.aspect)
  const radial=((.5+k)*p.x*p.x+(.5-k)*p.y*p.y)/(size*size)
  return size<=(1-warp)/(1-warp*radial)
}

export function visibility(line=0){
  const {bike,trace,triangles,meshes,nodes}=build(line)
  const camera=new T.PerspectiveCamera(90,16/9,.063,8000)
  const head=part(bike,'Full face helmet'),chest=part(bike,'Number 17')
  const rear=part(bike,'Rear wheel'),front=part(bike,'Front wheel'),bars=part(bike,'Steerer')
  function inspect(state,options={}){
    const {view='chase',aspect=16/9,director,previous}=options
    camera.aspect=aspect
    const cut=view==='auto'?productionCamera(state):{cam:view,label:view}
    const label=state.crash&&!cut.shot?'crash':cut.label
    let warp=pose(camera,bike,state,cut.cam,options.distortion,options.shake)
    if(cut.shot)sceneShot(camera,state,cut.shot)
    // To check a candidate replay shot, override the posed camera here.
    // The callback updates the live camera and returns its lens warp.
    if(director)warp=director(camera,state,bike)??0
    camera.updateMatrixWorld(true)
    bike.root.updateMatrixWorld(true)
    const eye=camera.position,forward=camera.getWorldDirection(vector())
    const hits=[],cropped=[],delta=vector()
    function record(part,hit){
      if(!hit)return
      hits.push({part,...objectName(hit,line),mesh:hit.mesh,face:hit.face,
        distance:round(hit.distance),remaining:round(hit.remaining),at:xyz(hit.point)})
    }
    function check(key,t,tail=.001){
      const cos=delta.subVectors(t,eye).normalize().dot(forward)
      const near=cos>0?camera.near/cos:0
      const hit=trace(eye,t,near,tail)
      record(key,hit)
      if(!inFrame(camera,warp,t))cropped.push(key)
      return hit
    }
    // Test the camera's movement through the mesh as well as rays to the
    // near plane. An eye can tunnel through a wall and still see the rider.
    // Consecutive trackside shots can cut between two fixed tripods. The
    // camera never travels along the chord joining those mounting points.
    const fixed=cut.shot&&label==='track'&&!director
    if(previous&&!fixed&&(!options.lastView||options.lastView===label))record('sweep',trace(previous,eye))
    if(options.envelope!==false){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>vector().set(x,y,-1).unproject(camera))
      let obstacle=trace(eye,vector().set(0,0,-1).unproject(camera))
      for(let j=0;j<4&&!obstacle;j++){
        obstacle=trace(eye,corners[j])||trace(corners[j],corners[(j+1)%4])
      }
      record('eye',obstacle)
    }
    if(cut.cam==='helmet'&&!state.crash&&!director){
      check('left',bars.localToWorld(vector().set(-.345,.063,-.043)))
      check('right',bars.localToWorld(vector().set(.345,.063,-.043)))
      check('frontHub',front.getWorldPosition(vector()))
    }else{
      check('head',head.getWorldPosition(vector()))
      check('torso',chest.localToWorld(vector().set(0,.58,0)))
      for(const [name,wheel] of [['rear',rear],['front',front]]){
        const hub=wheel.getWorldPosition(vector())
        check(name,tread(bike,wheel,hub),.035)
        check(name+'Hub',hub)
      }
    }
    return {s:round(state.s),t:round(state.time+(state.runout||0)),x:round(state.x),view:label,eye:eye.clone(),hits,cropped}
  }
  return {line,triangles,meshes,nodes,trace,inspect}
}

const profiles={
  safe:{},attack:{fast:true},sprint:{fast:true,pace:1.32},
  left:{edge:-1},right:{edge:1}
}

// A synthetic stress test, distinct from the simulated pilot lines. Sit
// two centimetres inside the handlebar limit. Ease away from door jambs
// and parked cars at up to 0.45 m of lateral travel per metre downhill.
function limits(line,s){
  let left=-Infinity,right=Infinity
  for(let i=-12;i<=12;i++){
    const v=bounds(line,s+i*.25),reach=.1125*Math.abs(i)
    left=Math.max(left,v.left-reach)
    right=Math.min(right,v.right+reach)
  }
  return {left,right}
}
function edgePose(b,side){
  const l=b.line
  const {left,right}=limits(l,b.s)
  const x=side*Math.max(0,(side<0?-left:right)-BAR-.02)
  const y=b.y+height(l,b.s,x)-height(l,b.s,b.x)
  return {...b,x,y}
}

// A good tyre support test can still miss an extra surface covering the
// riding deck. Scan down from above the wheels for protrusions > 64 mm.
// Stay .2 m inside the handlebar limit to avoid grass in the gutter.
// Stair tops use the leading edge's height instead of the smooth slope.
export function surfaceAudit(index,{deep=false,from=0,to=Infinity}={}){
  const {line}=index,c=COURSES[line],end=Math.min(to,c.finish)
  const step=deep?.05:.21,lateral=deep?.21:.4
  const intervals=[],eye=vector(),goal=vector()
  let samples=0,blocked=0
  for(let i=Math.floor(from/step);i*step<end;i++){
    const s=step*(i+.317)
    if(s<from||s>end||gapAt(line,s))continue
    const stair=c.stairs.find(f=>s>=f.s&&s<f.end)
    const run=stair?(stair.end-stair.s)/stair.count:1
    const tread=stair?stair.s+Math.floor((s-stair.s)/run)*run:s
    if(stair&&s-tread<.015)continue
    const {left,right}=limits(line,s)
    const a=Math.min(0,left+BAR+.2),b=Math.max(0,right-BAR-.2)
    const n=Math.ceil((b-a)/lateral)
    for(let j=0;j<=n;j++){
      const x=n?a+(b-a)*j/n:0,p=point(line,s,x)
      const y=stair?height(line,tread)+2.5*bank(line,s,x):p.y
      const hit=index.trace(eye.set(p.x,y+.86,p.z),goal.set(p.x,y+.064,p.z))
      samples++
      if(!hit)continue
      blocked++
      let row=intervals.at(-1)
      if(!row||s-row.end>step*1.6){
        row={start:round(s),end:round(s),count:0,rise:0}
        intervals.push(row)
      }
      row.count++
      row.end=round(s)
      if(hit.point.y-y>row.rise)Object.assign(row,{at:round(s),x:round(x),
        rise:round(hit.point.y-y),mesh:hit.mesh,face:hit.face})
    }
  }
  return {samples,blocked,intervals}
}

// Contacts at the very bottom of a tyre are often hidden by an individual
// stair nose while the hub and entire rider remain visible. Report these
// separately. Preserve even brief wheel-only hits in the JSON output.
function category(hit){
  const part=hit.part
  if(part==='sweep'||part==='eye')return 'camera'
  if(part==='rear'||part==='front')return 'tread'
  if(part.endsWith('Hub'))return 'hub'
  return 'body'
}
function intervals(line,every){
  const spans=[],current=new Map()
  function add(frame,key,hit){
    let row=current.get(key)
    if(!row||frame.view!==row.view||frame.t-row.last>Math.max(.11,every*DT*1.5)||frame.s<row.end-.5){
      row={key,view:frame.view,section:COURSES[line].sections[sectionAt(line,frame.s)].name,
        start:frame.s,end:frame.s,time:frame.t,last:frame.t,count:0,parts:[]}
      current.set(key,row)
      spans.push(row)
    }
    if(row.last!==frame.t||!row.count)row.count++
    row.end=frame.s;row.last=frame.t
    if(!row.parts.includes(hit.part))row.parts.push(hit.part)
    if(!row.worst||hit.remaining>row.worst.remaining)
      row.worst={station:frame.s,...hit}
  }
  return {spans,add}
}

// Reuse one visibility() object across multiple pilot lines and candidate
// director shots. The custom camera callback may select a shot by state.time.
export function audit(index,options={}){
  const {line}=index
  const {view='chase',profile='safe',from=0,to=Infinity,every=options.deep?1:2,
    noise=0,seed=42,crash=false,frames=false}=options
  if(!Object.hasOwn(profiles,profile))throw Error('Unknown run '+profile)
  if(!Number.isInteger(every)||every<1)throw Error('Expected a positive tick interval')
  if(!(from>=0&&to>=from))throw Error('Check --from and --to')
  const path=profiles[profile],samples=[],ranges=intervals(line,every)
  const counts={camera:0,body:0,hub:0,tread:0,crop:0}
  const hits={},cropped={}
  let previous,lastView,last,finish,n=0,total=0,blocked=0,hidden=0,crashFrames=0
  function tick(b){
    if(b.finished&&!b.runout)finish=b
    if(b.s<from||b.s>to||(b.crash&&!crash)){
      previous=null
      return
    }
    if(n++%every&&(!b.finished||b.runout))return
    const state=path.edge?edgePose(b,path.edge):b
    if(b.s<last-.1)previous=null
    const frame=index.inspect(state,{...options,previous,lastView})
    previous=frame.eye
    lastView=frame.view
    last=b.s
    total++
    if(b.crash)crashFrames++
    if(!frame.hits.length&&!frame.cropped.length)return
    const kinds=new Set(),parts=new Set()
    for(const hit of frame.hits){
      const cat=category(hit)
      parts.add(hit.part)
      kinds.add(cat)
      hits[hit.part]=(hits[hit.part]||0)+1
      ranges.add(frame,cat+' / '+hit.kind,hit)
    }
    for(const part of frame.cropped){
      cropped[part]=(cropped[part]||0)+1
      kinds.add('crop')
      ranges.add(frame,'crop',{part})
    }
    if(parts.has('torso')&&parts.has('head'))hidden++
    if(kinds.has('camera')||kinds.has('body')||kinds.has('hub'))blocked++
    for(const k of kinds)counts[k]++
    if(frames)samples.push({...frame,eye:xyz(frame.eye),crash:b.crash||undefined})
  }
  tick(spawn(line))
  const ride=run(line,{...path,noise,seed,tick,stop:b=>b.s>to})
  // Replays include braking in the square after the timing mat.
  if(finish&&view==='auto'){
    for(let i=1;i<=1.6/DT;i++)tick(runout({b:finish},i*DT))
  }
  return {view,profile,noise,seed,every,total,blocked,hidden,crashFrames,
    finished:ride.finished,crashes:ride.crashes,counts,hits,cropped,
    intervals:ranges.spans,samples:frames?samples:undefined}
}

const help=`node tools/visibility.mjs [options]
  --line 0                    Course index. Defaults to every course
  --view chase,auto           Chase and the replay cuts including runout
  --view helmet,track,drone   Other cameras. Defaults to chase
  --run safe,attack,sprint    Pilot list. Defaults to safe,attack
  --run left,right            Synthetic near-wall passes
  --deep                      Test every physics tick instead of every other
  --from 100 --to 135         Limit to a station range in metres
  --noise .25 --seed 42       Perturb the steering on simulated runs
  --crash                     Include crash camera frames
  --surface                   Also check for geometry covering the road
  --aspect 1.77778            Viewport width divided by height
  --contacts                  Print tread-only intervals in the text report
  --json                      JSON, including all intervals and culprit faces
  --frames                    Also retain individual problem frames in JSON
  --strict                    Fail for a blocked eye, body or wheel hub`

if(process.argv[1]?.endsWith('visibility.mjs')){
  const args=process.argv.slice(2),has=k=>args.includes('--'+k)
  const read=(k,otherwise)=>has(k)?args[args.indexOf('--'+k)+1]:otherwise
  if(has('help'))console.log(help)
  else {
    const lines=has('line')?[+read('line')]:COURSES.map(c=>c.id)
    const json=has('json'),views=read('view','chase').split(','),paths=read('run','safe,attack').split(',')
    if(views.some(v=>!['chase','helmet','track','drone','overview','auto'].includes(v)))throw Error('Unknown camera. See --help')
    const options={deep:has('deep'),from:+read('from',0),to:+read('to',Infinity),noise:+read('noise',0),
      seed:+read('seed',42),aspect:+read('aspect',16/9),crash:has('crash'),frames:has('frames')}
    const output=[]
    for(const line of lines){
      if(!COURSES[line])throw Error('Unknown --line. Expected '+COURSES.map(c=>c.id).join(' or '))
      const index=visibility(line)
      const {meshes,triangles}=index
      const course={line,name:COURSES[line].name,meshes,triangles,reports:[]}
      output.push(course)
      if(!json)console.log(course.name,meshes,'static meshes,',triangles,'triangles')
      if(has('surface')){
        const r=course.surface=surfaceAudit(index,options)
        if(has('strict')&&r.blocked)process.exitCode=1
        if(!json){
          console.log(r.samples,'downward rays,',r.blocked,'protrusions over 64 mm')
          if(r.blocked)console.table(r.intervals.slice(0,30))
        }
      }
      for(const view of views)for(const profile of paths){
        const r=audit(index,{...options,view,profile})
        if(has('strict')&&r.blocked)process.exitCode=1
        if(json){course.reports.push(r);continue}
        console.log(view,profile,r.total,'frames,',r.blocked,'camera, rider or hub occlusions,',
          r.hidden,'head and torso together,',r.crashes,'crashes')
        console.log('Affected frames',r.counts)
        const rows=r.intervals.filter(i=>has('contacts')||!i.key.startsWith('tread'))
        if(rows.length)console.table(rows.slice(0,30).map(i=>({
          camera:i.view,cause:i.key,start:i.start,end:i.end,frames:i.count,part:i.parts.join(','),
          at:i.worst.station,obstacle:i.worst.s,mesh:i.worst.mesh
        })))
        if(rows.length>30)console.log(rows.length-30,'more intervals. Use --json for all.')
      }
    }
    if(json)console.log(JSON.stringify(output))
  }
}
