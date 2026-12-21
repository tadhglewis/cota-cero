import {today,dailyResult} from './daily.js'
import {Ride} from './run.js'
import {DT} from './dynamics.js'
import {leaderboard,medalFor,splitsFor,meeting} from './series.js'
import {writeSave,recordResult,recordSector} from './storage.js'
import {clamp} from './math.js'
import {COURSES} from './route.js'

// Presentation and controls can pause a race, but every change to the
// clock, gates and countdown passes through this fixed-step transaction.
export function createRace(m,play=()=>{},storage){
  function persist(){return m.testing||writeSave(m,storage)}
  function introDone(){
    if(m.phase!=='intro')return
    m.settings.intro=true
    persist()
    m.coach=0
    m.phase='lights'
    play({type:'countdown',count:3})
  }
  function start(mode='practice',index=0,{retry=false,teach=false,direct=false}={}){
    // Prepare all rivals before the countdown so a split never pays
    // the cost of recording a ghost in the middle of the descent.
    meeting(m.line)
    m.ride=new Ride(m.line,mode==='practice'?index:0)
    const {b}=m.ride
    m.section=m.ride.index
    m.mode=mode
    m.phase=direct?'live':retry?m.section?'live':'armed':
      !m.section&&(!m.settings.intro||teach)&&!m.auto?'intro':'lights'
    m.tutorial=m.phase==='intro'
    m.coach=0
    m.cameraTime=-5
    m.clean=!m.testing&&!m.auto&&!direct
    m.cam=m.settings.camera
    m.daily=today(m)
    m.pace=m.pacer.attach(m)
    m.film=m.split=m.board=null
    m.previous=m.records[m.line]
    m.count=m.phase==='intro'||m.phase==='lights'?3/DT:0
    b.countdown=m.count*DT
    if(mode!=='race')m.warmup=null
    play({type:retry?'retry':'start'})
    if(m.phase==='lights')play({type:'countdown',count:3})
    return b
  }
  function nextHeat(){
    if(m.mode!=='warmup'||!m.board)return false
    m.warmup=m.board.result
    start('race')
    return true
  }
  function restart(which='retry'){
    if(m.mode!=='practice')return false
    const index=which==='restart'?0:which==='again'?m.ride.index:
      m.ride.section+(which==='next'?1:which==='previous'?-1:0)
    start('practice',index,{retry:true})
    return true
  }
  function crossGate(){
    const split=m.split=splitsFor(m.ride.result(),m.previous).at(-1)
    // A practice sector is complete here, even if the rider immediately
    // returns to its start. Keep the pre-run comparison intact. The full
    // classification below will re-evaluate all sectors from that snapshot.
    if(m.mode!=='practice'||!m.clean||m.auto)return
    const rec=m.records[m.line],sectors=rec.sectors.slice()
    if(recordSector(sectors,split.index,split.part)){
      m.records[m.line]={...rec,sectors}
      persist()
    }
  }
  function classify(){
    const result=m.ride.result()
    const splits=splitsFor(result,m.previous)
    const {time,line,partial}=result
    const board=m.board={result,splits,previous:m.previous,field:leaderboard(line,partial?0:time),
      medal:partial?0:medalFor(line,time),saved:true,updated:null}
    if(m.clean&&!m.auto){
      // Leave the old splits alone. Both the HUD and the report compare
      // against this snapshot, even when every personal record changes.
      m.records[line]={...m.previous,sectors:[...m.previous.sectors]}
      const change=board.updated=recordResult(m,result,m.mode)
      if(!partial)board.daily=dailyResult(m.daily,time,m.records[line])
      if(change.time)board.saved=m.pacer.save(m.ride)
      board.saved=persist()&&board.saved
    }
    if(!board.daily)board.daily=partial?null:dailyResult(m.daily,time)
    m.split=splits.at(-1)
    m.phase='runout'
    m.runout=0
  }
  function tick(input){
    const {ride,phase}=m
    const {b}=ride
    if(phase==='intro'){
      const {steer=0,front=0,rear=0,pump,pedal}=input
      b.steer+=.095*(steer-b.steer)
      b.front=front
      b.rear=rear
      b.preload+=.065*(Number(!!pump)-b.preload)
      if(m.coach===0&&Math.abs(steer)>.27||m.coach===1&&Math.max(front,rear)>.27){
        m.coach++
        play('select')
      }
      if(pedal>.12||m.auto)introDone()
      return
    }
    if(phase==='lights'){
      b.countdown=--m.count*DT
      if(m.count%120===0)play({type:'countdown',count:b.countdown})
      if(!m.count)m.phase='live'
      return
    }
    if(phase==='armed'){
      if(!(input.pedal>.02||m.auto))return
      m.phase='live'
    }
    if(m.phase!=='live')return
    if(m.auto)m.clean=false
    for(const e of ride.advance(input)){
      play(e)
      if(e.type==='split')crossGate()
      if(e.type==='finish')classify()
    }
  }
  return {start,restart,nextHeat,introDone,tick,persist}
}

// Braking zone after the timing mat. A separate pose keeps the clock,
// distance and recording fixed at the exact finish, even on a fast run.
export function runout(ride,t){
  const {b}=ride
  const distance=Math.min(10,b.speed*.68)
  const stop=Math.min(1.78,2*distance/Math.max(.01,b.speed))
  const v=1-clamp(t/Math.max(.01,stop))
  const d=distance*(1-v*v)
  return {...b,s:COURSES[b.line].finish+d,runout:t,front:1,speed:v*b.speed,
    lean:b.lean*v,steer:b.steer*v,pedal:0,shift:-.46*v,crank:b.crank+1-v,
    wheel:b.wheel+d/.36,frontWheel:b.frontWheel+d/.36,rearWheel:b.rearWheel+d/.36}
}
