// End-to-end browser checks. Input travels through the menu, DOM events,
// or navigator.getGamepads(). The driver only observes the live rider.
// node tools/devices.mjs touch all --dist --rate 3
// node tools/devices.mjs pad 0 --smoke
// node tools/keyboard.mjs 0 --race --rate 4
// node tools/keyboard.mjs 1 --rate 4 --until 500 --cam chase --snap 295,321,430,448,462
// node tools/devices.mjs touch 1 --section 6 --beginner --seed 12 --rate 3
// node tools/devices.mjs keyboard all --trials 64  (Node only)
import {pathToFileURL} from 'node:url'
import {COURSES,point,sectionAt,width} from '../src/route.js'
import {aim,targetSpeed,DT,spawn,step} from '../src/dynamics.js'
import {checkpoints} from '../src/run.js'
import {DEFAULTS} from '../src/storage.js'
import {caution,turnCue} from '../src/ui/hud.js'
import {renderJob} from './host.mjs'

// A one-metre road book. Offset away from vans and ride the longer side of
// optional stair kickers. The speed column comes from the corner advisories.
export function trail(id){
  const c=COURSES[id]
  const path=Array.from({length:Math.ceil(c.finish)+25},(_,s)=>{
    const {x,z,angle}=point(id,s)
    const fade=(a,b,pad)=>Math.max(0,1-Math.max(0,a-s,s-b)/pad)
    let offset=0
    for(const o of c.obstacles)if(o.side){
      const room=width(id,o.s)*.5-o.depth
      const shift=Math.min(1,Math.max(0,1.13-room))*fade(o.s-2,o.end+1,16)
      if(shift>Math.abs(offset))offset=-o.side*shift
    }
    for(const j of c.jumps)if(j.side)offset-=j.side*.55*fade(j.s-j.run,j.s+j.span,16)
    const limit=targetSpeed(id,s,{pace:1.01})
    return [+x.toFixed(3),+z.toFixed(3),+angle.toFixed(4),+offset.toFixed(2),+limit.toFixed(2),+aim(id,s).toFixed(3)]
  })
  const bus=c.jumps.find(j=>j.kind==='bus')
  return {id,name:c.name,finish:c.finish,sections:c.sections.length,bus:bus?.s,path}
}

// Sample positions on a clock, keep an input queue to model reaction time,
// and tap the bars or move the virtual stick. No call to the racing pilot.
// The same function can run in Node for testing bad frame pacing.
export function controller({path,bus},device,style=true,options={}){
  const clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
  const round=x=>Math.round(x*20)/20
  const touch=device==='touch',digital=device==='keyboard'
  const idle={steer:0,pedal:0,front:0,rear:0,pump:false,shift:0,grab:''}
  const queue=[]
  let next=0,command={...idle,pedal:1},takeoff=0,rearTested=false
  // For a first ride the only speed cue is the red HUD prompt. Approximate
  // aiming at the next painted arrow with uncertainty in distance, lateral
  // position and heading. The standard driver still tests every control.
  const {beginner,centre=false}=options
  let seed=(options.seed??0)*13759+119
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const noise=sigma=>(rnd()+rnd()+rnd()+rnd()-2)*1.732*sigma
  function sample(s){
    const i=Math.floor(s),a=path[i],b=path[i+1]
    return a.map((v,j)=>v+(b[j]-v)*(s-i))
  }
  return (b,red=false)=>{
    if(b.crash){
      queue.length=0
      next=0
      command={...idle,pedal:1}
      return idle
    }
    if(!b.grounded){
      queue.length=0
      next=0
      if(!takeoff)takeoff=b.launch
      const pose=bus&&Math.abs(takeoff-bus)<3?'tailwhip':'nohand'
      const grab=style&&!beginner&&b.airTime>.08&&b.airTime<.43&&b.width>2.5?pose:''
      command=idle
      return {...idle,grab}
    }
    takeoff=0
    if(b.time>=next){
      const {s,speed:v}=b
      const d=clip(v*(beginner?.57+noise(.055):.65),3.6,18)
      const [x,z,a]=sample(s),[tx,tz,ta,planned,,paint]=sample(s+d)
      const offset=beginner?(centre?0:paint)+noise(.12):planned
      const dx=tx+offset*Math.cos(ta)-x-b.x*Math.cos(a)
      const dz=tz+offset*Math.sin(ta)-z-b.x*Math.sin(a)
      const theta=Math.atan2(dx,-dz)-b.heading
      const turn=Math.min(1.88,14/Math.max(v,1))
      const error=Math.atan2(Math.sin(theta),Math.cos(theta))-b.steer*turn*(beginner?.105:.145)+
        (beginner?noise(.64)*Math.PI/180:0)
      const steer=digital?(Math.abs(error)>(beginner?.06981:.061)?Math.sign(error):0):round(clip(3.4*error/turn,-1,1))
      if(beginner){
        const lag=Math.max(0,(options.lag??.155)*(1+noise(.19)))
        queue.push({when:b.time+lag,value:{...idle,steer,pedal:Number(!red),front:Number(red)}})
        next=b.time+Math.max(.05,.145+noise(.029))
      }else{
        const pace=sample(s+v*.1)[4]-v
        const rear=Number(s>=15&&(s<16.8||!rearTested&&s<22))
        if(rear)rearTested=true
        const pump=!!bus&&s>bus-6&&s<=bus
        const pedal=rear||pump?0:device==='pad'?round(clip(pace*.82)):Number(pace>.32)
        const front=rear||pump?0:device==='pad'?round(clip(-pace*.58)):Number(pace<-.46)
        const shift=b.surface==='stairs'&&(!touch||!steer)?-1:0
        queue.push({when:b.time+.078,value:{steer,pedal,front,rear,pump,shift,grab:''}})
        next=b.time+.102
      }
    }
    while(queue.length&&queue[0].when<=b.time)command=queue.shift().value
    return command
  }
}

// Each profile sees the same seeded steering uncertainties. Compare the
// HUD prompt alone and together with the painted guide. These are input
// robustness measurements, not completion rates for human players.
function trials(road,{device,section,until,seed,assist,lag,trials}){
  const c=COURSES[road.id],gate=checkpoints(road.id)[section],goal=until||c.finish
  const hud={phase:'live',settings:{guide:true,locale:'en'}}
  console.log(c.name,device,'·',trials,'runs per profile ·',Math.round(gate.s),'to',Math.round(goal),'m ·',
    Math.round(lag*1000),'ms reaction ·',assist,'assist')
  const results=[]
  for(const style of ['centre','brake','guide']){
    let reached=0,clean=0,crashes=0,brushes=0,time=0
    const sectors=c.sections.map(g=>({section:g.name,brushed:0,crashed:0}))
    const collisions=new Map()
    for(let i=0;i<trials;i++){
      const b=spawn(road.id,gate.s,gate.speed)
      const decide=controller(road,device,false,{beginner:true,centre:style!=='guide',seed:seed+i,lag})
      const hit=new Set(),brushed=new Set()
      // A fresh input sample at 60 Hz, two 120 Hz physics steps per sample.
      for(let frame=0;b.s<goal&&!b.finished&&frame<240/(2*DT);frame++){
        // A takeoff-speed warning overrides the turn prompt near a jump.
        const red=style!=='centre'&&!!turnCue(b)?.urgent&&caution(hud,b).includes('urgent')
        const u={...decide(b,red),assist}
        for(let j=0;j<2&&b.s<goal&&!b.finished;j++){
          step(b,u)
          for(const event of b.events){
            if(event.type==='scrape')brushed.add(sectionAt(road.id,b.s))
            if(event.type!=='crash')continue
            hit.add(sectionAt(road.id,b.s))
            const key=event.reason+' '+Math.round(b.s)+' m'
            collisions.set(key,(collisions.get(key)||0)+1)
          }
        }
      }
      if(b.s>=goal||b.finished){
        reached++
        time+=b.time
        if(!b.crashes)clean++
      }
      crashes+=b.crashes
      brushes+=b.brushes
      for(const j of hit)sectors[j].crashed++
      for(const j of brushed)sectors[j].brushed++
    }
    const avg=n=>+(n/trials).toFixed(2)
    const worst=[...collisions].sort((a,b)=>b[1]-a[1])[0]
    results.push({profile:style,reached,noCrashes:clean,seconds:reached?+(time/reached).toFixed(2):null,
      crashes:avg(crashes),brushes:avg(brushes),mostCrashes:worst?worst[0]+' × '+worst[1]:'—'})
    if(style==='guide'){
      console.table(results)
      console.log('Guide · number of runs affected by section')
      console.table(sectors.filter((_,i)=>i>=section&&c.sections[i].s<goal))
    }
    if(reached!==trials)process.exitCode=1
  }
}

// Runs inside the host page. Menus are hit-tested for touch and navigated
// by their highlighted actions for the controller and keyboard. Keyboard
// jobs also use native host key events for the first menu and bike check.
function connect(device,course,controller,{rate,style,smoke,until,cam,section,beginner,seed,lag,daily}){
  const touch=device==='touch',keys=device==='keyboard'
  const debug=window.game.debug,m=debug.model()
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  async function settle(n=2){for(let i=0;i<n;i++)await frame()}
  function check(ok,message){
    if(!ok)throw Error(message+' ('+device+' '+m.screen+'/'+m.phase+' at '+m.ride.b.s.toFixed(1)+' m)')
  }
  const q=sel=>document.querySelector(sel)
  const selected=()=>q('button.active[data-action]')?.dataset.action
  const idle={steer:0,pedal:0,front:0,rear:0,pump:false,shift:0,grab:''}
  const pressed=new Set(),fingers=new Map(),native=[],coaching=[]
  const firstVisit=!m.settings.intro
  let nextId=100,stats,last=idle
  const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({value:0,pressed:false,touched:false}))}
  if(device==='pad')Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  if(keys){
    window.addEventListener('keydown',e=>{if(e.isTrusted)native.push(e.code)},true)
    window.addEventListener('keyup',e=>{
      if(e.isTrusted&&m.phase==='intro')coaching.push(m.coach)
    },true)
  }
  function key(code,on){
    if(pressed.has(code)===on)return
    if(on){
      pressed.add(code)
      const counts=stats.presses
      counts[code]=(counts[code]||0)+1
    }else pressed.delete(code)
    document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
  }
  function button(i,v){
    const b=pad.buttons[i]
    b.value=+v;b.pressed=v>=.5;b.touched=v>0
  }
  async function press(code,index){
    if(keys)key(code,true)
    else button(index,1)
    await settle()
    if(keys)key(code,false)
    else button(index,0)
    await settle()
  }
  function place(selector){
    const el=q(selector)
    check(el,'Missing '+selector)
    const box=el.getBoundingClientRect()
    const x=box.x+box.width/2,y=box.y+box.height/2
    const target=document.elementFromPoint(x,y)
    check(target&&el.contains(target),'Obstructed '+selector+' by '+target?.tagName+'.'+target?.className)
    return {target,el,x,y,id:++nextId,span:box.width*.42}
  }
  function pointer(p,type,axis=0){
    // Native pointer capture rejects synthetic IDs. Send held moves to
    // the same body capture target as the browser, never to an input API.
    const target=type==='pointermove'||type==='pointerup'?document.body:p.target
    const down=type==='pointerdown'||type==='pointermove'
    target.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:p.id,
      clientX:p.x+p.span*axis,clientY:p.y,buttons:down?1:0,bubbles:true,cancelable:true}))
  }
  async function tap(action){
    const p=place('button[data-action="'+action+'"]')
    pointer(p,'pointerdown')
    await settle()
    check(p.el.isConnected,'First tap lost during UI rebuild on '+action)
    pointer(p,'pointerup')
    pointer(p,'click')
    await settle()
  }
  async function choose(action){
    if(touch)return tap(action)
    for(let i=0;selected()!==action&&i<30;i++)await press('ArrowDown',13)
    check(selected()===action,'Cannot select '+action+', highlight is '+selected())
    await press('Enter',0)
  }
  function hold(name,active){
    if(fingers.has(name)===active)return
    if(active){
      const finger=place('[data-hold="'+name+'"]')
      fingers.set(name,finger)
      pointer(finger,'pointerdown')
      stats.maxContacts=Math.max(stats.maxContacts,fingers.size)
      check(fingers.size<=2,'Touch needs more than two thumbs')
    }else{
      pointer(fingers.get(name),'pointerup')
      fingers.delete(name)
    }
  }
  function apply(u){
    if(u.steer!==last.steer)stats.corrections++
    if(keys){
      key('KeyA',u.steer<0)
      key('KeyD',u.steer>0)
      key('KeyW',!!u.pedal)
      key('KeyS',!!u.front)
      key('ShiftLeft',!!u.rear)
      key('Space',u.pump)
      key('KeyQ',u.shift<0)
      key('KeyE',u.shift>0)
      key('KeyJ',u.grab==='nohand')
      key('KeyU',u.grab==='tailwhip')
    }else{
      // Commands are defined after the dead zone. Feed hardware values
      // and check the game's actual filtered controls on the next frame.
      const dead=touch?.085:.14
      const axis=Math.sign(u.steer)*(dead+Math.abs(u.steer)*(1-dead))
      if(touch){
        const left=u.shift?'leanBack':u.steer?'steer':''
        const right=u.grab||(u.pedal?'pedal':u.front?'front':u.rear?'rear':u.pump?'pump':'')
        for(const name of fingers.keys())if(name!==left&&name!==right)hold(name,false)
        if(left)hold(left,true)
        if(right)hold(right,true)
        if(left==='steer'&&last.steer!==u.steer)pointer(fingers.get(left),'pointermove',axis)
      }else{
        pad.axes[0]=axis
        pad.axes[3]=-u.shift
        button(7,u.pedal)
        button(6,u.front)
        button(4,u.rear)
        button(5,u.pump)
        button(0,u.grab==='nohand')
        button(3,u.grab==='tailwhip')
      }
    }
    last=u
  }
  function release(){
    for(const k of pressed)key(k,false)
    for(const k of fingers.keys())hold(k,false)
    pad.axes.fill(0)
    pad.buttons.forEach((_,i)=>button(i,0))
    last=idle
  }
  function verify(){
    const actual=debug.controls()
    for(const k in idle){
      const v=last[k],error=typeof v==='number'?Math.abs(actual[k]-v):Number(actual[k]!==v)
      check(error<.015,k+' requested '+v+', read '+actual[k])
      if(v)stats.inputs[k]=(stats.inputs[k]||0)+1
    }
    stats.samples++
  }
  async function navigate(mode){
    if(mode==='race'){
      check(m.screen==='results'&&m.mode==='warmup','Missing heat before final')
      await choose('final')
      check(m.warmup?.finished,'Lost warm-up result')
    }else{
      if(!keys){
        check(m.screen==='title','Missing main menu')
        await choose(mode==='warmup'?'competition':'practice')
        check(m.screen==='select','Missing course map')
        if(m.line!==course.id){
          await (touch?tap('more.course'):press('ArrowRight',15))
          check(m.line===course.id&&m.section===0,'Course selection failed')
        }
        if(mode==='practice'){
          await choose('more.section')
          check(m.section===1,'Next section failed')
          await (touch?tap('less.section'):press('ArrowLeft',14))
          check(m.section===0,'Return to hut failed')
          for(let i=0;i<section;i++)await (touch?tap('more.section'):press('ArrowRight',15))
        }
        if(daily&&m.settings.ghost!=='daily')await choose('daily')
        await choose('begin')
        while(q('#entry'))await frame()
      }else{
        check(native.includes('Enter'),'Host keyboard events missing')
        if(firstVisit&&!section){
          check(coaching.includes(1)&&coaching.includes(2)&&m.settings.intro,'Real keys missed an intro prompt')
          stats.intro=true
        }
      }
    }
    check(m.screen==='ride'&&m.line===course.id&&m.mode===mode&&m.ride.index===section,'Wrong start')
    check(!m.auto&&m.clean&&!m.testing,'Not eligible to record')
    check(m.device===(device==='pad'?'gamepad':device),'Device did not switch')
    if(cam&&m.cam!==cam)await (touch?tap('camera'):press('KeyC',10))
    check(!cam||m.cam===cam,'Wrong camera')
    if(daily)check(m.pace?.kind==='daily'&&m.pace.track.duration===m.daily.target,'Wrong daily pace')
    stats.camera=m.cam
    if(m.phase==='intro'){
      apply({...idle,steer:device==='keyboard'?1:.5})
      await settle(3)
      verify()
      check(m.coach===1,'Steering exercise failed')
      apply({...idle,front:device==='pad'?.61:1})
      await settle(3)
      verify()
      check(m.coach===2,'Brake exercise failed')
      stats.intro=true
    }
    apply({...idle,pedal:1})
    await settle()
    verify()
    check(m.phase==='lights'&&m.ride.b.time===0,'Missing countdown')
    const seen=new Set()
    if(mode!=='practice'){
      const start=m.ride
      if(touch)check(!q('button[data-action=retry]'),'Race has a retry button')
      else{
        await press('KeyR',8)
        check(m.ride===start&&m.locked>0,'Race allowed a retry')
      }
      stats.retriesLocked=true
    }
    while(m.phase==='lights'){
      seen.add(Math.ceil(m.ride.b.countdown))
      await frame()
    }
    verify()
    stats.countdown=[...seen]
    check(m.phase==='live'&&seen.has(1),'Clock did not start')
    stats.assist=m.settings.assist
  }
  async function smokeChecks(){
    release()
    await settle()
    const toggle=()=>touch?tap('camera'):press('KeyC',10)
    const original=m.cam
    await toggle()
    check(m.cam!==original,'Camera did not switch')
    await toggle()
    check(m.cam===original,'Camera did not restore')
    await (touch?tap('pause'):press('Escape',9))
    const frozen=m.ride.b.time
    await settle(6)
    check(m.screen==='pause'&&m.ride.b.time===frozen,'Clock kept running in pause')
    stats.pausedAt=frozen
    await choose('resume')
    check(m.screen==='ride'&&m.ride.b.time>frozen,'Resume failed')
    if(touch){
      await tap('pause')
      await tap('leave')
      await tap('more.section')
      await tap('begin')
    }else await press('BracketRight',15)
    check(m.ride.index===1&&m.screen==='ride','Section practice failed')
    const previous=m.ride
    await (touch?tap('retry'):press('KeyR',8))
    check(m.ride.index===1&&m.ride!==previous&&m.phase==='live','Retry section failed')
    stats.sectionRestart=m.ride.gate.s
    if(touch){await tap('pause');await tap('restart')}
    else await press('Backspace',1)
    check(m.phase==='armed'&&m.ride.b.s===0&&m.ride.b.time===0,'Summit restart failed')
    apply({...idle,pedal:1})
    await settle(4)
    check(m.phase==='live'&&m.ride.b.s>0,'Restart waited for countdown')
    stats.resumed=true
  }
  function result(){
    const ms=t=>Math.round(t*1000)
    const {result:r,splits,field,updated,medal,saved}=m.board
    check(r.finished&&r.partial===!!section&&r.line===course.id&&r.start===section,'Wrong run')
    check(r.time===m.ride.b.time&&m.ride.b.s===course.finish,'Wrong finish clock or location')
    check(r.splits.length===course.sections-section&&r.splits.at(-1)===r.time&&
      splits.every((p,i)=>p.index===section+i&&p.time===r.splits[i]&&Number.isFinite(p.leader)&&p.part>0),'Wrong splits')
    check(document.querySelectorAll('.split-rows .finish-row').length===splits.length,'Missing split rows')
    const printed=q('.official strong').textContent
    const record=m.records[course.id]
    if(section){
      check(!m.board.daily&&!q('.daily-result'),'Section received daily credit')
      check(!q('.classification')&&!field.place&&!medal&&!updated.time,'Partial run received full result')
      check(saved&&splits.every(p=>record.sectors[p.index]>0&&ms(record.sectors[p.index])<=ms(p.part)),'Section records missing')
    }else{
      const goal=m.board.daily
      check(goal&&record.daily?.date===goal.date&&record.daily.time===goal.best&&ms(goal.best)<=ms(r.time),'Daily time missing')
      check(q('.daily-result')?.classList.contains('goal-met')===goal.beat,'Wrong daily comparison')
      stats.daily=goal
      const personal=field.rows.find(row=>row.player)
      check(personal?.rank===field.place&&personal.time===r.time&&
        +q('.classification .personal b:first-child')?.textContent===field.place,'Wrong leaderboard rank')
      check(document.querySelectorAll('.classification .finish-row').length===field.rows.length,'Missing standings')
      check(q('.classification .personal b:last-child')?.textContent===printed,'Player and official times differ')
      check(saved&&ms(record.time)<=ms(r.time)&&record.time>0&&record.splits.length===course.sections,'Record not saved')
      check(!updated?.time||record.time===r.time,'Incorrect personal best')
    }
    if(m.mode==='race')check(record.race>0&&ms(record.race)<=ms(r.time)&&m.warmup?.finished,'Final did not count')
    if(m.mode==='race')check(splits.every(p=>Number.isFinite(p.best)),'Missing warm-up comparison')
    const cues=m.ride.cues
    stats.clock=printed
    stats.time=r.time
    stats.s=m.ride.b.s
    stats.splits=r.splits
    stats.leader=splits.map(p=>p.posted.leader)
    stats.place=field.place
    stats.riders=field.rows.length
    stats.medal=medal
    stats.best=record.time
    stats.crashes=r.crashes
    stats.brushes=r.brushes
    stats.maxSpeed=+(r.peak*3.6).toFixed(1)
    stats.style=cues.filter(e=>e.type==='style').map(e=>e.name)
    stats.landings=cues.filter(e=>e.type==='land').map(e=>[Math.round(e.s),+e.air.toFixed(2),e.grade])
    stats.hits=cues.filter(e=>e.type==='crash'||e.type==='scrape').map(e=>[Math.round(e.s),e.reason||'scrape'])
    if(!section&&!beginner){
      for(const k of ['pedal','front','rear','steer','shift'])check(stats.inputs[k],'Missing input '+k)
      check(style?stats.style.length>0:!stats.style.length,'Unexpected style animation count')
      if(course.bus)check(stats.maxPreload>.25,'No preload registered')
      check(stats.maxSkid>.04,'Rear brake never loaded')
    }
    check(r.time<180,'Unreasonably slow device run')
  }
  async function ride(mode){
    await navigate(mode)
    const decide=controller(course,device,style,{beginner,seed,lag})
    const {b}=m.ride
    let lastNote='clear'
    stats.notes=[]
    while(m.screen==='ride'&&!b.finished){
      check(!m.auto&&m.ride.b===b&&b.time<190,'Automatic, replaced, or stalled rider')
      stats.time=b.time
      stats.s=b.s
      stats.maxSkid=Math.max(stats.maxSkid,+b.skid.toFixed(2))
      stats.maxPreload=Math.max(stats.maxPreload,+b.preload.toFixed(2))
      const warning=q('#note .direction')
      const arrow=el=>el?.querySelector('path')?.getAttribute('transform')?.startsWith('scale(-1')?'left':'right'
      const linked=q('#note .turn-after')
      const direction=warning?.classList.contains('launch-note')?'jump':warning?arrow(warning)+(linked?' then '+arrow(linked):''):'clear'
      const note=(warning?.className||'')+direction
      if(note!==lastNote){
        stats.notes.push([+b.time.toFixed(2),+b.s.toFixed(1),Math.round(b.speed*3.6),direction,warning?.innerText.replaceAll('\n',' ')||''])
        lastNote=note
      }
      if(smoke&&b.time>5)return smokeChecks()
      if(until&&b.s>=until){
        stats.brushes=b.brushes
        stats.crashes=b.crashes
        stats.splits=b.splits.slice()
        stats.hits=m.ride.cues.filter(e=>e.type==='crash'||e.type==='scrape').map(e=>[Math.round(e.s),e.reason||'scrape'])
        return
      }
      apply(decide(b,!!warning?.classList.contains('urgent')))
      await frame()
      if(m.screen==='ride')verify()
    }
    release()
    check(m.screen==='runout'&&m.board?.result.finished,'Missed finish')
    while(m.screen==='runout')await frame()
    check(m.screen==='results','Missing results')
    result()
  }
  async function replay(){
    await choose('replay')
    check(m.screen==='replay'&&m.film.stop===m.board.result.time,'Cannot replay from standings')
    await (touch?tap('play'):press('Enter',0))
    check(m.film.paused,'Replay did not pause')
    await (touch?tap('next'):press('BracketRight',5))
    check(m.film.time>1,'Next jump did not seek')
    await (touch?tap('camera'):press('KeyC',10))
    check(m.film.view==='helmet','Replay camera did not switch')
    const at=m.film.time
    await (touch?tap('back'):press('Escape',1))
    check(m.screen==='results','Replay did not return')
    return at
  }
  async function reload(){
    await navigate('practice')
    release()
    const record=m.records[course.id],track=m.pace?.track
    const personal=m.pacer.best(m,course.id)
    check(record.time&&personal?.duration===record.time,'Personal ghost not restored after reload')
    check(personal.frames.at(-1).s===course.finish&&personal.frames.at(-1).time===record.time,'Wrong ghost endpoint')
    check(record.daily?.time&&m.pace?.kind===(daily?'daily':'best'),'Pacer choice or daily time missing after reload')
    check(daily?m.daily.target===track.duration:track===personal,'Pacer and map times differ')
    stats.dailyBest=record.daily.time
    while(m.ride.b.time<2.15)await frame()
    check(m.pace.delta>.4&&q('#sector-diff')?.textContent,'Selected ghost not racing the clock')
    stats.time=m.ride.b.time
    stats.s=m.ride.b.s
    stats.best=record.time
    stats.ghostFrames=track.frames.length
    stats.delta=+m.pace.delta.toFixed(3)
    stats.finishes=record.finishes
  }
  window.drive=async function(mode){
    stats=window.deviceRun={device,mode,course:course.name,section,beginner,seed,lag,rate,samples:0,corrections:0,maxContacts:0,
      maxSkid:0,maxPreload:0,inputs:{},presses:{},time:0,s:0}
    try{
      if(mode==='reload')await reload()
      else await ride(mode)
      stats.passed=true
    }catch(e){
      stats.failure=String(e.stack||e)
      stats.passed=false
    }finally{
      release()
      if(keys)stats.native=[...native]
      stats.screen=m.screen
      stats.done=true
    }
  }
  window.checkReplay=async function(){
    if(!stats.passed)return
    try{return {at:await replay(),passed:true}}
    catch(e){return {failure:String(e.stack||e),passed:false}}
  }
}

function request(course,options){
  const {device,size,dist,rate,shots,smoke,race,lang,quality,until,snap,cam,out,section,beginner,daily,light}=options
  const keys=device==='keyboard'
  const dir=out+'/'+device+'-'+course.id+(cam?'-'+cam:'')+(section?'-s'+section:'')+(beginner?'-beginner':'')+
    (options.customSize?'-'+size.join('x'):'')
  const entryLine=smoke&&course.id?course.id-1:course.id
  const steps=[],runs=[],checks=[]
  const ready=()=>steps.push({waitFor:'window.game?.ready'})
  function install(){
    ready()
    steps.push({eval:'('+connect.toString()+')("'+device+'",'+JSON.stringify(course)+','+
      controller.toString()+','+JSON.stringify(options)+');true'})
  }
  function photo(name){
    if(shots)steps.push({shot:dir+'-'+name+'.png'})
  }
  function run(mode){
    const reload=mode==='reload'
    if(keys&&mode!=='race'){
      if(mode==='warmup')steps.push({press:'ArrowDown'})
      steps.push({press:'Enter'})
      if(entryLine!==course.id)steps.push({press:'ArrowRight'})
      // Up from Start visits Camera, Ghost and then the section selector.
      if(mode==='practice'){
        for(let i=0;i<3;i++)steps.push({press:'ArrowUp'})
        steps.push({press:'ArrowRight'})
        checks.push(steps.length)
        steps.push({eval:'game.debug.model().section===1'},{press:'ArrowLeft'})
        for(let i=0;i<section;i++)steps.push({press:'ArrowRight'})
        for(let i=0;i<3;i++)steps.push({press:'ArrowDown'})
      }
      if(daily&&!reload){
        const moves=mode==='warmup'?3:4
        for(let i=0;i<moves;i++)steps.push({press:'ArrowUp'})
        steps.push({press:'Enter'})
        checks.push(steps.length)
        steps.push({eval:'game.debug.model().settings.ghost==="daily"'})
        photo(mode+'-daily')
        for(let i=0;i<moves;i++)steps.push({press:'ArrowDown'})
      }
      steps.push({press:'Enter'},{waitFor:'!document.getElementById("entry")'})
      if(!reload&&until&&!section)photo(mode+'-intro')
      if(!reload&&!section)steps.push({press:'KeyD',hold:90},{press:'KeyS',hold:90},{press:'KeyW',hold:70})
    }
    steps.push({eval:'window.drive("'+mode+'");true'})
    if(!smoke&&!reload){
      // The host bounds each waitFor to 20 seconds. Add intermediate
      // position checks even if no screenshots are requested.
      const start=COURSES[course.id].sections[section].s
      const marks=new Map(snap.length?snap.map(s=>[s,s+'m']):until?[]:[[start+54,'street'],[course.finish-22,'approach']])
      if(course.bus>start&&!until&&!snap.length)marks.set(course.bus+3,'bus')
      for(let s=start+100;s<(until||course.finish);s+=100)if(!marks.has(s))marks.set(s,null)
      for(const [s,label] of [...marks].sort(([a],[b])=>a-b)){
        steps.push({waitFor:'window.deviceRun?.done || window.deviceRun?.s>='+s})
        if(label)photo(mode+'-'+label)
      }
    }
    steps.push({waitFor:'window.deviceRun?.done'})
    runs.push(steps.length)
    steps.push({eval:'window.deviceRun'})
    photo(mode+'-'+(reload?'ghost':smoke?'restart':until?'stop':'results'))
  }
  install()
  run(race?'warmup':'practice')
  if(race)run('race')
  let replay
  if(!smoke&&!until&&!section){
    replay=steps.length
    steps.push({eval:'window.checkReplay()'})
    // Reload the same page. A fresh model and pacer have to read storage.
    steps.push({eval:'setTimeout(()=>location.reload(),100);true'},{wait:2400})
    steps.push({waitFor:'!window.drive && window.game?.ready'})
    install()
    run('reload')
  }
  const url=(dist?'/dist':'')+'/index.html?line='+entryLine+'&rate='+rate+'&quality='+quality+'&lang='+lang+'&light='+light+
    (options.overrideAssist?'&assist='+options.assist:'')
  const timeoutMs=smoke?24000:Math.min(295000,Math.ceil(36000+(race?2:1)*(180000/rate+7000)))
  return {job:{url,size,steps,timeoutMs},runs,replay,checks}
}

export async function main(args=process.argv.slice(2)){
  const usage='node tools/devices.mjs touch|pad|keyboard [course number|all] [--dist] [--rate 1..4] [--size WxH] [--lang en|zh] [--quality low|balanced|high] [--no-shots] [--daily] [--light day|dusk] [--race|--smoke|--until metres] [--section index] [--beginner] [--seed n] [--lag ms] [--assist 0..1] [--trials n] [--roll] [--cam chase|helmet] [--snap m1,m2,...] [--out folder]'
  if(args.includes('--help')){
    console.log(usage)
    console.log('Practice, standings, replay and ghost reload by default. --race rides warm-up and final. --smoke checks controls, pause and restarts. --until stops practice at a distance. --roll skips style moves. Captures go to .work/devices/ by default.')
    console.log('--section starts practice from a zero-based gate and checks partial splits. --beginner uses noisy delayed steering and reacts to the HUD Brake prompt. --snap captures after crossing given distances in metres. The bike keeps moving during screenshots.')
    console.log('--trials N runs N seeds per profile in Node, comparing steering alone (centre), steering with braking prompts (brake), and both with the arrows (guide). --lag defaults to 155 ms.')
    return
  }
  const option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback
  const mode=args[0]&&!args[0].startsWith('--')?args[0]:'touch'
  const device=mode==='gamepad'?'pad':mode
  const line=args[1]&&!args[1].startsWith('--')&&args[0]===mode?args[1]:'0'
  const ids=line==='all'?COURSES.map(c=>c.id):[Number(line)]
  const size=option('--size',device==='touch'?'844x390':'1280x720').split('x').map(Number)
  const rate=Number(option('--rate',1))
  const lang=option('--lang','en'),quality=option('--quality','balanced')
  const smoke=args.includes('--smoke'),race=args.includes('--race')
  const daily=args.includes('--daily'),light=option('--light','day')
  const cam=option('--cam',''),out=option('--out','.work/devices')
  const until=Number(option('--until',0)),snap=option('--snap','').split(',').filter(Boolean).map(Number)
  const beginner=args.includes('--beginner'),seed=Number(option('--seed',0)),section=Number(option('--section',0))
  const count=Number(option('--trials',0)),lag=Number(option('--lag',155))/1000,assist=Number(option('--assist',DEFAULTS.assist))
  if(!['day','dusk'].includes(light)||!['touch','pad','keyboard'].includes(device)||ids.some(n=>!COURSES[n])||
    !(rate>=1&&rate<=4)||size.length!==2||!size.every(n=>Number.isInteger(n)&&n>0)||
    !['en','zh'].includes(lang)||!['low','balanced','high'].includes(quality)||race&&smoke||
    !['','helmet','chase'].includes(cam)||!(until>=0)||(until||section)&&(race||smoke)||
    !(lag>=0&&lag<=1&&assist>=0&&assist<=1)||!Number.isInteger(count)||count<0||count>500||count&&(race||smoke)||
    args.includes('--trials')&&!count||args.includes('--until')&&!until||
    !Number.isInteger(seed)||!Number.isInteger(section)||ids.some(i=>{
      const c=COURSES[i],gate=c.sections[section]
      return !gate||until&&(until<=gate.s||until>=c.finish)||snap.some(s=>!(s>=gate.s&&s<(until||c.finish)))
    }))throw Error(usage)
  const options={daily,light,rate,lang,quality,smoke,race,device,size,cam,until,snap,out,section,beginner,seed,dist:args.includes('--dist'),
    lag,assist,overrideAssist:args.includes('--assist'),trials:count,
    customSize:args.includes('--size'),style:!args.includes('--roll'),shots:!args.includes('--no-shots')}
  if(count){
    for(const id of ids)trials(trail(id),options)
    return
  }
  const results=[]
  for(const id of ids){
    const {job,runs,replay,checks}=request(trail(id),options)
    const {steps,...meta}=await renderJob(job)
    const samples=runs.map(i=>steps?.[i]?.result)
    const movie=steps?.[replay]?.result
    const navigation=checks.length?checks.every(i=>steps?.[i]?.result):undefined
    const passed=!!(meta.ok&&!meta.errors?.length&&samples.every(x=>x?.passed)&&navigation!==false&&
      (smoke||(until?samples[0].s>=until:section||movie?.passed&&samples.at(-1).best===samples.at(-2).best)))
    results.push({...meta,passed,sectionNavigation:navigation,runs:samples,replay:movie})
    if(!passed)process.exitCode=1
  }
  console.log(JSON.stringify(results.length===1?results[0]:results,null,1))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
