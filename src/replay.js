import {clamp,smooth} from './math.js'
import {replayState} from './run.js'
import {productionCamera} from './filming.js'
import {runout} from './race.js'
import {COURSES} from './route.js'

export function createReplay(ride){
  const {moment}=ride
  const stop=ride.b.time
  const bus=COURSES[ride.line].jumps.find(j=>j.kind==='bus')
  const stunt=bus&&ride.cues.find(e=>e.type==='jump'&&e.lip===bus.s&&e.speed>10)
  const pass=stunt?stunt.time+bus.span/(stunt.speed*1.94):Infinity
  return {time:0,stop,pass,duration:stop+1.6,highlight:moment?moment.time-moment.air*.52:null,
    jumps:ride.cues.filter(e=>e.type==='jump').map(e=>Math.max(0,e.time-.85)),
    paused:false,rate:1,director:true,view:'auto',cam:'chase',last:0}
}
export function filmFrame(m,dt=0,play=()=>{}){
  const {film:f,ride}=m
  const near=f.highlight==null?Infinity:Math.abs(f.time-f.highlight)
  // Let the side camera see a whole pedal stroke above the bus. The
  // longest successful flight gets a deeper ramp into slow motion.
  const bus=.58*smooth(.45,.18,Math.abs(f.time-f.pass))
  f.rate=f.director?1-Math.max(bus,.71*smooth(.96,.34,near)):1
  if(!f.seeking&&!f.paused){
    f.time=Math.min(f.time+dt*f.rate,f.duration)
    if(f.time>=f.duration)f.paused=true
    if(f.last<f.time&&f.time-f.last<.18){
      for(const e of ride.cues)if(e.time>f.last&&e.time<=f.time)play(e)
    }
  }
  f.last=f.time
  const b=f.time>=f.stop?runout(ride,f.time-f.stop):replayState(ride.frames,f.time)
  const cut=f.view==='auto'?productionCamera(b):{cam:f.view,label:f.view}
  m.cam=cut.cam
  m.shot=cut.shot
  f.cam=cut.label
  return b
}
export function transport(m,cmd,value){
  const f=m.film
  switch(cmd){
    case 'pause':case 'confirm':case 'play':
      if(f.time>=f.duration){f.time=0;f.paused=false}
      else f.paused=!f.paused
      break
    case 'previous':case 'next':{
      const times=[0,...f.jumps]
      f.time=cmd==='previous'?times.findLast(t=>t<f.time-.32)??0:times.find(t=>t>f.time+.32)??f.duration
      break
    }
    case 'hero':f.time=Math.max(0,f.highlight-1.24);f.paused=false;f.director=true;f.view='auto';break
    case 'camera':case 'up':{
      const list=['auto','helmet','chase']
      f.view=list[(list.indexOf(f.view)+1)%list.length]
      break
    }
    case 'guide':case 'down':f.director=!f.director;break
    case 'left':case 'right':f.time=clamp(f.time+(cmd==='right'?3:-3),0,f.duration);break
    case 'scrub':f.time=clamp(+value||0,0,f.duration);break
  }
}
