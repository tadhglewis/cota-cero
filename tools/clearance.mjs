// A geometric audit of the actual street meshes. All distances are metres.
// Node only. No GL renderer, DOM, texture rasterisation or screenshots needed.
// node tools/clearance.mjs [--line 1] [--deep] [--geometry] [--json]
//
// clearance(line) measures the surfaces listed in visit(), including the
// mandatory street vehicles and static event rails. Spectators, foliage,
// district buildings and decorative traffic are outside this audit.
// recoveries(line) tries impacts followed by another approach.
// steering(line) compares paired safe/attack attempts on optional lines.
import {COURSES,angle,point,bounds,width,height,bank,gapAt,sectionAt} from '../src/route.js'
import {DT,BAR,pilot,spawn,step} from '../src/dynamics.js'
import {edgeAt} from '../src/edges.js'
import {clamp,mix} from '../src/math.js'
import {run} from './ride.mjs'
import {StreetBatch} from '../src/city/swatches.js'
import {road} from '../src/city/road.js'
import {power} from '../src/city/power.js'
import {signs} from '../src/streetwear/signs.js'
import {sides} from '../src/city/sides.js'
import {frontages} from '../src/city/frontage.js'
import {downhillRoofs} from '../src/city/terraces.js'
import {decks} from '../src/city/decks.js'
import {casa} from '../src/city/house.js'
import {flowers} from '../src/flowers.js'
import {atKerb} from '../src/vehicles.js'
import {car} from '../src/vehicles/car.js'
import {coach} from '../src/vehicles/bus.js'
import {Print,gate,fences} from '../src/event/signs.js'
import {arch} from '../src/event/plaza.js'
import {square} from '../src/event/square.js'
import {hut} from '../src/event/hut.js'

const round=x=>Math.round(x*1000)/1000
const cell=x=>Math.floor(x/2)
const key=(x,z)=>x*65536+z
const reach=.43

// Traverse the real mesh constructors. Collect a single pair of triangles
// per quad rather than allocating hundreds of MB of unused vertex colours.
// Only the print batch needs its attributes for special faces on the arch.
function visit(line,begin,scan){
  const c=COURSES[line],m=new StreetBatch()
  const batch=()=>m
  const murals={uv:()=>undefined}
  const atlas=new Proxy({},{get:()=>[0,0,1,1]})
  m.quad=(a,b,c,d)=>{scan(a,b,c);if(d)scan(a,c,d)}
  const build=(name,fn)=>{begin(name);fn()}
  build('road',()=>road(line,batch,batch,murals))
  build('sides',()=>sides(line,batch,batch,murals,[]))
  build('decks',()=>decks(line,batch))
  build('roofs',()=>downhillRoofs(line,batch,[]))
  build('fronts',()=>frontages(line,batch,batch,[]))
  build('house',()=>casa(line,batch,batch,murals,[]))
  if(line===0)build('flowers',()=>flowers(line,batch,[]))
  build('traffic signs',()=>signs(line,batch,batch))
  build('power',()=>power(line,batch))
  build('parking',()=>{
    // Mirror the course-side body styles in vehicles.js.
    const cars=['pickup','sedan','hatch','sedan','hatch','sedan','hatch']
    let i=0,j=0,k=0
    for(const o of c.obstacles){
      const van=o.kind==='van'
      if(o.kind!=='car'&&!van)continue
      car(m,atlas,atKerb(line,o),van?'van':cars[j++%cars.length],o.depth,
        0xffffff,i++%12,van?[-1,0,1,-1,1][k++%5]:-1)
    }
  })
  build('bus',()=>{for(const f of c.jumps)if(f.kind==='bus')coach(m,atlas,line,f)})
  function print(name,fn){
    begin(name)
    const p=new Print(atlas)
    fn(p)
    const pts=[]
    for(let i=0;i<p.positions.length;i+=3)pts.push(p.positions.slice(i,i+3))
    for(let i=0;i<p.ids.length;i+=3)scan(pts[p.ids[i]],pts[p.ids[i+1]],pts[p.ids[i+2]])
  }
  print('fences',p=>fences(line,()=>p,()=>p))
  print('hut',p=>hut({add(){}},line,p,p,[]))
  print('gates',p=>c.sections.slice(1).forEach((section,i)=>gate(p,line,section,i)))
  print('arch',p=>arch(p,line,c.finish))
  print('square',p=>square(p,p,line,[]))
}

// Grid of cross sections. Add samples within either end of each obstacle,
// at the body centre and just outside for protruding handles and mirrors.
function sections(line,spacing){
  const c=COURSES[line],end=c.finish+21,stations=new Set([0,c.finish,end]),grid=new Map()
  for(let i=0;(i+.37)*spacing<end;i++)stations.add((i+.37)*spacing)
  for(const o of c.obstacles){
    for(const s of [o.s,o.end])for(let n=-25;n<=25;n++)stations.add(s+n*.01)
    stations.add((o.s+o.end)/2)
  }
  for(const f of c.jumps)for(const s of [f.s,f.s+f.span]){
    stations.add(s+.01);stations.add(s-.01)
  }
  for(const g of c.sections)stations.add(g.s)
  for(const [s] of c.widths)if(s>=0&&s<=end)stations.add(s)
  const frames=Array.from(stations).sort((a,b)=>a-b).map(s=>{
    const p=point(line,s),nx=Math.cos(p.angle),nz=Math.sin(p.angle)
    const {left,right,obstacle}=bounds(line,s)
    const half=width(line,s)*.5
    const body=c.obstacles.find(o=>o.s-.251<=s&&o.end+.251>=s)
    const f={s,...p,nx,nz,left,right,half,obstacle,body,stamp:0,bikes:[],tyres:[],
      leftFace:-Infinity,rightFace:Infinity}
    f.gap=gapAt(line,s)
    f.banked=c.wall&&s>=c.wall.s&&s<=c.wall.end
    const stair=c.stairs.find(a=>a.s<=s&&s<a.end)
    const run=stair?(stair.end-stair.s)/stair.count:1
    const tread=stair?stair.s+Math.floor((s-stair.s)/run)*run:s
    const samples=[left+BAR,0,(left+right)/2,right-BAR,left+.79,right-.79,-.96,.96]
    if(f.banked)samples.push(c.wall.side*2.72)
    if(spacing<=.05)for(let x=left+BAR+.25;x<right-BAR;x+=.25)samples.push(x)
    if(!f.gap)for(const x of samples){
      if(x<left+BAR||x>right-BAR||f.tyres.some(t=>Math.abs(t.x-x)<.01))continue
      const y=stair?height(line,tread)+2.5*bank(line,s,x):height(line,s,x)
      f.tyres.push({x,y,error:Infinity})
    }
    const w=half+reach
    const dx=Math.abs(nx)*w,dz=Math.abs(nz)*w
    for(let x=cell(p.x-dx);x<=cell(p.x+dx);x++)for(let z=cell(p.z-dz);z<=cell(p.z+dz);z++){
      const k=key(x,z)
      if(!grid.has(k))grid.set(k,[])
      grid.get(k).push(f)
    }
    return f
  })
  // Interpolate the wheel path between physics ticks, including in flight.
  const paths=[]
  for(const [name,opts] of [['safe',{}],['attack',{fast:true}],['sprint',{fast:true,pace:1.32}]]){
    let prev=spawn(line),i=0
    const r=run(line,{...opts,tick(b){
      while(i<frames.length&&frames[i].s<=b.s){
        const f=frames[i++],u=clamp((f.s-prev.s)/(b.s-prev.s||1))
        f.bikes.push({x:mix(prev.x,b.x,u),y:mix(prev.y,b.y,u),name})
      }
      prev={s:b.s,x:b.x,y:b.y}
    }})
    paths.push({name,finished:r.finished,crashes:r.crashes})
  }
  for(const f of frames)if(f.s>c.finish)f.bikes.push({x:0,y:f.y,name:'runout'})
  return {frames,grid,paths}
}

// Intersect a triangle with the plane through f normal to the tangent.
// A sign change picks the isolated vertex and the edges that leave it.
// This catches cables suspended across the entire route with neither
// end anywhere near the handlebar path.
function cut(f,a,b,c,segment){
  let A=(a[0]-f.x)*f.nz-(a[2]-f.z)*f.nx
  let B=(b[0]-f.x)*f.nz-(b[2]-f.z)*f.nx
  let C=(c[0]-f.x)*f.nz-(c[2]-f.z)*f.nx
  // A sample exactly along a shared diagonal has two vertices at
  // essentially zero. Snap them before interpolating through tiny values.
  if(Math.abs(A)<1e-9)A=0
  if(Math.abs(B)<1e-9)B=0
  if(Math.abs(C)<1e-9)C=0
  if(A<0&&B<0&&C<0||A>0&&B>0&&C>0)return
  const x=(a[0]-f.x)*f.nx+(a[2]-f.z)*f.nz
  const y=(b[0]-f.x)*f.nx+(b[2]-f.z)*f.nz
  const z=(c[0]-f.x)*f.nx+(c[2]-f.z)*f.nz
  if(Math.min(x,y,z)>f.half+reach||Math.max(x,y,z)<-f.half-reach)return
  function slice(a,b,c,x,y,z,A,B,C){
    const u=A/(A-B),v=A/(A-C)
    segment(f,mix(x,y,u),mix(a[1],b[1],u),mix(x,z,v),mix(a[1],c[1],v))
  }
  if(A!==0&&A*B<=0&&A*C<=0)slice(a,b,c,x,y,z,A,B,C)
  else if(B!==0&&A*B<=0&&C*B<=0)slice(b,a,c,y,x,z,B,A,C)
  else if(C!==0&&A*C<=0&&B*C<=0)slice(c,a,b,z,x,y,C,A,B)
  else if(A===0&&B===0&&C===0){
    segment(f,x,a[1],y,b[1])
    segment(f,x,a[1],z,c[1])
    segment(f,y,b[1],z,c[1])
  }
}


// The occupied band 0.42–1.88 m covers the crank, bars and helmet.
// Flag a face protruding 6 cm or a missing boundary over half a metre.
// Check against actual airborne trajectories separately, giving power
// lines extra space for a rider reaching up.
export function clearance(line=0,spacing=.2){
  if(!(spacing>=.02&&spacing<=.5))throw Error('Use a spacing from 0.02 to 0.5 metres')
  const {frames,grid,paths}=sections(line,spacing)
  const c=COURSES[line],issues=new Map(),depths={},overhead={}
  const bodies=c.obstacles.map(o=>({s:o.s,kind:o.kind,offset:Infinity,trim:0}))
  let triangles=0,support=0,maxError=0,builder
  function issue(what,f,x,value){
    const id=what+'/'+Math.floor(f.s/5)
    if(!issues.has(id)||issues.get(id).value<value)
      issues.set(id,{what,s:round(f.s),x:round(x),value:round(value)})
  }
  function segment(f,x,y,z,h){
    if(x>z){const a=x,b=y;x=z;y=h;z=a;h=b}
    if(x>f.half+reach||z<-f.half-reach)return
    const delta=z-x
    if(builder==='road'){
      // Only count treads or top surfaces. A vertical riser cannot
      // support a wheel. Tiny epsilon covers a shared longitudinal seam.
      if(delta>.00001)for(const probe of f.tyres){
        if(probe.x<x-1e-6||probe.x>z+1e-6)continue
        const value=mix(y,h,(probe.x-x)/delta)
        probe.error=Math.min(probe.error,Math.abs(value-probe.y))
      }
      return
    }
    if(Math.max(y,h)<f.y+.42)return
    // Actual paths may be well above the grade on jump landings.
    const span=builder==='power'?.65:BAR
    for(const b of f.bikes){
      if(x>b.x+span||z<b.x-span)continue
      const y0=delta?mix(y,h,clamp((b.x-span-x)/delta)):y
      const y1=delta?mix(y,h,clamp((b.x+span-x)/delta)):h
      if(Math.max(y0,y1)<b.y+.42)continue
      const gap=Math.min(y0,y1)-b.y
      if(!overhead[builder]||gap<overhead[builder].gap)
        overhead[builder]={gap:round(gap),s:round(f.s),x:round(b.x),path:b.name}
      const margin=builder==='power'?2.4:1.9
      if(gap<margin)issue(builder+' '+b.name+' overhead',f,b.x,margin-gap)
    }
    // At the missing deck only the actual trajectory tests make sense.
    if(f.gap||!f.banked&&Math.min(y,h)>f.y+1.88)return
    const a=y-height(line,f.s,clamp(x,-f.half,f.half))
    const b=h-height(line,f.s,clamp(z,-f.half,f.half))
    if(Math.min(a,b)>1.88||Math.max(a,b)<.42)return
    if(a!==b){
      const u=clamp((.42-a)/(b-a)),v=clamp((1.88-a)/(b-a))
      z=x+delta*Math.max(u,v)
      x+=delta*Math.min(u,v)
    }
    let {left,right,body:o}=f
    if(z<=0)f.leftFace=Math.max(f.leftFace,z)
    else if(x>=0)f.rightFace=Math.min(f.rightFace,x)
    if(o&&((o.kind==='pole'&&builder==='power')||(o.kind==='door'&&builder==='house')||
        ((o.kind==='car'||o.kind==='van')&&builder==='parking'))){
      const body=bodies[c.obstacles.indexOf(o)]
      // Door casings and bumpers can protrude slightly beyond the ends
      // of the collision box. Measure that error in the longitudinal
      // direction, in addition to testing the lateral clearance there.
      if(!f.obstacle&&x<right-.035&&z>left+.035){
        body.trim=Math.max(body.trim,round(Math.max(o.s-f.s,f.s-o.end)))
        if(!o.side){right=o.opening*.5;left=-right}
        else if(o.side>0)right-=o.depth
        else left+=o.depth
      }
      if(f.obstacle){
        const offset=o.side===1?x-right:o.side===-1?left-z:Math.min(Math.abs(x),Math.abs(z))-o.opening*.5
        body.offset=Math.min(body.offset,round(offset))
      }
    }
    const u=clamp((left+right)*.5,x,z)
    const depth=Math.min(u-left,right-u)
    if(depth<=.001)return
    if(!depths[builder]||depth>depths[builder].depth)
      depths[builder]={s:round(f.s),x:round(u),depth:round(depth)}
    if(depth>.06)issue(builder+' intrusion',f,u,depth)
  }
  function scan(a,b,c){
    triangles++
    const x0=cell(Math.min(a[0],b[0],c[0])),x1=cell(Math.max(a[0],b[0],c[0]))
    const z0=cell(Math.min(a[2],b[2],c[2])),z1=cell(Math.max(a[2],b[2],c[2]))
    if(!Number.isFinite(x0+x1+z0+z1+a[1]+b[1]+c[1]))throw Error('Non-finite triangle in '+builder)
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      const bucket=grid.get(key(x,z))
      if(!bucket)continue
      for(const f of bucket){
        if(f.stamp===triangles)continue
        f.stamp=triangles
        cut(f,a,b,c,segment)
      }
    }
  }
  visit(line,b=>{builder=b},scan)
  for(const f of frames)for(const t of f.tyres){
    support++
    maxError=Math.max(maxError,t.error)
    if(t.error>.06)issue(Number.isFinite(t.error)?'road height':'road hole',f,t.x,t.error)
  }
  for(const body of bodies){
    if(Math.abs(body.offset)>.05)issue(body.kind+' lateral error',body,0,Math.abs(body.offset))
    if(body.trim>.18)issue(body.kind+' trim length',body,0,body.trim)
  }
  const narrowest={s:0,width:Infinity},unmarked=[]
  for(const f of frames){
    const w=Math.min(f.rightFace,f.right)-Math.max(f.leftFace,f.left)
    if(w<narrowest.width){narrowest.s=round(f.s);narrowest.width=round(w)}
    if(w<2*BAR)issue('bars wider than corridor',f,0,2*BAR-w)
  }
  for(const side of [-1,1]){
    let missing
    for(const f of frames){
      const offset=side===1?f.rightFace-f.right:f.left-f.leftFace
      if(f.gap||f.obstacle||offset<.42){missing=null;continue}
      if(!missing){
        missing={side,s:round(f.s),edge:edgeAt(line,f.s,side).kind}
        unmarked.push(missing)
      }
      missing.end=round(f.s)
    }
  }
  const failures=Array.from(issues.values()).sort((a,b)=>a.s-b.s)
  return {triangles,sections:frames.length,support,maxError:round(maxError),paths,overhead,depths,bodies,
    narrowest,unmarked:unmarked.filter(g=>g.end-g.s>.5),issues:failures}
}


// Cause real crashes, then let the unmodified pilot try the same section
// again. A respawn must preserve time, be on solid road and carry enough
// speed to clear the next mandatory jump even after an approach crash.
export function recoveries(line=0,deep=false){
  const c=COURSES[line],trials=[],stations=new Set()
  for(const o of c.obstacles){
    const edge=width(line,o.s-.04)*.5-BAR-.10
    const x=o.side?o.side*edge:(edge+o.opening*.5-BAR)*.5
    trials.push({s:o.s-.04,x,speed:16,kind:o.kind})
  }
  for(const f of c.jumps){
    if(!f.side)trials.push({s:f.s-.02,x:0,speed:3.5,kind:f.kind})
    for(const d of [-18,-8,-2,f.span+3.2,f.landing-f.s+2])stations.add(f.s+d)
    if(deep)for(let d=-35;d<=8;d+=2)stations.add(f.s+d)
  }
  for(const [a,b] of c.turns)stations.add((a+b)*.5)
  for(const g of c.sections)stations.add(g.s+.1)
  for(const f of c.stairs)stations.add((f.s+f.end)*.5)
  for(const [s,w] of c.widths)if(w<1.5)stations.add(s)
  if(deep)for(let s=5;s<c.finish-1;s+=7)stations.add(s)
  for(const s of stations){
    if(s<0||s>c.finish-.5||gapAt(line,s)||gapAt(line,s+.25))continue
    const {left,right}=bounds(line,s)
    for(const side of [-1,1]){
      const x=(side===1?right:left)-side*(BAR+.029)
      trials.push({s,x,speed:18,side,kind:'wall'})
    }
  }
  let total=0,brushes=0,crashes=0,maxDelay=0
  const failures=[]
  for(const fast of [false,true])for(const trial of trials){
    const {s,speed,x,side,kind}=trial
    const b=spawn(line,s,speed,x)
    const start=c.sections[sectionAt(line,s)].s
    b.start=start
    if(side)b.yaw=b.heading=angle(line,s)+.82*side
    total++
    for(let i=0;!b.crash&&i<2.5/DT&&!b.finished;i++)step(b,{steer:side||0})
    const at=b.s,t=b.time
    const fail=(why,extra={})=>failures.push({why,fast,s:round(s),kind,side,at:round(at),...extra})
    if(!b.crash){fail('no initial crash');continue}
    const o=bounds(line,b.s).obstacle
    const expected=side&&o&&(!o.side||o.side===side)?o.kind:kind
    if(b.crash!==expected)fail('unexpected impact',{reason:b.crash,expected})
    const initial=b.brushes
    for(let i=0;b.crash&&i<2/DT;i++)step(b,{})
    maxDelay=Math.max(maxDelay,b.time-t)
    const {left,right}=bounds(line,b.s)
    if(b.crash||gapAt(line,b.s)||b.x<left+BAR||b.x>right-BAR||b.s<start||b.speed<3||b.time<=t||b.time-t>2){
      fail('invalid respawn',{recovered:round(b.s)})
      continue
    }
    const recovered=round(b.s)
    for(let i=0;b.s<at+38&&i<16/DT&&!b.finished&&!b.crash;i++)step(b,pilot(b,{fast}))
    brushes+=b.brushes-initial
    crashes+=b.crashes-1
    if(b.crash||!b.finished&&!(b.s>=at+38))
      fail(b.crash||'stuck',{recovered,stop:round(b.s)})
  }
  return {total,brushes,crashes,maxDelay:round(maxDelay),failures}
}


// Start each pair of trials with the identical chassis state from the
// steady pilot. Apply one signed steering error for one third of a second
// at 11 or 5 m before lip/apex, then ask the controller to recover.
// + biases toward the chosen feature, - away. Both controls have zero bias.
export function steering(line=0,deep=false){
  const c=COURSES[line],tests=[]
  for(const f of c.jumps)if(f.side)tests.push({key:'stairs',f,trigger:f.s-5,end:f.s+f.span})
  for(const f of c.kerbs)tests.push({key:'cut',f,trigger:(f.s+f.end)*.5-5,end:f.end})
  if(c.wall)tests.push({key:'wall',f:c.wall,trigger:c.wall.s+14,end:c.wall.end})
  const seed=run(line,{tick(b){
    for(const t of tests)if(!t.start&&b.s>=t.f.s-32)t.start={...b}
  }})
  if(!seed.finished||seed.crashes)throw Error('An uninterrupted baseline ride is required for steering trials')
  const biases=deep?[.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,1]:[.18,.35,.55,.8]
  function measure(t,fast,bias,early=0){
    const {key,f,start,end,trigger}=t
    const target=Math.min(c.finish,end+35)
    const b={...start,events:[]}
    const opts=fast?{[key]:f.s}:{}
    let time=Infinity,pulses=0,margin=Infinity
    for(let i=0;i<18/DT&&!b.finished;i++){
      const u=pilot(b,opts)
      if(b.s>=trigger-early&&pulses++<40)u.steer=clamp(u.steer+f.side*bias,-1,1)
      const s=b.s
      step(b,u)
      if(b.crash)break
      if(b.s>=trigger-2&&b.s<=end){
        const {left,right}=bounds(line,b.s)
        margin=Math.min(margin,b.x-left-BAR,right-b.x-BAR)
      }
      if(b.s>=target){
        time=b.time-start.time-(b.finished?0:(b.s-target)*DT/(b.s-s))
        break
      }
    }
    return {time,margin,crash:b.crash,brushes:b.brushes-start.brushes}
  }
  return tests.sort((a,b)=>a.f.s-b.f.s).map(t=>{
    function attempt(fast){
      const base=measure(t,fast,0)
      let brushes=0,crashes=0,clean=0
      for(const d of biases)for(const sign of [-1,1])for(const early of [0,6]){
        const p=measure(t,fast,d*sign,early)
        if(!Number.isFinite(p.time))crashes++
        else if(p.brushes)brushes++
        else clean++
      }
      return {time:round(base.time),margin:round(base.margin),cleanControl:Number.isFinite(base.time)&&!base.brushes,
        clean,brushes,crashes}
    }
    const safe=attempt(false),fast=attempt(true)
    return {s:t.f.s,kind:t.key,safe,fast,gain:round(safe.time-fast.time)}
  })
}


// The default spacing runs quickly in the test suite. The deep pass
// samples every 5 cm and checks wheel support every 25 cm across the
// lane. Both refine to 1 cm around obstacle fronts and tails.
const help=`node tools/clearance.mjs [options]
  --line 1          Course index. Defaults to every course
  --deep            Audit every 5 cm, plus more steering and recovery trials
  --geometry        Cross sections, pilot trajectories and wheel support only
  --json            Array of course reports including all problem stations`
if(process.argv[1]?.endsWith('clearance.mjs')){
  const args=process.argv.slice(2),deep=args.includes('--deep'),json=args.includes('--json')
  const geometryOnly=args.includes('--geometry')
  const ids=args.includes('--line')?[+args[args.indexOf('--line')+1]]:COURSES.map(c=>c.id)
  const results=[]
  if(args.includes('--help'))console.log(help)
  else for(const id of ids){
    if(!COURSES[id])throw Error('Unknown --line. Expected '+COURSES.map(c=>c.id).join(' or '))
    const {name}=COURSES[id]
    const g=clearance(id,deep?.05:.2)
    const r=geometryOnly?undefined:recoveries(id,deep)
    const lines=geometryOnly?undefined:steering(id,deep)
    if(g.issues.length||g.unmarked.length||r?.failures.length||
      lines?.some(t=>!t.safe.cleanControl||!t.fast.cleanControl||t.gain<=0))process.exitCode=1
    if(json)results.push({line:id,name,geometry:g,recovery:r,steering:lines})
    else {
      console.log(name,g.triangles,'triangles,',g.sections,'cross sections,',g.support,'wheel samples')
      console.log('Worst wheel height error',g.maxError,'m. Minimum width',g.narrowest.width,'m at',g.narrowest.s)
      if(g.paths.some(p=>!p.finished||p.crashes))console.table(g.paths)
      console.log('Overhead distances from the wheel path (m)')
      console.table(g.overhead)
      console.log('Deepest protrusions inside the nominal lane (m)')
      console.table(g.depths)
      console.log('Obstacle offset (+ outward) and longitudinal overhang (m)')
      console.table(g.bodies)
      if(g.unmarked.length)console.table(g.unmarked)
      if(g.issues.length)console.table(g.issues)
      if(geometryOnly)continue
      console.log(r.total,'crash trials,',r.brushes,'brushes,',r.crashes,'repeat crashes,',
        r.maxDelay,'s longest reset,',r.failures.length,'failures')
      if(r.failures.length)console.table(r.failures)
      console.log('Local time gain (s), minimum margin (m), clean steering trials')
      console.table(lines.map(({s,kind,safe,fast,gain})=>({s,kind,gain,
        safeMargin:safe.margin,fastMargin:fast.margin,trials:safe.clean+safe.brushes+safe.crashes,
        safeClean:safe.clean,fastClean:fast.clean,fastBrushes:fast.brushes,fastCrashes:fast.crashes})))
    }
  }
  if(json&&results.length)console.log(JSON.stringify(results))
}
