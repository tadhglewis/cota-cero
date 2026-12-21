import {replayState} from './run.js'
import {clamp,mix,smooth} from './math.js'
import {COURSES} from './route.js'
import {meeting} from './series.js'
import {readGhost,writeGhost} from './ghost.js'

// Use the first crossing of a station. A crash sets the rider back several
// metres, so only the latest time is monotone, not the raw station array.
const indexes=new WeakMap()
function crossingIndex(frames){
  let route=indexes.get(frames)
  if(!route){
    route=[]
    for(const f of frames)if(!route.length||f.s>route.at(-1).s)route.push(f)
    indexes.set(frames,route)
  }
  return route
}
export function clockAt(frames,s){
  const route=crossingIndex(frames)
  let lo=0,hi=route.length-1
  if(s<=route[0].s)return route[0].time
  if(s>=route[hi].s)return route[hi].time
  while(hi-lo>1){
    const i=(lo+hi)>>1
    if(route[i].s<s)lo=i
    else hi=i
  }
  const a=route[lo],b=route[hi]
  // At the point of a crash, use the rider's return rather than spreading
  // the entire recovery delay over the first few metres of approach.
  if(b.time-a.time>.3)return b.time
  return mix(a.time,b.time,clamp((s-a.s)/Math.max(.00001,b.s-a.s)))
}

export function paceFrame(pace,b){
  if(!pace||b.finished)return null
  const {track,offset}=pace
  if(track.line!==b.line)return null
  const {frames,duration}=track
  const time=b.time+offset
  pace.delta=time-clockAt(frames,b.s)
  if(time>=duration||b.crash)return null
  const pose=replayState(frames,time)
  const ahead=pose.s-b.s
  const opacity=smooth(1.45,5.1,ahead)*(1-smooth(46,85,ahead))*(1-smooth(duration-.28,duration,time))
  return opacity>.01?{pose,opacity}:null
}

export function createPacer(storage){
  const bests=[]
  function best(m,line){
    const time=m.records[line].time
    if(!time)return null
    if(bests[line]?.duration!==time)bests[line]=readGhost(line,time,storage)
    return bests[line]
  }
  function attach(m){
    const {line,ride}=m
    const kind=m.settings.ghost
    if(!ride||kind==='off')return null
    if(kind==='daily'){
      const track=m.daily?.track
      if(!track||track.line!==line)return null
      return {kind,track,offset:track.splits[ride.index-1]??0,delta:0,name:''}
    }
    const own=kind==='best',index=Number(kind.slice(-1))-1
    const track=own?best(m,line):meeting(line).rivals[index]
    if(!track)return null
    const splits=own?m.records[line].splits:track.splits
    const offset=splits[ride.index-1]??clockAt(track.frames,ride.gate.s)
    return {kind,track,offset,delta:0,name:own?'':meeting(line).riders[index].name}
  }
  return {
    attach,best,
    save(ride){
      const {b,line}=ride
      if(!b.finished||ride.index)return false
      // A valid new record remains raceable even when persistence is denied.
      bests[line]={line,duration:b.time,frames:ride.frames.slice()}
      return writeGhost(ride,storage)
    }
  }
}
