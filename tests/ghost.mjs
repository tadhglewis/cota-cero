import assert from 'node:assert/strict'
import {Ride,replayState,checkpoints} from '../src/run.js'
import {clockAt,createPacer,paceFrame} from '../src/pace.js'
import {meeting,leaderboard,medalFor,splitsFor,ms,clock,difference,gap,practiceTarget} from '../src/series.js'
import {DT,pilot} from '../src/dynamics.js'
import {readSave,recordResult,writeSave} from '../src/storage.js'
import {readGhost,writeGhost} from '../src/ghost.js'

export function memory(){
  const data=new Map()
  return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}
}

function checkReplay(ride,ghost){
  const {frames,duration,line}=ghost
  assert.equal(line,ride.line)
  assert.equal(duration,ride.b.time)
  assert.equal(frames[0].time,0)
  assert.equal(frames.at(-1).time,duration)
  assert.equal(frames.at(-1).s,ride.b.s)
  assert.ok(frames.length<ride.frames.length/2)
  for(let i=1;i<frames.length;i++){
    const gap=frames[i].time-frames[i-1].time
    assert.ok(gap>0&&gap<=6*DT+1e-6)
  }
  for(let s=0;s<ride.b.s;s++){
    assert.ok(Math.abs(clockAt(ride.frames,s)-clockAt(frames,s))<.003)
  }
  // Compare every original 60 Hz pose with the decoded interpolation.
  for(const f of ride.frames){
    const g=replayState(frames,f.time)
    for(const k of ['grounded','surface','line','trick','crash','finished'])assert.equal(g[k],f[k])
    for(const k of ['x','y','s','yaw','pitch','crank','frontWheel','rearWheel'])assert.ok(Number.isFinite(g[k]),k)
    const error=Math.hypot(g.x-f.x,g.y-f.y,g.s-f.s)
    assert.ok(error<.05,'Ghost misses pose by '+error+' at '+f.time)
  }
}

export function testGhost(test,c){
  const line=c.id,r=new Ride(line),store=memory()
  r.simulate(200)
  const t=r.b.time,result=r.result()
  assert(r.b.finished)
  test(c.name+' captures and decodes a full 60 Hz reference lap',()=>{
    assert(writeGhost(r,store))
    checkReplay(r,readGhost(line,t,store))
    assert(!writeGhost(r,store))
    assert.equal(readGhost(line,t+.001,store),null)
  })
  test('damaged recording cannot silently outrun its clock',()=>{
    const [key,v]=store.data.entries().next().value
    for(const text of ['',v.slice(8),v+' ',v.slice(0,-4),v.slice(0,243)+'!'+v.slice(244)]){
      store.setItem(key,text)
      assert.equal(readGhost(line,t,store),null)
    }
    assert(writeGhost(r,store))
  })
  test('medal times, splits and settings survive a reload',()=>{
    const m=readSave(store,'balanced')
    assert.equal(m.settings.quality,'balanced')
    Object.assign(m.settings,{camera:'chase',ghost:'rival2',locale:'zh',kit:2})
    const first=recordResult(m,result)
    assert.equal(first.time,true)
    assert.equal(m.records[line].race,0)
    assert.equal(recordResult(m,result,'race').time,false)
    assert.equal(m.records[line].race,t)
    assert(writeSave(m,store))
    assert.deepEqual(readSave(store),m)
    for(const [i,goal] of c.medals.entries()){
      assert.equal(medalFor(line,goal),i+1)
      assert.equal(medalFor(line,goal+.001),i)
    }
  })
  test('a ghost remains available in memory if local storage fails',()=>{
    const denied={getItem(){throw new Error()},setItem(){throw new Error()}}
    const m=readSave(denied)
    recordResult(m,result)
    assert.equal(writeSave(m,denied),false)
    Object.assign(m,{line,ride:new Ride(line)})
    const p=createPacer(denied)
    assert.equal(p.save(r),false)
    assert.equal(p.attach(m).track.duration,t)
  })
  test('crashes cost time and a ghost snaps back on the recovery tick',()=>{
    const a=new Ride(line)
    while(a.b.time<240&&!a.b.finished)a.advance(a.b.crashes?pilot(a.b):{pedal:1,steer:1})
    assert.ok(a.b.finished&&a.b.crashes===1)
    const recovered=a.cues.find(e=>e.type==='recover')
    const crash=a.cues.find(e=>e.type==='crash')
    const s=memory()
    assert.ok(recovered.time-crash.time>=1.59)
    assert(writeGhost(a,s))
    const {frames}=readGhost(line,a.b.time,s)
    const f=replayState(frames,recovered.time-.001),g=replayState(frames,recovered.time+.001)
    assert.ok(f.crash&&!g.crash&&f.s>g.s)
    assert.ok(Math.abs(f.s-crash.s)<.002&&Math.abs(g.s-recovered.s)<.02)
  })
  test('style does not change the race clock',()=>{
    for(const grab of ['nohand','tailwhip']){
      const a=new Ride(line)
      while(!a.b.finished&&a.b.time<200)a.advance({...pilot(a.b),grab})
      assert(a.cues.some(e=>e.type==='style'))
      assert.deepEqual(a.b.splits,r.b.splits)
    }
  })
  test('the small stair whip and full tailwhip survive a ghost save',()=>{
    const a=new Ride(line),s=memory()
    while(!a.b.finished&&a.b.time<200)a.advance({...pilot(a.b,{fast:true}),grab:'tailwhip'})
    assert(writeGhost(a,s))
    const {frames}=readGhost(line,a.b.time,s)
    for(const name of ['whip','tailwhip']){
      const f=frames.find(f=>f.trick===name&&f.trickPhase>.5)
      assert.ok(f)
      assert.equal(replayState(a.frames,f.time).trick,name)
    }
  })
  test('ghost riders drive their own times and the field ranks correctly',()=>{
    const race=meeting(line)
    assert.equal(race.rivals.length,3)
    for(const [i,track] of race.rivals.entries()){
      assert.equal(track.duration,race.riders[i].time)
      assert.equal(track.duration,track.frames.at(-1).time)
      assert.equal(track.crashes,0)
      assert.equal(track.brushes,0)
      assert.equal(leaderboard(line,track.duration-.001).place,i+1)
    }
    assert.equal(leaderboard(line,500).place,race.riders.length+1)
    const m={line,settings:{ghost:'rival1'},ride:r}
    const pace=createPacer(store).attach(m)
    assert.equal(paceFrame(pace,r.frames[0]),null)
    const following=r.frames.find(f=>replayState(pace.track.frames,f.time).s>f.s+5)
    assert(following)
    const shown=paceFrame(pace,following)
    assert(shown?.opacity>.9)
    assert.ok(pace.delta>0)
  })
  test(c.name+' official ties share places, thresholds and split colours at the posted millisecond',()=>{
    const {leader}=meeting(line),target=ms(leader.duration)/1000
    const tied=leaderboard(line,target+.00049)
    assert.equal(tied.place,1)
    assert.deepEqual(tied.rows.slice(0,3).map(x=>x.rank),[1,1,3])
    assert.equal(leaderboard(line,target+.00051).place,2)
    assert.equal(clock(59.99951),'1:00.000')
    assert.equal(difference(gap(60.00049,59.99951)),'±0.000')
    assert.equal(difference(gap(60.00051,60.00049)),'+0.001')
    assert.equal(difference(gap(59.99949,59.99951)),'−0.001')
    for(const [i,goal] of c.medals.entries()){
      assert.equal(medalFor(line,goal+.00049),i+1)
      assert.equal(medalFor(line,goal+.00051),i)
    }
    const one=splitsFor({line,start:0,splits:[60.00051]},{splits:[60.00049]})[0]
    assert.equal(one.posted.best,.001)
    assert.equal(one.best,60.00051-60.00049)
  })
  test(c.name+' a sub-millisecond tie leaves the earlier recording in place',()=>{
    const data=readSave(memory()),record=data.records[line]
    const finish=time=>({...result,time,splits:[...result.splits.slice(0,-1),time]})
    const target=ms(t)/1000
    assert.ok(recordResult(data,finish(target+.00036),'race').time)
    const change=recordResult(data,finish(target-.00036),'race')
    assert.equal(change.time,false)
    assert.equal(change.race,false)
    assert.equal(record.time,target+.00036)
    assert.equal(record.splits.at(-1),record.time)
    assert.ok(recordResult(data,finish(target-.00052),'race').time)
  })
  test(c.name+' individual sectors isolate the loss and offer a single practice gate',()=>{
    const leader=meeting(line).leader.splits
    const start=1,end=c.sections.length-1
    const base=leader.slice(start).map(t=>t-leader[0])
    const splits=base.map((t,i)=>t+(i?1.05:0))
    const old={splits:leader,sectors:leader.map((t,i)=>t-(leader[i-1]||0))}
    const run={line,start,splits}
    const marks=splitsFor(run,old)
    assert.equal(marks[1].posted.sector.best,1.05)
    assert.equal(marks.at(-1).index,end)
    assert.equal(marks.at(-1).posted.leader,1.05)
    assert.equal(marks.at(-1).posted.sector.leader,0)
    assert.deepEqual(practiceTarget(marks),{index:2,loss:1.05,column:'best'})
    assert.deepEqual(practiceTarget(splitsFor(run)),{index:2,loss:1.05,column:'leader'})
    assert.equal(practiceTarget(splitsFor({...run,splits:base},old)),null)
  })
  test('every rolling start finishes, without replacing a full-run record',()=>{
    const m=readSave(store),pb=m.records[line]
    const a=new Ride(line)
    for(const gate of checkpoints(line).slice(1)){
      a.reset(gate.index)
      a.simulate(240)
      assert.ok(a.b.finished&&!a.b.crashes&&!a.b.brushes,JSON.stringify(gate))
      assert.equal(a.b.splits.length,c.sections.length-gate.index)
      const last=splitsFor(a.result(),pb).at(-1)
      assert.equal(last.best,a.b.time-(t-r.b.splits[gate.index-1]))
      assert.equal(recordResult(m,a.result(),'race').time,false)
      assert.equal(writeGhost(a,store),false)
      assert.equal(m.records[line].time,t)
    }
  })
}
