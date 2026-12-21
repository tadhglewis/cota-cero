import assert from 'node:assert/strict'
import {COURSES} from '../src/route.js'
import {readSave,sanitize} from '../src/storage.js'
import {pilot,DT} from '../src/dynamics.js'
import {createRace} from '../src/race.js'
import {createPacer} from '../src/pace.js'
import {validDate,today,dailyResult,portDate,targetOptions} from '../src/daily.js'
import {memory} from './ghost.mjs'

export function dailyTests(test){
  test('the daily clock uses Valparaíso midnight in summer and winter',()=>{
    assert.equal(portDate(Date.parse('2026-12-21T02:59:59Z')),'2026-12-20')
    assert.equal(portDate(Date.parse('2026-12-21T03:00:00Z')),'2026-12-21')
    assert.equal(portDate(Date.parse('2026-07-21T03:30:00Z')),'2026-07-20')
    assert.equal(portDate(Date.parse('2026-07-21T04:00:00Z')),'2026-07-21')
    assert(validDate('2028-02-29'))
    for(const date of [null,{},'2026-02-29','2025-09-31','2026-1-1','2027-01-01X']){
      assert.equal(validDate(date),false)
      assert.equal(sanitize({records:[{daily:{date,time:120}}]}).records[0].daily,null)
    }
  })
  test('the target follows the posted millisecond and cannot erase a faster time',()=>{
    const date='2026-12-21',d={target:121.849473,best:0,date}
    const r={}
    assert.equal(dailyResult(d,121.849501,r).beat,false)
    assert.equal(dailyResult(d,121.849477,r).beat,true)
    assert.equal(dailyResult({...d,best:118},124,r).won,true)
    assert.equal(r.daily.time,121.849477)
  })
  for(const c of COURSES){
    const line=c.id
    test(c.name+' has 32 different, clean, medal-pace daily ghosts',()=>{
      const times=new Set()
      const m={line,records:[{},{}]}
      for(let i=0;i<32;i++){
        m.date=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10)
        const {track,target}=today(m)
        assert.equal(track.frames.at(-1).finished,true)
        assert.equal(track.splits.at(-1),target)
        assert.equal(track.splits.length,c.sections.length)
        assert.equal(track.crashes+track.brushes,0,JSON.stringify(targetOptions(line,m.date)))
        assert.ok(target<c.medals[0]&&target>c.medals[2]-.9)
        times.add(target.toFixed(3))
      }
      assert.equal(times.size,32)
    })
    const storage=memory()
    const m={...readSave(storage),line,pacer:createPacer(storage),date:'2026-12-21'}
    m.settings.ghost='daily'
    m.settings.intro=true
    const race=createRace(m,()=>{},storage)
    function finish(opts={}){
      for(let i=0;i<240/DT&&!m.board;i++)race.tick(pilot(m.ride.b,opts))
      assert.ok(m.board)
      return m.board
    }
    test(c.name+' locks a daily run through midnight and saves it at the correct date',()=>{
      race.start('practice')
      const goal=today(m)
      m.date='2026-12-22'
      const report=finish(targetOptions(line,goal.date))
      assert.equal(report.daily.target,goal.target)
      assert.equal(report.result.time,goal.target)
      assert.ok(report.daily.beat&&report.daily.won)
      assert.equal(report.daily.delta,0)
      assert.equal(report.daily.date,goal.date)
      assert.equal(today(m).best,0)
      const restored={...readSave(storage),line,date:goal.date}
      assert.equal(restored.settings.ghost,'daily')
      assert.equal(today(restored).best,goal.target)
      assert.equal(today(restored).won,true)
    })
    test(c.name+' daily split offsets match every gate and only a clean full run is recorded',()=>{
      for(let i=1;i<c.sections.length;i++){
        race.start('practice',i)
        assert.equal(m.pace.offset,m.daily.track.splits[i-1])
      }
      assert.equal(finish().daily,null)
      assert.equal(today(m).best,0)
      race.start('practice',0,{direct:true})
      finish()
      assert.equal(today(m).best,0)
      race.start('warmup')
      const t=finish({pace:.8}).result.time
      assert.equal(today(m).best,t)
      assert.equal(race.nextHeat(),true)
      const raceTime=finish({fast:true}).result.time
      assert.ok(raceTime<t&&today(m).best===raceTime)
      assert.equal(readSave(storage).records[line].daily.time,raceTime)
    })
  }
}
