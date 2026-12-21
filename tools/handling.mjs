// node tools/handling.mjs [trials per approach] [steering assist]
// Reproducible input experiments. The same samples are applied to both
// lines. These results measure robustness, not a human completion rate.
import {COURSES,angle,height,point,width} from '../src/route.js'
import {DT,BAR,pilot,spawn,step,targetSpeed} from '../src/dynamics.js'
import {clamp,random,wrap} from '../src/math.js'
import {run} from './ride.mjs'
const trials=Math.min(500,Math.max(1,Math.trunc(+process.argv[2])||20))
const assist=clamp(Number(process.argv[3]||.6))
const deg=180/Math.PI

export function entryTrials(line,options={},n=trials){
  const c=COURSES[line]
  const specs=[
    ...c.jumps.filter(f=>f.side).map(f=>['stairs',f.s,f.s+f.span+1,f]),
    ...c.kerbs.map(f=>['cut',f.s,f.end,f]),
    ['wall',c.wall.s+8,c.wall.end-4,c.wall]
  ]
  const base=run(line,options)
  return specs.map(([key,start,end,f])=>{
    const opt={...options,[key]:f.s}
    let approach
    const normal=run(line,{...options,tick(b){
      if(b.s<start-33)approach={...b,events:[]}
    }})
    const gain=normal.time-run(line,opt).time
    function samples(set){
      let hits=0,crashes=0,deviations=0,min=Infinity
      for(let i=0;i<n;i++){
        const b={...approach,events:[]},rng=random(51213+i*719)
        let bias=0,travelled=0
        for(let j=0;j<11/DT&&b.s<end+3&&!b.crash;j++){
          const u=pilot(b,set)
          if(j%22===0)bias=(rng()-.5)*.86
          u.steer=clamp(u.steer+bias,-1,1)
          step(b,u)
          if(b.s<start-7)continue
          min=Math.min(min,b.width*.5-Math.abs(b.x)-BAR)
          if(b.events.some(e=>e.type==='scrape'))hits++
          if(b.crash)crashes++
          if(b.grounded&&b.onKerb)travelled+=b.speed*DT
          if(!b.grounded&&key==='stairs')travelled+=DT*b.flightSpeed
          if(key==='wall'&&b.y-height(b.line,b.s)>.75)travelled+=b.speed*DT
        }
        if(set===opt&&travelled<(key==='stairs'?f.span:key==='wall'?12:3))deviations++
      }
      return {hits,crashes,deviations,clear:+min.toFixed(2)}
    }
    const a=samples(options),b=samples(opt)
    return {option:key+' '+f.s,gain:+gain.toFixed(3),safe:a.hits+a.crashes,fast:b.hits+b.crashes,
      missedLine:b.deviations,crashes:b.crashes}
  })
}

const profiles={
  'hold pedal':{auto:true},
  'late taps':{look:.52,threshold:4.6,period:.164,lag:.14,anticipate:.09,yaw:.9,x:.17},
  'react':{look:.57,threshold:4,period:.141,lag:.11,anticipate:.14,yaw:.59,x:.11,pace:1.35},
  'anticipate':{look:.65,threshold:3.7,period:.11,lag:.089,anticipate:.157,yaw:.41,x:.096,pace:1.01}
}
export function keyboard(line,p,seed,assist){
  const rng=random(seed*9577+line*9127)
  const noise=sigma=>(rng()+rng()+rng()+rng()-2)*1.73205*sigma
  const b=spawn(line),queue=[]
  let next=0,presses=0,old=0,steering=0
  const contacts=[]
  let input={pedal:1,assist}
  for(let i=0;i<270/DT&&!b.finished;i++){
    if(!p.auto&&i>=next){
      const d=clamp(b.speed*(p.look+noise(.06)),3.6,18)
      const pos=point(line,b.s,b.x),road=point(line,b.s+d,noise(p.x))
      const target=(p.pace?targetSpeed(line,b.s+b.speed*.08,p):99)+noise(.3)
      const turn=Math.min(1.88,14/Math.max(1,b.speed))
      const error=wrap(Math.atan2(road.x-pos.x,pos.z-road.z)-b.heading)-b.steer*turn*p.anticipate+noise(p.yaw)/deg
      const lag=Math.max(2,Math.round((p.lag+noise(p.lag*.18))/DT))
      queue.push({time:i+lag,input:{
        steer:b.grounded&&Math.abs(error*deg)>p.threshold?Math.sign(error):0,
        pedal:Number(b.speed<target-.37),front:Number(b.speed>target+.41),assist,
        shift:p.pace&&b.surface==='stairs'?-1:0
      }})
      next=i+Math.max(6,Math.round((p.period+noise(p.period*.2))/DT))
    }
    while(queue.length&&queue[0].time<=i)input=queue.shift().input
    if(input.steer){
      if(input.steer!==old)presses++
      steering+=DT
    }
    old=input.steer
    step(b,input)
    for(const e of b.events)if(e.type==='crash'||e.type==='scrape')contacts.push([Math.round(b.s),e.reason||'scrape'])
  }
  return {finished:b.finished,at:b.s,crashes:b.crashes,brushes:b.brushes,presses,steering,time:b.time,contacts}
}

if(process.argv[1]?.endsWith('handling.mjs')){
  console.log('Steering 150 ms tap. Time to 50% and heading after 400 ms')
  for(const speed of [6,12,18,24]){
    const b=spawn(0,1,speed)
    let half
    for(let i=0;i<48;i++){
      step(b,{steer:i<18?1:0,assist})
      if(!half&&b.steer>=.5*(1-.37*assist))half=b.time
    }
    console.log(speed+' m/s',Math.round(half*1000)+' ms',(wrap(b.heading-angle(0,0))*deg).toFixed(1)+'°')
  }
  for(const {id,name} of COURSES){
    console.log(name,'assist',assist,'trials',trials)
    for(const [label,p] of Object.entries(profiles)){
      const runs=Array.from({length:p.auto?1:trials},(_,i)=>keyboard(id,p,i,assist))
      const mean=key=>+(runs.reduce((a,r)=>a+r[key],0)/runs.length).toFixed(1)
      console.log(label,'finished',runs.filter(r=>r.finished).length+'/'+runs.length,'time',mean('time'),
        'presses',mean('presses'),'crashes',mean('crashes'),'brushes',mean('brushes'))
      if(!runs[0].finished||p.auto)console.log('at '+Math.round(runs[0].at),runs[0].contacts.slice(-10))
    }
    if(!process.argv.includes('--keyboard'))console.table(entryTrials(id))
  }
}
