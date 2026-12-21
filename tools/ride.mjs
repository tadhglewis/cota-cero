// This harness holds the same controls as the player. Perturb them at
// human time scales, leaving the physics, contact model and clock alone.
import {COURSES,bounds,sectionAt} from '../src/route.js'
import {DT,step,pilot,spawn,BAR} from '../src/dynamics.js'
import {random,clamp} from '../src/math.js'

export function run(line,options={}) {
  const b=spawn(line,options.start||0,options.speed||0),rng=random(options.seed??42)
  let bias=0,maxDev=0,maxSpeed=0,air=0,minClear=Infinity
  const events=[],splits=[],stations=COURSES[line].sections
  let section=sectionAt(line,b.s)
  for(let i=0;i<300/DT&&!b.finished&&!options.stop?.(b);i++){
    const input=pilot(b,options)
    if(options.noise){
      if(i%19===0)bias=(rng()-.5)*2*options.noise
      input.steer=clamp(input.steer+bias,-1,1)
    }
    const last=b.s
    step(b,input)
    if(stations[section+1]?.s<=b.s){
      section++
      splits.push(b.time-(b.s-stations[section].s)*DT/(b.s-last))
    }
    const {left,right}=bounds(line,b.s)
    const clear=Math.min(b.x-left,right-b.x)-BAR
    minClear=Math.min(minClear,clear)
    maxDev=Math.max(maxDev,Math.abs(b.x)/b.width*2)
    maxSpeed=Math.max(b.speed,maxSpeed)
    for(const e of b.events) {
      if(e.type==='land')air+=e.air
      events.push({time:b.time,...e,s:b.s,v:b.speed,x:b.x,clear,section})
    }
    options.tick?.(b,input)
  }
  return {finished:b.finished,crashes:b.crashes,brushes:b.brushes,s:b.s,time:b.time,events,maxSpeed,maxDev,air,minClear,splits:[...splits,b.time]}
}

// Isolate the lip. The bike flies with the world heading it brings to
// the ramp. Any scrape, missed landing or short stair jump fails.
export function checkFeature(line,f,speed,load=0) {
  const b=spawn(line,f.s-.01,speed,(f.side||0)*.96)
  b.preload=load
  let result={}
  for(let i=0;i<4/DT&&!b.crash&&!b.finished;i++){
    step(b,{pump:load>0})
    for(const e of b.events)if(e.type==='land'){
      result={air:e.air,impact:e.impact,grade:e.grade,landing:b.s-f.s}
    }
    if(result.landing)break
  }
  const passed=!b.crash&&!b.brushes&&!!result.air&&result.landing>=f.span
  return {passed,...result,reason:b.crash||(b.brushes?'wall':result.landing<f.span?'short':'')}
}
export function ranges(line,f,load=0,min=3,max=26,delta=.5) {
  const windows=[]
  let current
  for(let v=min;v<=max;v+=delta){
    const {passed}=checkFeature(line,f,v,load)
    if(!passed){current=null;continue}
    if(!current){current=[v,v];windows.push(current)}
    current[1]=v
  }
  return windows
}

export function contacts(line,n,noise,options={}){
  let crashes=0,brushes=0,finishes=0,time=0
  const sections=COURSES[line].sections.map(s=>({name:s.name,crashes:0,brushes:0}))
  for(let j=0;j<n;j++){
    const sim=run(line,{...options,noise,seed:j*3731+555})
    if(sim.finished){finishes++;time+=sim.time}
    for(const e of sim.events){
      if(e.type==='scrape'){brushes++;sections[e.section].brushes++}
      if(e.type==='crash'){crashes++;sections[e.section].crashes++}
    }
  }
  return {noise,n,finishes,mean:time/finishes,crashes,brushes,sections:sections.filter(s=>s.crashes||s.brushes)}
}
if(process.argv[1]?.endsWith('ride.mjs')){
  const n=Number(process.argv[2]||0)
  for(const l of COURSES){
    for(const [note,options] of Object.entries({steady:{light:false,pace:.92},baseline:{},stairs:{stairs:true},kerbs:{cut:true},wall:{wall:true},attack:{fast:true}})){
      const r=run(l.id,options)
      console.log(l.name,note,r.finished?'finished':'DNF',r.time.toFixed(3)+'s','air',r.air.toFixed(2)+'s',
        'peak',Math.round(r.maxSpeed*3.6)+'km/h','brushes',r.brushes,'crashes',r.crashes,'margin',r.minClear.toFixed(2))
    }
    for(const f of l.jumps)console.log((f.kind+' '+f.s).padEnd(20),ranges(l.id,f).map(w=>w.join('–')).join(', ')||'none','m/s')
    if(n>0)for(const noise of [.10,.25,.45])console.log(contacts(l.id,n,noise))
  }
}
