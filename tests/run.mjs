import {dailyTests} from './daily.mjs'
import {lightingTests} from './sunset.mjs'
import {featureTests} from './features.mjs'
import {raceTests} from './race.mjs'
import {clearance,recoveries,steering} from '../tools/clearance.mjs'
import {stage} from '../src/stage.js'
import {testGhost} from './ghost.mjs'
import {checkRide} from './ride.mjs'
import {testMapData} from './map-data.mjs'
import {ground,nearest} from '../src/ground.js'
import {elevation} from '../src/path.js'
import assert from 'node:assert/strict'
import {runInputTests,testRemap,testBindings} from './input.mjs'
import {COURSES,point,width,bounds,height,angle} from '../src/route.js'
import {DT,BAR,spawn,pilot,step,collision} from '../src/dynamics.js'
let count=0
function test(label,fn){fn();console.log('PASS',label);count++}
test('browser modules import and share a valid scene builder',()=>assert.equal(typeof stage,'function'))
test('district pack matches street graph, building footprints and terrain',testMapData)
test('Cerro Cárcel follows the real descent to the fountain',()=>{
  const c=COURSES[0]
  assert.ok(c.finish>1600&&c.finish<2000)
  assert.ok(c.drop>195&&c.drop<210)
  for(let i=1;i<c.legs.length;i++)assert.equal(c.legs[i-1].to,c.legs[i].from)
  let last=-1
  for(const [x,z,max] of [[-620,638,2],[-492,494,3],[-421,422,8],[-326.7,418.9,4],[-191,329,6],[-124,321,3],[140,232,3],[199,164,4],[86,11,7],[220,-32,3],[391,-176,2]]){
    const q=nearest(0,x,z)
    assert.ok(q&&q.s>last&&q.distance<max,JSON.stringify({x,z,q}))
    last=q.s
  }
  for(let s=0;s<c.finish;s+=.25){
    const {x,y,z}=point(0,s)
    assert.ok(Number.isFinite(ground(0,x,z)))
    const raised=c.elevated.some(([a,b])=>s>a&&s<b)
    assert.ok(Math.abs(elevation(x,z)-y)<(raised?5.6:2.5),'survey difference '+s)
  }
})
test('Cerro Alegre connects the real stairs of Templeman, Gálvez and Fischer to Sotomayor',()=>{
  const c=COURSES[1]
  assert.ok(c.finish>950&&c.finish<1030&&c.drop>80&&c.drop<94)
  assert.deepEqual(c.legs.filter(l=>l.kind==='steps').map(l=>l.id),[23617667,23699613,25562344])
  for(let i=1;i<c.legs.length;i++)assert.equal(c.legs[i-1].to,c.legs[i].from)
  let last=-1
  for(const [x,z] of [[-161,-90],[-3,-206],[62,-258],[104,-286],[40,-379],[116,-392],[78,-441],[138,-529],[-14,-656],[81,-727]]){
    const q=nearest(1,x,z)
    assert.ok(q&&q.s>last&&q.distance<5.6,JSON.stringify({x,z,q}))
    last=q.s
  }
  for(let s=0;s<c.finish;s+=.25){
    const {x,y,z}=point(1,s)
    const deck=c.elevated.some(([a,b])=>s>=a&&s<=b)
    assert.ok(Number.isFinite(ground(1,x,z)))
    assert.ok(Math.abs(elevation(x,z)-y)<(s<11?6.3:deck?4.2:2.2),'survey difference '+s)
  }
})
test('keyboard, pad, touch, mouse, countdown and cancellation',runInputTests)
test('custom layouts and editor capture',testRemap)
test('binding swaps and invalid save recovery',testBindings)
for(const c of COURSES){
  checkRide(test,c)
  testGhost(test,c)
  test('kerb, hut, obstacle and deck clearances match the 3D road',()=>{
    const g=clearance(c.id)
    assert.deepEqual(g.issues,[])
    assert.deepEqual(g.unmarked,[])
  })
  test('both pilots can ride out of a reset before and after every hazard',()=>{
    assert.deepEqual(recoveries(c.id,true).failures,[])
  })
  test('every shortcut rewards accuracy and punishes steering errors',()=>{
    for(const p of steering(c.id)){
      assert.ok(p.safe.cleanControl&&p.fast.cleanControl&&p.gain>0&&
        p.fast.margin<p.safe.margin&&p.fast.clean<p.safe.clean,JSON.stringify(p))
    }
  })
  const line=c.id
  test(c.name+' has continuous road and a clear lane',()=>{
    let prev=point(line,0)
    for(let s=.1;s<c.finish;s+=.1){
      const p=point(line,s),b=bounds(line,s)
      assert.ok(Number.isFinite(p.x+p.y+p.z+p.angle+b.left+b.right))
      assert.ok(b.right-b.left>2*BAR+.1)
      assert.ok(Math.abs(Math.hypot(p.x-prev.x,p.z-prev.z)-.1)<.001)
      assert.ok(Math.abs(p.y-prev.y)<.2)
      prev=p
    }
  })
  test(c.name+' is rideable with player inputs at 120 Hz',()=>{
    const b=spawn(line)
    for(let i=0;i<240/DT&&!b.finished;i++)step(b,pilot(b))
    assert.equal(b.finished,true)
    assert.equal(b.crashes,0)
    assert.equal(b.brushes,0)
    assert.equal(b.s,c.finish)
  })
}
test('bus approach and landing recover without a repeated shortfall',()=>{
  for(const s of [791,800,802,803.1,804,812,825.1,827,831,836,839.3,844,845,852]){
    const b=spawn(0,s)
    b.start=0;b.crash='bus';b.crashes=1
    for(let i=0;i<12/DT&&b.s<870;i++)step(b,pilot(b))
    assert.ok(b.crashes===1&&b.s>=870,'stuck after a crash at '+s)
  }
})
test('clear a parked vehicle on centre and recover on the landing past a gap',()=>{
  for(const c of COURSES){
    for(const o of c.obstacles){
      const {left,right}=bounds(c.id,o.s)
      assert.ok(left<-BAR&&right>BAR,o.kind+' '+o.s)
    }
    for(const j of c.jumps)if(!j.side){
      const end=j.s+j.span
      const b=spawn(c.id,end+2.4)
      b.start=0;b.crash='landing';b.crashes=1
      for(let i=0;b.crash&&i<2/DT;i++)step(b)
      assert.ok(!b.crash&&b.s>end&&b.s<end+2.4)
    }
  }
})
test('a repeat collision restarts nearer the same vehicle and clear of its body',()=>{
  for(const {id:line,obstacles} of COURSES)for(const o of obstacles){
    if(!['car','van'].includes(o.kind))continue
    const b=spawn(line,o.s+.04)
    for(const back of [6.25,3]){
      b.start=0;b.s=o.s+.04;b.crash=o.kind;b.crashTime=1.599
      step(b)
      assert.ok(Math.abs(b.s-o.s-.04+back)<1e-8)
      for(let i=0;i<3/DT&&b.s<o.end&&!b.crash;i++)step(b,pilot(b))
      assert.ok(!b.crash&&b.s>o.end)
    }
  }
})
test('normal speed and abrupt obstructions determine wall severity',()=>{
  assert.equal(collision(18,.13),'scrape')
  assert.equal(collision(17,.6),'crash')
  assert.equal(collision(10,0,true),'crash')
})
dailyTests(test)
lightingTests(test)
featureTests(test)
raceTests(test)
console.log(count,'checks passed')
