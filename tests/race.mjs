import assert from 'node:assert/strict'
import {createRace,runout} from '../src/race.js'
import {pilot,DT} from '../src/dynamics.js'
import {adjust} from '../src/ui/form.js'
import {writeSave,readSave} from '../src/storage.js'
import {createPacer} from '../src/pace.js'
import {launchCue,corners} from '../src/notes.js'
import {turnCue,caution} from '../src/ui/hud.js'
import {session} from '../src/session.js'
import {COURSES} from '../src/route.js'

function setup(){
  const log=[],data=new Map()
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const m={...readSave(storage),line:0,pacer:createPacer(storage)}
  const race=createRace(m,e=>log.push(e),storage)
  function finish(opts={}){
    for(let n=0;n<240/DT&&!m.board;n++)race.tick(pilot(m.ride.b,opts))
    assert.equal(m.phase,'runout')
    return m.board
  }
  return {race,storage,m,log,finish}
}
export function raceTests(test){
  test('Attack is opt-in, survives a guide toggle and persists locally',()=>{
    const {m,storage}=setup()
    const active=()=>[m.settings.guide,m.settings.attack]
    assert.deepEqual(active(),[true,false])
    adjust(m,'plan',1)
    assert.deepEqual(active(),[true,true])
    adjust(m,'guide',1)
    assert.deepEqual(active(),[false,true])
    writeSave(m,storage)
    m.settings=readSave(storage).settings
    adjust(m,'guide',1)
    assert.deepEqual(active(),[true,true])
    adjust(m,'plan',1)
    assert.deepEqual(active(),[false,true])
    adjust(m,'plan',1)
    assert.deepEqual(active(),[true,false])
  })
  test('Attack calls each optional stair lip and keeps the Reed brake signal',()=>{
    for(const {id:line,jumps} of COURSES)for(const lip of jumps.filter(j=>j.side)){
      const b={line,s:lip.s-10,speed:lip.attackSpeed/3.6}
      assert.equal(launchCue(b,false),undefined)
      assert.equal(launchCue(b,true),lip)
      const html=caution({phase:'live',settings:{guide:true,attack:true}},b)
      assert.ok(html.includes(lip.attackSpeed+'+ km/h'))
      assert.ok(html.includes(lip.side<0?'Left':'Right'))
    }
    const b={line:0,s:1247,speed:14}
    assert.ok(turnCue(b).urgent)
    assert.equal(launchCue(b,true),undefined)
  })
  test('interactive start, three red lamps and a green on tick 360',()=>{
    const {m,race,log}=setup()
    const b=race.start('practice')
    assert.equal(m.phase,'intro')
    race.tick({steer:1})
    assert.equal(m.coach,1)
    race.tick({front:1})
    assert.equal(m.coach,2)
    race.tick({pedal:1})
    for(let i=0;i<360;i++)race.tick({pedal:1})
    assert.deepEqual(log.filter(x=>x.type==='countdown').map(x=>x.count),[3,2,1,0])
    assert.equal(m.phase,'live')
    assert.equal(b.time,0)
    race.tick({pedal:1})
    assert.equal(b.time,DT)
  })
  test('one warm-up earns one race, both timed and neither restartable',()=>{
    const {m,race,storage,finish}=setup()
    m.settings.intro=true
    race.start('warmup',6)
    assert.equal(m.section,0)
    assert.equal(race.restart(),false)
    assert.equal(race.nextHeat(),false)
    const practice=finish()
    assert.equal(readSave(storage).records[0].race,0)
    assert.ok(practice.saved&&practice.updated.time)
    assert.equal(race.nextHeat(),true)
    assert.equal(m.mode,'race')
    assert.equal(m.pace.track.duration,practice.result.time)
    assert.equal(race.nextHeat(),false)
    assert.equal(race.restart(),false)
    const report=finish({fast:true})
    assert.equal(race.nextHeat(),false)
    assert.equal(race.restart('restart'),false)
    assert.equal(readSave(storage).records[0].race,report.result.time)
    assert.ok(report.updated.time&&report.updated.race)
    assert.equal(report.splits.at(-1).best,report.result.time-practice.result.time)
    const {s,time}=m.ride.b
    assert.ok(runout(m.ride,1).s>s)
    assert.equal(runout(m.ride,2).speed,0)
    assert.equal(m.ride.b.s,s)
    assert.equal(m.ride.b.time,time)
  })
  test('practice resets immediately and drills compare from the selected gate',()=>{
    const {m,race,finish}=setup()
    const b=race.start()
    race.introDone()
    while(b.nextSplit<3)race.tick(pilot(b))
    assert.ok(m.split)
    race.restart('previous')
    assert.equal(m.section,1)
    assert.ok(m.ride.b.s>0&&m.ride.b.speed>0)
    race.restart('next')
    assert.equal(m.section,2)
    assert.equal(m.phase,'live')
    const drill=finish()
    assert.equal(drill.splits.length,COURSES[0].sections.length-2)
    assert.equal(m.records[0].time,0)
    assert.ok(Number.isFinite(drill.splits[0].leader))
    race.restart('restart')
    assert.equal(m.section,0)
    assert.equal(m.phase,'armed')
    for(let i=0;i<30;i++)race.tick({})
    assert.equal(m.ride.b.time,0)
    race.tick({pedal:1})
    assert.equal(m.ride.b.time,DT)
  })
  test('practice commits a completed sector before retry without a full-run result',()=>{
    const {m,race,storage,finish}=setup()
    const b=race.start('practice',3,{retry:true})
    while(!m.split)race.tick(pilot(b,{light:false,pace:.85}))
    const time=m.split.part,first=readSave(storage).records[0]
    assert.equal(first.sectors[3],time)
    assert.ok(!m.previous.sectors[3]&&!first.time&&!first.finishes&&!first.daily)
    assert.ok(Number.isNaN(m.split.posted.sector.best))
    assert.deepEqual(first.splits,[])
    race.restart('previous')
    assert.equal(m.ride.index,3)
    while(!m.split)race.tick(pilot(m.ride.b,{fast:true,pace:1.13}))
    assert.ok(m.split.posted.sector.best<0)
    const improved=m.split.part
    assert.equal(m.previous.sectors[3],time)
    assert.equal(readSave(storage).records[0].sectors[3],improved)
    const report=finish()
    assert.ok(report.updated.sectors.includes(3))
    assert.equal(m.records[0].sectors[3],improved)
    assert.ok(!m.records[0].time&&!m.records[0].finishes)
  })
  test('warm-up, final and automated practice cannot post unfinished sectors',()=>{
    for(const mode of ['warmup','race','practice']){
      const {m,race,storage}=setup()
      const b=race.start(mode)
      race.introDone()
      if(mode==='practice')m.auto=true
      while(!m.split)race.tick(pilot(b))
      assert.ok(!readSave(storage).records[0].sectors[0])
      assert.ok(!m.records[0].sectors[0])
    }
  })
  test('switching hills keeps the active scene and loaded best tied to the right map',()=>{
    const {race,m,finish,storage}=setup()
    const nothing=()=>{}
    m.settings.intro=true
    m.stack=[]
    let scene=0,resume
    const ui={draw:nothing},sound={play:nothing}
    const {action,title}=session(m,{ui,sound,race,redraw:nothing,reset:nothing,resize:nothing,
      prepare(index,start){
        if(index===scene)return false
        resume=()=>{scene=index;start()}
        return true
      }
    })
    title()
    action('practice')
    action('begin')
    const first=finish()
    assert.equal(first.result.line,0)
    title()
    action('practice')
    action('pick.8')
    action('more.course')
    assert.equal(m.section,0)
    assert.equal(m.line,1)
    assert.equal(m.ride.line,scene)
    action('begin')
    assert.equal(m.screen,'select')
    assert.equal(m.ride.line,0)
    resume()
    assert.equal(m.screen,'ride')
    assert.equal(m.ride.line,1)
    assert.equal(m.pace,null)
    const second=finish()
    assert.equal(second.result.line,1)
    const loaded=readSave(storage)
    const pacer=createPacer(storage)
    for(const report of [first,second]){
      const {time,line,splits}=report.result
      assert.deepEqual(loaded.records[line].splits,splits)
      const ghost=pacer.best(loaded,line)
      assert.equal(ghost.line,line)
      assert.equal(ghost.duration,time)
      assert.equal(ghost.frames.at(-1).s,COURSES[line].finish)
      assert.equal(loaded.records[line].medal,report.medal)
    }
    title()
    action('competition')
    action('less.course')
    action('begin')
    resume()
    assert.equal(m.ride.line,0)
    assert.equal(m.pace.track.duration,first.result.time)
    assert.equal(m.mode,'warmup')
    assert.equal(race.restart(),false)
  })
  test('section ghosts always start at their matching split on both hills',()=>{
    const {race,m,finish}=setup()
    m.settings.intro=true
    for(const c of COURSES){
      m.line=c.id
      m.settings.ghost='best'
      race.start()
      const best=finish().result
      for(const kind of ['best','rival1','rival2','rival3','off']){
        m.settings.ghost=kind
        for(const [i,g] of c.sections.entries()){
          race.start('practice',i)
          assert.equal(m.ride.b.s,g.s)
          if(kind==='off')assert.equal(m.pace,null)
          else{
            assert.equal(m.pace.track.line,c.id)
            const times=kind==='best'?best.splits:m.pace.track.splits
            assert.equal(m.pace.offset,times[i-1]??0)
          }
        }
      }
    }
  })
  test('each marked bend has a braking point and a release',()=>{
    for(const c of COURSES)for(const bend of corners(c.id)){
      assert.ok(bend.target>=6&&bend.target<18)
      assert.ok(bend.release>bend.s&&bend.release<bend.end)
      const b={line:c.id,s:bend.s,speed:bend.target+2}
      assert.ok(turnCue(b).urgent)
      assert.ok(!turnCue({...b,speed:5}).urgent)
      const after=turnCue({...b,s:bend.release+.2})
      if(!after.next)assert.ok(!after.urgent)
    }
  })
  test('linked turns give advance notice and keep the tighter speed target',()=>{
    const g=turnCue({line:1,s:455,speed:9})
    assert.equal(g.current.side,1)
    assert.equal(g.next.side,-1)
    const q={line:0,s:1233,speed:13}
    const early=turnCue(q)
    const slow=turnCue({...q,speed:8})
    assert.equal(early.urgent,true)
    assert.equal(slow.urgent,false)
    assert.equal(early.target,slow.target)
    assert.equal(Math.round(early.target*3.6),22)
    assert.equal(caution({phase:'live',settings:{guide:false}},q),'')
    assert.equal(caution({phase:'live',settings:{guide:true}},{...q,crash:'wall'}),'')
  })
  test('toggling the autopilot on for a single tick invalidates a PB',()=>{
    const {m,race,finish}=setup()
    race.start()
    race.introDone()
    while(m.phase!=='live')race.tick({})
    m.auto=true
    race.tick({pedal:1})
    m.auto=false
    assert.equal(finish().updated,null)
    assert.equal(m.records[0].time,0)
  })
}
