import {COURSES} from './route.js'
import {DT,materials} from './dynamics.js'

// Pose stream independent of future changes to the handling model. We
// preserve the exact crossing time, plus both sides of a crash or recovery.
// The rest uses regular 20 Hz samples, rising to 30 Hz in the air.
const VERSION=2,HEADER=20,MAX_SECONDS=600,MAX_ROWS=21500
const key=line=>'cotacero.ghost.'+VERSION+'.'+line
const lineOK=line=>Number.isInteger(line)&&line>=0&&line<COURSES.length
const surfaces=Object.keys(materials)
const crashes=['','wall','car','pole','van','door','edge','landing','drop','stair','bus','plaza','roof','freight','container','whale','flowers']
const landings=['','clean','heavy','sketchy','crash']
const tricks=['','nohand','tailwhip','whip']
const wide=['x','y','s','crank','frontWheel','rearWheel']
const scaled=Object.entries({
  speed:256,vy:256,airHeight:256,airTime:120,crashTime:120,
  heading:1024,yaw:1024,pitch:1024,bodyPitch:1024,
  lean:10000,steer:20000,shift:20000,gaze:20000
})
const unit=['compression','crouch','preload','skid','frontSlide','wobble','front','rear','pedal','trickPhase','scrape','light']
const ROW=13+wide.length*4+scaled.length*2+unit.length
const MAX_CHARS=8+4*Math.ceil((HEADER+MAX_ROWS*ROW)/3)

function check(text){
  let n=2166136261
  for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619)
  return (n>>>0).toString(16).padStart(8,'0')
}
function validPose(f){
  return lineOK(f.line)&&typeof f.grounded==='boolean'&&surfaces.includes(f.surface)&&
    crashes.includes(f.crash)&&landings.includes(f.landing)&&tricks.includes(f.trick)&&
    Math.abs(f.x)<20&&f.y>-200&&f.y<500&&f.s>=0&&f.s<=COURSES[f.line].finish+.001&&
    f.crank>=0&&f.crank<10000&&f.frontWheel>=0&&f.frontWheel<70000&&
    f.rearWheel>=0&&f.rearWheel<70000&&Math.abs(f.side)<=1
}
function boundary(a,b){
  return a.trick!==b.trick||a.grounded!==b.grounded||a.crash!==b.crash||
    a.surface!==b.surface||Math.abs(a.compression-b.compression)>.14||a.scrape<b.scrape
}
function encode(ride,r){
  const source=ride.frames
  if(!Array.isArray(source)||source.length<2||r.time>MAX_SECONDS)return null
  const first=source[0],last=source.at(-1)
  if(first.time!==0||first.s!==0||!last.finished||last.line!==r.line||last.time!==r.time||
     last.s!==COURSES[r.line].finish)return null

  const frames=source.filter((f,i)=>i===0||i===source.length-1||
    Math.round(f.time/DT)%(f.grounded?6:4)===0||
    boundary(source[i-1],f)||boundary(f,source[i+1]))
  if(frames.length>MAX_ROWS)return null
  const bytes=new Uint8Array(HEADER+ROW*frames.length)
  const data=new DataView(bytes.buffer)
  data.setUint8(0,VERSION)
  data.setUint8(1,r.line)
  data.setUint16(2,frames.length)
  data.setFloat64(4,r.time)
  data.setFloat64(12,last.s)
  let pos=HEADER,previous=-1
  for(const f of frames){
    const tick=f===last?Math.round(ride.ticks):Math.round(f.time/DT)
    const pose=f.catchPose&&f.time-f.catchPose.time<.2?f.catchPose:null
    if(!Number.isInteger(tick)||tick<=previous||tick-previous>6||!validPose(f)||
        f.finished!==(f===last)||f.line!==r.line)return null
    previous=tick
    data.setUint32(pos,tick)
    pos+=4
    bytes[pos++]=f.side+1
    bytes[pos++]=Number(f.grounded)
    bytes[pos++]=surfaces.indexOf(f.surface)
    bytes[pos++]=landings.indexOf(f.landing)
    bytes[pos++]=tricks.indexOf(f.trick)
    bytes[pos++]=crashes.indexOf(f.crash)
    const age=pose?Math.round((f.time-pose.time)/DT):0
    bytes[pos++]=pose?tricks.indexOf(pose.name):0
    bytes[pos++]=pose?Math.round(255*pose.phase):0
    bytes[pos++]=age
    for(const field of wide){
      data.setFloat32(pos,f[field])
      pos+=4
    }
    for(const [field,scale] of scaled){
      const value=Math.round(f[field]*scale)
      if(!Number.isFinite(value)||Math.abs(value)>32767)return null
      data.setInt16(pos,value)
      pos+=2
    }
    for(const field of unit){
      const v=f[field]
      if(!(v>=0&&v<=1))return null
      bytes[pos++]=Math.round(255*v)
    }
  }
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const text=btoa(binary)
  return check(text)+text
}

function decode(raw,line,expected){
  if(typeof raw!=='string'||raw.length<8||raw.length>MAX_CHARS)return null
  const text=raw.slice(8)
  if(check(text)!==raw.slice(0,8))return null
  let binary
  try{binary=atob(text)}catch{return null}
  if(binary.length<HEADER)return null
  const bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  const data=new DataView(bytes.buffer)
  const count=data.getUint16(2),duration=data.getFloat64(4),end=data.getFloat64(12)
  if(bytes[0]!==VERSION||bytes[1]!==line||count<2||count>MAX_ROWS||HEADER+ROW*count!==bytes.length||
     !(duration>0&&duration<=MAX_SECONDS)||end!==COURSES[line].finish||
     (expected!==undefined&&duration!==expected))return null
  let pos=HEADER,previous=-1
  const frames=[]
  for(let i=0;i<count;i++){
    const tick=data.getUint32(pos)
    if(i===0?tick!==0:tick<=previous||tick-previous>6)return null
    previous=tick
    pos+=4
    const side=bytes[pos++]-1,ground=bytes[pos++]
    const surface=surfaces[bytes[pos++]],landing=landings[bytes[pos++]],trick=tricks[bytes[pos++]]
    const crash=crashes[bytes[pos++]],caught=tricks[bytes[pos++]],phase=bytes[pos++]/255,age=bytes[pos++]
    if(ground>1||caught===undefined||age>25||age>tick)return null
    const f={time:tick*DT,line,grounded:!!ground,surface,landing,trick,crash,side,
      catchPose:caught?{name:caught,phase,time:(tick-age)*DT}:null,finished:i===count-1}
    for(const field of wide){
      f[field]=data.getFloat32(pos)
      pos+=4
    }
    for(const [field,scale] of scaled){
      f[field]=data.getInt16(pos)/scale
      pos+=2
    }
    for(const field of unit)f[field]=bytes[pos++]/255
    f.wheel=f.frontWheel
    if(!validPose(f))return null
    frames.push(f)
  }
  const last=frames.at(-1)
  if(frames[0].s!==0||Math.abs(last.s-end)>.001||duration<=frames.at(-2).time||
    last.time<duration-1e-7||last.time-duration>DT+1e-7)return null
  last.s=end
  last.time=duration
  return {line,frames,duration}
}

export function readGhost(line,seconds,storage){
  if(!lineOK(line)||!Number.isFinite(seconds)||seconds<=0||seconds>MAX_SECONDS)return null
  try{return decode((storage??globalThis.localStorage).getItem(key(line)),line,seconds)}
  catch{return null}
}
export function writeGhost(ride,storage){
  try{
    const r=ride.result()
    if(!lineOK(r.line)||!r.finished||r.partial||!(r.time>0&&r.time<=MAX_SECONDS))return false
    const store=storage??globalThis.localStorage
    const name=key(r.line),existing=decode(store.getItem(name),r.line)
    if(existing&&existing.duration<=r.time)return false
    const value=encode(ride,r)
    if(!value)return false
    store.setItem(name,value)
    return true
  }catch{return false}
}
