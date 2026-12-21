import assert from 'node:assert/strict'
import {COURSES,angle,bend,bounds,height,point,sectionAt,width} from '../src/route.js'
import {edges} from '../src/edges.js'
import {nearest,ground} from '../src/ground.js'
import {DT,BAR,spawn,pilot,step} from '../src/dynamics.js'
import {ranges,run} from '../tools/ride.mjs'
import {lots} from '../src/city/lots.js'

export function checkRide(test,c){
  const line=c.id
  test('barriers cover both sides at every station',()=>{
    for(const side of [-1,1]){
      let end=edges(line,side)[0].s
      assert.ok(end<=0)
      for(const e of edges(line,side)){
        assert.equal(e.s,end)
        assert.ok(e.end>e.s)
        end=e.end
      }
      assert.ok(end>c.finish)
    }
    for(let s=0;s<c.finish;s+=.2){
      const half=width(line,s)*.5
      assert.ok(half*Math.abs(bend(line,s))<.99)
      for(const x of [-half,0,half]){
        const p=point(line,s,x)
        const n=nearest(line,p.x,p.z)
        assert.ok(Math.abs(n.x-x)<.08)
        assert.ok(Number.isFinite(p.y))
      }
    }
  })
  test('mapped and generated walls have clearance along the run',()=>{
    const {parcels,mapped}=lots(line)
    assert.ok(mapped>=1980&&parcels.length>4000)
    for(const lot of parcels)for(let i=0;i<lot.ring.length;i++){
      const [x,z]=lot.ring[i],[u,w]=lot.ring[(i+1)%lot.ring.length]
      const n=Math.ceil(Math.hypot(u-x,w-z)*2)
      for(let j=0;j<n;j++){
        const a=nearest(line,x+(u-x)*j/n,z+(w-z)*j/n)
        if(a&&a.s<c.finish)assert.ok(a.edge>.66,lot.id+' at '+a.s)
      }
    }
  })
  test(c.name+' leaves mapped interiors clear, including the corners of infill houses',()=>{
    // Independent point-in-polygon check. The game uses a raster mask.
    const {parcels,mapped}=lots(line)
    const cells=new Map(),cell=x=>Math.floor(x/32)
    for(const {ring} of parcels.slice(0,mapped)){
      const X=ring.map(p=>cell(p[0])),Z=ring.map(p=>cell(p[1]))
      for(let x=Math.min(...X);x<=Math.max(...X);x++)for(let z=Math.min(...Z);z<=Math.max(...Z);z++){
        const k=x*512+z
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(ring)
      }
    }
    for(const plot of parcels.slice(mapped))for(const [x,z] of [[plot.x,plot.z],...plot.ring]){
      for(const ring of cells.get(cell(x)*512+cell(z))||[]){
        let inside=false
        for(let i=0,j=ring.length-1;i<ring.length;j=i++){
          const [u,v]=ring[i],[a,b]=ring[j]
          if((v>z)!==(b>z)&&x<u+(z-v)*(a-u)/(b-v))inside=!inside
        }
        assert.ok(!inside,'infill '+plot.id+' inside mapped footprint at '+[x,z])
      }
    }
    const detailed=line?[-81,-353,-6750,-3729,-7402,-571]:
      [-7084,-5100,-5372,-5371,-5362,-6172,-5094,-5095,-5004,-2926,-3284,-5133]
    for(const id of detailed)assert.ok(parcels.some(p=>p.id===id),'missing decorated plot '+id)
  })
  let base,fast
  test('splits and finish interpolate between ticks and repeat exactly',()=>{
    base=run(line)
    const second=run(line)
    assert.deepEqual(base.splits,second.splits)
    assert.equal(base.splits.length,c.sections.length)
    assert.ok(line?base.time>67&&base.time<95:base.time>107&&base.time<156)
    const gates=base.events.filter(e=>e.type==='split'||e.type==='finish')
    assert.deepEqual(gates.map(e=>e.time),base.splits)
    assert.equal(base.time,base.splits.at(-1))
    for(const t of base.splits)assert.notEqual(t/DT,Math.round(t/DT))
    const a=c.sections[1].s,b=spawn(line,a-.025,9)
    const old=b.s
    step(b,{})
    assert.ok(Math.abs(b.splits[0]-DT*(a-old)/(b.s-old))<1e-10)
    assert.equal(b.events.filter(e=>e.type==='split').length,1)
  })
  test('every ramp has a usable speed interval',()=>{
    for(const j of c.jumps){
      const windows=ranges(line,j,0,4,27,.25)
      assert.ok(windows.some(([min,max])=>max-min>=4),j.kind+' '+JSON.stringify(windows))
    }
  })
  test('a committed pilot can clear the full course cleanly',()=>{
    fast=run(line,{fast:true})
    assert.ok(fast.finished&&fast.time<base.time-1)
    assert.equal(fast.brushes+fast.crashes,0)
    for(const j of c.jumps){
      const l=fast.events.find(e=>e.type==='land'&&e.lip===j.s)
      assert.ok(l&&l.length>j.span,j.kind+' '+j.s+' '+JSON.stringify(l))
    }
  })
  for(const [key,items] of [['stairs',c.jumps.filter(j=>j.side)],['cut',c.kerbs],['wall',[c.wall]]]){
    for(const f of items)test('fast '+key+' line gains time at '+f.s+' m',()=>{
      const r=run(line,{[key]:f.s})
      assert.equal(r.crashes+r.brushes,0)
      assert.ok(r.time<base.time-.045,(base.time-r.time)+' seconds')
    })
  }
  test('square impact, rolling recovery and preservation of time',()=>{
    const gate=c.obstacles.find(o=>o.kind==='door')
    const b=spawn(line,gate.s-.04,11,1.12)
    step(b)
    assert.equal(b.crash,'door')
    assert.equal(b.crashes,1)
    const at=b.s
    while(b.crash&&b.time<2)step(b)
    assert.ok(!b.crash&&b.speed>3&&b.time>=1.58&&b.time<1.8)
    assert.ok(b.s<at&&b.s>at-8)
  })
  test('grazing contact sheds speed and keeps the bike upright',()=>{
    const b=spawn(line,106,16,width(line,106)*.5-BAR-.001)
    b.heading=b.yaw+=.11
    step(b)
    assert.ok(b.speed<15.6&&b.speed>9&&b.scrape>0)
    assert.ok(!b.crash&&b.grounded&&b.brushes===1)
    assert.ok(b.x+BAR<=bounds(line,b.s).right)
  })
  for(const kind of ['pole','van','car']){
    test(kind+' front is solid at racing speed',()=>{
      for(const o of c.obstacles.filter(o=>o.kind===kind)){
        const b=spawn(line,o.s-.035,21,o.side*(width(line,o.s)*.5-BAR-.12))
        step(b)
        assert.equal(b.crash,o.kind,kind+' '+o.s)
        assert.equal(b.crashes,1)
      }
    })
  }
}
