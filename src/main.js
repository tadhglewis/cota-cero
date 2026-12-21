import {startPaint} from './city/swatches.js'
import {portDate} from './daily.js'
import {COURSES} from './route.js'
import {DT,pilot} from './dynamics.js'
import {clamp} from './math.js'
import {model,session} from './session.js'
import {createRace,runout} from './race.js'
import {createDebug} from './debug.js'
import {createUI} from './ui/index.js'
import {demo} from './showcase.js'
import {filmFrame} from './replay.js'
import {createInput} from './input.js'
import {createProbe} from './probe.js'
import {createAudio} from './audio.js'
import {stage} from './stage.js'

const params=new URLSearchParams(location.search)
const coarse=matchMedia('(pointer: coarse)').matches||params.get('touch')==='1'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const m=model(params,coarse)
// Instrumented device runs can sample a longer stretch of road per
// browser frame. This never changes the step used by the bicycle.
const playbackRate=clamp(Number(params.get('rate'))||1,1,4)
const tiles=startPaint(params.get('worker')==='0')
const sound=createAudio()
const scene=stage(m,params)
await tiles
const probe=createProbe(scene.renderer)
const race=createRace(m,sound.play)
const entry=document.getElementById('entry')
let loading=false
const action=(...args)=>{if(!loading)return controller.action(...args)}
const ui=createUI(m,action)
const controller=session(m,{ui,race,sound,resize,redraw,reset,prepare})
const input=createInput({settings:m.settings,action,capture:()=>m.capture,unlock:sound.unlock})
let prev=0,acc=0,contextLost=false,modified=true,screen='',pose
// Give the compositor a frame to show the destination first. Construct
// the new city before starting the countdown, even on slower devices.
function prepare(line,start){
  if(scene.line===line)return false
  if(loading)return true
  loading=true
  const c=COURSES[line]
  entry.querySelector('small').textContent=(m.settings.locale==='zh'?c.zh:c.name.toUpperCase())+'  /  VALPARAÍSO'
  document.body.append(entry)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    try{
      scene.load(line)
      input.clear()
      start()
      draw()
    }finally{
      entry.remove()
      loading=false
      reset()
    }
  }))
  return true
}
function redraw(){modified=true}
function reset(){
  input.setScreen(m.screen)
  prev=performance.now()
  acc=0
  modified=true
}
function resize(){
  scene.resize()
  if(m.screen==='select'||m.screen==='results')ui.draw(true)
  reset()
}
function cover(){
  return m.screen==='title'||m.screen==='kits'||m.screen==='select'||
    ['controls','settings','credits','bindings'].includes(m.screen)&&!m.stack.includes('pause')
}
function draw(dt=0){
  if(contextLost)return
  if(cover()){
    m.cam='scene'
    pose=demo(m,m.titleTime,scene.line)
  }else if(m.screen==='runout'||m.screen==='results'){
    pose=runout(m.ride,m.runout||0)
  }else if(m.screen==='replay'){
    pose=filmFrame(m,dt,sound.play)
  }else pose=m.ride.b
  scene.draw(pose,dt,ui)
  modified=false
  screen=m.screen
}
function fixed(dt){
  const u=input.read()
  acc+=dt
  while(acc>=DT){
    acc-=DT
    race.tick(m.auto?pilot(m.ride.b,m.pilot):u)
    if(m.phase==='runout'){
      controller.open('runout')
      break
    }
  }
  modified=true
}
let surveyDate,midnightCheck=0
function frame(){
  if(loading){requestAnimationFrame(frame);return}
  const start=performance.now()
  const dt=clamp((start-prev)*.001,0,.125)
  prev=start
  input.poll(m.screen)
  if(m.device!==input.device){
    const pad=m.device==='gamepad',touch=m.touch
    m.device=input.device
    // A pointer press is followed by a click on the same node. Replacing
    // a menu between those events loses the very first tap on hybrids.
    const pointer=m.device==='touch'||m.device==='mouse'
    if((!pointer||m.screen==='ride')&&(touch!==m.touch||pad!==(m.device==='gamepad'))){
      ui.draw(true)
      redraw()
    }
  }
  const active=!contextLost&&!document.hidden
  if(active){
    // The map may be left open overnight. Only the survey follows the
    // civil clock. A run and its replay use the day on its start sheet.
    if(m.screen==='select'&&!m.date&&start>=midnightCheck){
      midnightCheck=start+1000
      const today=portDate()
      if(surveyDate&&today!==surveyDate)ui.draw(true)
      surveyDate=today
    }
    if(!m.frozen){
      switch(m.screen){
        case 'ride':fixed(dt*playbackRate);break
        case 'runout':
          m.runout+=dt
          if(m.runout>2.35)controller.returnToResults()
          else redraw()
          break
        case 'replay':if(!m.film.paused&&!m.film.seeking)redraw();break
        case 'title':case 'kits':
          if(!reduced.matches){
            m.titleTime+=dt
            if(m.screen==='kits'&&m.spin)m.orbit+=dt*.22
            redraw()
          }
          break
      }
    }
    if(modified||screen!==m.screen){
      draw(m.frozen?0:dt)
      probe.sample(pose,start)
    }
  }
  const page=m.frozen||!active?'pause':m.screen==='ride'&&m.phase!=='live'?'countdown':m.screen
  if(pose)sound.update(pose,dt,{...m.settings,screen:page,camera:m.cam,
    film:m.screen==='replay'?m.film:null,shot:m.shot})
  requestAnimationFrame(frame)
}
function suspend(){
  input.clear()
  if(m.screen==='ride'&&!m.auto&&!m.frozen)controller.open('pause')
  if(m.screen==='replay'){m.film.paused=true;redraw()}
  reset()
}
addEventListener('resize',resize)
addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>document.hidden?suspend():reset())
scene.canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  contextLost=true
  suspend()
})
scene.canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;resize()})
const visible=()=>m.screen==='ride'?m.ride.b:pose
const debug=createDebug(m,{scene,ui,session:controller,draw,reset,visible,resize,probe,sound,race})
debug.controls=()=>input.read()
resize()
debug.init(params)
entry.remove()
window.game={ready:true,debug}
input.poll(m.screen)
reset()
requestAnimationFrame(frame)
