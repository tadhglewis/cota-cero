import assert from 'node:assert/strict'
import {DT,spawn,pilot,step,BAR} from '../src/dynamics.js'
import {COURSES,bounds,height,width} from '../src/route.js'
import {checkFeature,run} from '../tools/ride.mjs'
import {Ride,replayState} from '../src/run.js'
import {createReplay,filmFrame,transport} from '../src/replay.js'
import {clockAt} from '../src/pace.js'
import {productionCamera} from '../src/filming.js'
import {followOffset} from '../src/camera.js'
import {visualLean} from '../src/bike.js'

export function featureTests(test){
  const c=COURSES[0],ride=new Ride()
  ride.simulate(200)
  const {frames}=ride
  const pose=s=>replayState(frames,clockAt(frames,s))
  test('back weight keeps speed over the same measured flight of steps',()=>{
    function stairs(shift){
      const b=spawn(0,33,15)
      while(b.s<68&&b.time<6)step(b,{...pilot(b),shift})
      assert.equal(b.brushes+b.crashes,0)
      return b
    }
    const heavy=stairs(0),light=stairs(-1)
    assert.ok(light.speed>heavy.speed+2.5)
    assert.ok(light.time<heavy.time-.15)
  })
  test('a pump released just before the roof carries over to the lip',()=>{
    const b=spawn(0,365,13)
    let jump
    for(let i=0;i<DT**-1&&!jump;i++){
      step(b,{pump:b.s<371})
      jump=b.events.find(e=>e.type==='jump')
    }
    assert.equal(jump.lip,373)
    assert.ok(jump.pop>1.5)
  })
  test('rolling lip speeds on the guide clear the corresponding gaps',()=>{
    for(const {id,jumps} of COURSES){
      const signs=jumps.filter(j=>j.advice||j.attackSpeed)
      assert.equal(signs.length,id?3:5)
      for(const f of signs){
        assert.ok(checkFeature(id,f,(f.advice||f.attackSpeed)/3.6).passed,f.kind)
        assert.ok(!checkFeature(id,f,(f.advice||f.attackSpeed)/3.6-2.5).passed,f.kind)
      }
    }
  })
  test('front braking, rear sliding and gutter drag each change the run',()=>{
    const coast=(input,x=0)=>{
      const b=spawn(0,743,15,x)
      for(let i=0;i<38;i++)step(b,input)
      assert.equal(b.brushes+b.crashes,0)
      return b
    }
    const free=coast({}),gutter=coast({},width(0,743)*.5-.55)
    const slow=coast({front:1}),locked=coast({rear:1})
    assert.ok(free.speed>gutter.speed+.25)
    assert.ok(slow.speed<locked.speed&&locked.speed<free.speed)
    assert.ok(locked.skid>.45&&slow.skid<.1)
  })
  test('the first stair bypass has a higher peak speed than the treads',()=>{
    const safe=run(0),jump=run(0,{stairs:195})
    assert.ok(jump.maxSpeed>safe.maxSpeed)
    assert.ok(jump.air>safe.air+.5)
  })
  test('a low speed brush at a doorway remains rideable',()=>{
    const b=spawn(0,120.995,2,.54)
    step(b)
    assert.ok(b.brushes===1&&!b.crash)
    assert.ok(b.x+BAR<bounds(0,b.s).right)
    assert.equal(b.contact.hard,false)
    const {contact}=b
    for(let i=0;i<16;i++)step(b,pilot(b))
    assert.ok(contact.time<b.time&&contact.s<b.s)
  })
  test('the chase eye and tucked rider stay in the door aperture',()=>{
    for(const o of c.obstacles.filter(o=>o.kind==='door')){
      for(let s=o.s;s<o.end;s+=.01)for(const side of [-1,1]){
        const x=side*(o.opening*.5-BAR-.02)
        const b=spawn(0,s,10,x)
        b.lean=.75*side
        assert.ok(Math.abs(x+1.19*Math.sin(visualLean(b)))+.399<o.opening*.5)
        const f=spawn(0,s+4.1,15,.9*side)
        assert.ok(Math.abs(followOffset(f,4.1))+.27<o.opening*.5)
      }
    }
  })
  test('dismount, recovery and recrossing a gate keep the first split',()=>{
    const b=spawn(0,c.sections[2].s-.02,12)
    step(b)
    const split=b.splits[0]
    b.x=width(0,b.s)*.5-BAR-.002
    b.heading=b.yaw+=1.1
    step(b)
    assert.equal(b.crash,'wall')
    for(let i=0;i<4/DT&&b.s<314;i++)step(b,pilot(b))
    assert.ok(b.s>=314&&split>0&&b.time>1.6)
    assert.deepEqual(b.splits,[split])
  })
  test('a replay seek recovers the same picture independent of direction',()=>{
    const m={ride,film:createReplay(ride)}
    const seek=t=>{transport(m,'scrub',t);return filmFrame(m)}
    const a=seek(61.92)
    assert.equal(m.film.cam,'track')
    assert.ok(m.film.rate<.5)
    seek(95)
    seek(4)
    assert.deepEqual(a,seek(61.92))
    transport(m,'guide')
    seek(61.92)
    assert.equal(m.film.rate,1)
  })
  test('the replay contains four camera types and a slow landing sequence',()=>{
    const cameras=new Set()
    for(const b of frames)cameras.add(productionCamera(b).label)
    assert.deepEqual([...cameras].sort(),['chase','drone','helmet','track'])
    const m={ride,film:createReplay(ride)}
    transport(m,'hero')
    assert.ok(m.film.time<m.film.highlight)
    transport(m,'scrub',m.film.highlight)
    assert.equal(filmFrame(m).grounded,false)
    assert.ok(m.film.rate<.32)
    assert.equal(filmFrame(m,2000).speed,0)
    assert.ok(m.film.paused)
  })
  test('the wall line changes road height and the house closes the air',()=>{
    assert.ok(height(0,1331,-3)>height(0,1331,0)+1)
    assert.equal(pose(129).inside,1)
    assert.equal(pose(143).inside,0)
    assert.equal(pose(129).surface,'wood')
    assert.equal(pose(255).surface,'stairs')
  })
}
