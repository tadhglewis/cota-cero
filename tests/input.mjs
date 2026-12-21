import assert from 'node:assert/strict'
import { createInput } from '../src/input.js'
import {readBindings,assign,editBinding,allowed,label,DEFAULT_MAP} from '../src/bindings.js'
import {createRace} from '../src/race.js'
import {model,session} from '../src/session.js'

function events(values) {
  const listeners = new Map()
  return Object.assign(values,{
    addEventListener(name,fn) {
      if (!listeners.has(name)) listeners.set(name,new Set())
      listeners.get(name).add(fn)
    },
    removeEventListener(name,fn) { listeners.get(name)?.delete(fn) },
    fire(name,init) {
      const event = { preventDefault() { this.defaultPrevented = true }, ...init }
      for (const fn of listeners.get(name) || []) fn(event)
      return event
    }
  })
}
function hold(name) {
  const style = new Map()
  const classes = new Set()
  return {
    dataset:{hold:name}, closest() { return this }, classes, values:style,
    style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)},
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
    getBoundingClientRect:()=>({left:100,width:200})
  }
}

// Exercise the same synchronous screen reset and per-frame polling as main.
function checkStartGate() {
  const m=model(new URLSearchParams('view=select&intro=0'))
  const race=createRace(m)
  const host=events({document:events({}),performance:{now:()=>0}})
  const ui={draw(){},selected:()=>'begin'}
  const controller=session(m,{ui,race,sound:{play(){}},reset:()=>input.setScreen(m.screen)})
  const input=createInput({host,settings:m.settings,action:controller.action})
  const down=(code,repeat=false)=>host.fire('keydown',{code,repeat})
  const up=code=>host.fire('keyup',{code})
  const tick=()=>{
    input.poll(m.screen)
    race.tick(input.read())
  }
  controller.select('practice')
  down('Enter')
  up('Enter')
  assert.equal(m.screen,'ride')
  assert.equal(m.phase,'intro')
  // A press between selecting the course and the next poll reaches the bike.
  down('KeyW')
  tick()
  assert.equal(m.phase,'lights')
  for(let i=0;i<360;i++)tick()
  assert.equal(m.phase,'live')
  tick()
  assert.equal(m.ride.b.pedal,1)

  down('Backspace')
  up('Backspace')
  assert.equal(m.phase,'armed')
  tick()
  assert.equal(m.phase,'live')
  assert.equal(m.ride.b.pedal,1)
  down('KeyP')
  up('KeyP')
  assert.equal(m.screen,'pause')
  assert.equal(input.read().pedal,0)
  down('Escape')
  up('Escape')
  assert.equal(m.screen,'ride')
  down('KeyW',true)
  assert.equal(input.read().pedal,0)
  up('KeyW')
  down('KeyW')
  assert.equal(input.read().pedal,1)
  input.destroy()
}

export function runInputTests() {
  checkStartGate()
  let t=0, pads=[], unlocks=0
  const canvas={closest:()=>null}, capture=new Set()
  const doc = events({
    getElementById:()=>canvas,
    body:{
      setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),
      releasePointerCapture:id=>capture.delete(id)
    }
  })
  const host = events({ document:doc, innerWidth:1000,
    performance:{now:()=>t}, navigator:{getGamepads:()=>pads} })
  const actions=[]
  const input=createInput({host,action:a=>actions.push(a),unlock:()=>unlocks++})
  const down=(code,opts)=>host.fire('keydown',{code,...opts})
  const up=code=>host.fire('keyup',{code})
  const point=(id,target,x=200)=>doc.fire('pointerdown',{
    pointerId:id,pointerType:'touch',clientX:x,clientY:300,target
  })
  const release=pointerId=>doc.fire('pointerup',{pointerId})
  const read=input.read

  input.poll('select')
  for (const code of ['KeyW','ArrowLeft','KeyD','KeyS','Space','Enter','Escape']) {
    assert.ok(down(code).defaultPrevented)
    up(code)
  }
  assert.deepEqual(actions.splice(0),['up','left','right','down','confirm','confirm','back'])
  assert.ok(!down('KeyR',{ctrlKey:true}).defaultPrevented)
  assert.ok(!down('KeyA',{target:{closest:()=>true}}).defaultPrevented)
  input.setScreen('ride')
  down('KeyW')
  down('ArrowUp')
  input.poll('ride')
  assert.equal(read().pedal,1)
  down('KeyA')
  down('ShiftRight')
  input.poll('ride')
  assert.deepEqual(actions,[])
  assert.equal(read().pedal,1)
  assert.equal(read().steer,-1)
  assert.equal(read().rear,1)
  down('ShiftLeft')
  up('ShiftRight')
  assert.equal(read().rear,1)
  up('KeyW')
  assert.equal(read().pedal,1)
  for (const key of ['KeyS','Space','KeyQ','KeyU']) down(key)
  assert.deepEqual(read({assist:.65}),{
    steer:-1,pedal:1,front:1,rear:1,pump:true,shift:-1,grab:'tailwhip',assist:.65
  })
  down('KeyE')
  assert.equal(read().shift,0)
  up('KeyQ')
  assert.equal(read().shift,1)
  down('KeyD')
  assert.equal(read().steer,0)
  assert.equal(input.device,'keyboard')
  host.fire('blur')
  const neutral=read()
  assert.equal(neutral.steer,0)
  for (const key of ['KeyP','KeyR','Backspace','KeyC','KeyG','BracketLeft','BracketRight','KeyM']) {
    down(key)
    down(key,{repeat:true})
    up(key)
  }
  assert.deepEqual(actions.splice(0),['pause','retry','restart','camera','guide','previous','next','mute'])
  input.poll('pause')
  t+=500
  down('KeyW',{repeat:true})
  assert.deepEqual(actions,[])

  input.setScreen('ride')
  const pedal=hold('pedal'), strip=hold('steer')
  point(1,pedal)
  assert.deepEqual(actions,[])
  input.poll('ride')
  point(2,strip,100)
  input.poll('ride')
  assert.equal(read().pedal,1)
  assert.equal(read().steer,-1)
  point(3,pedal)
  release(1)
  assert.equal(input.device,'touch')
  assert.ok(pedal.classes.has('held'))
  assert.equal(read().pedal,1)
  assert.equal(read().steer,-1)
  doc.fire('pointermove',{pointerId:2,clientX:240})
  assert.ok(read().steer>.3 && read().steer<.5)
  assert.equal(Number(strip.values.get('--steer')),read().steer)
  point(4,hold('nohand'))
  assert.equal(read().grab,'nohand')
  doc.fire('pointercancel',{pointerId:4})
  assert.equal(read().grab,'')
  doc.fire('lostpointercapture',{target:doc.body,pointerId:2})
  assert.equal(read().steer,0)
  assert.equal(strip.values.size,0)
  release(3)
  assert.equal(pedal.classes.size,0)
  assert.equal(capture.size,0)

  // Fingers held through a HUD rebuild follow the replacement controls.
  point(5,hold('leanBack'))
  point(6,strip,260)
  assert.equal(read().shift,-1)
  const fresh=hold('steer')
  strip.isConnected=false
  doc.querySelector=selector=>selector==='[data-hold="steer"]'?fresh:null
  input.poll()
  assert.ok(fresh.classes.has('held'))
  assert.equal(Number(fresh.values.get('--steer')),read().steer)
  release(5)
  assert.equal(read().shift,0)
  release(6)
  assert.equal(fresh.classes.size,0)
  assert.deepEqual(read(),neutral)
  point(5,hold('leanForward'))
  point(6,hold('pump'))
  assert.equal(read().shift,1)
  assert.equal(read().pump,true)
  doc.hidden=true
  doc.fire('visibilitychange')
  assert.deepEqual(read(),neutral)
  assert.equal(capture.size,0)
  doc.hidden=false

  const mouse = {pointerType:'mouse',target:canvas,pointerId:8,buttons:1,clientX:400,clientY:400}
  doc.fire('pointerdown',mouse)
  assert.equal(read().pedal,1)
  assert.ok(doc.fire('contextmenu',{target:doc.body}).defaultPrevented)
  doc.fire('pointermove',{...mouse,buttons:6,clientX:580,clientY:202})
  assert.equal(input.device,'mouse')
  assert.equal(read().front,1)
  assert.equal(read().pedal,0)
  assert.equal(read().pump,true)
  assert.equal(read().steer,1)
  assert.equal(read().shift,1)
  doc.fire('pointermove',{...mouse,buttons:0})
  assert.deepEqual(read(),neutral)
  assert.ok(doc.fire('contextmenu',{target:canvas}).defaultPrevented)

  point(9,pedal)
  down('KeyA')
  input.setScreen('pause')
  assert.deepEqual(read(),neutral)
  assert.equal(pedal.classes.size,0)
  assert.equal(capture.size,0)
  assert.ok(!doc.fire('contextmenu',{target:doc.body}).defaultPrevented)
  release(9)
  up('KeyA')
  assert.ok(!doc.fire('pointerdown',mouse).defaultPrevented)
  assert.deepEqual(read(),neutral)
  release(mouse.pointerId)

  const pad={index:1,connected:true,axes:[.04,.06,-.04,0],buttons:Array(16).fill(0)}
  pads=[null,pad]
  input.poll('select')
  assert.deepEqual(read(),neutral)
  pad.axes[0]=.9
  input.poll()
  t+=200
  input.poll()
  t+=200
  input.poll()
  assert.equal(input.device,'gamepad')
  assert.deepEqual(actions.splice(0),['right','right'])
  pad.axes[0]=0
  pad.buttons[0]={pressed:true,value:1}
  input.poll()
  input.poll()
  assert.deepEqual(actions.splice(0),['confirm'])
  input.setScreen('ride')
  pad.buttons[7]={value:.73}
  pad.buttons[5]=1
  input.poll('ride')
  assert.deepEqual(actions,[])
  assert.equal(read().pedal,.73)
  assert.equal(read().grab,'')
  assert.equal(read().pump,true)
  pad.axes[0]=.5
  input.poll()
  input.poll('ride')
  assert.equal(read().pump,true)
  assert.ok(read().steer>.4)
  assert.equal(read().grab,'')
  pad.buttons[0]=0
  pad.buttons[5]=0
  pad.axes[0]=0
  input.poll()
  for (const [i,name] of [[0,'nohand'],[3,'tailwhip']]) {
    pad.buttons[i]=1
    input.poll()
    assert.equal(read().grab,name)
    pad.buttons[i]=0
    input.poll()
  }
  pad.axes=[.94,.25,0,0]
  input.poll()
  assert.equal(read().shift,0)
  assert.ok(read().steer>.9 && read().steer<.94)
  pad.axes=[-.55,.25,0,-1]
  input.poll()
  assert.equal(read().shift,1)
  assert.ok(read().steer<-.4 && read().steer>-.5)
  pad.axes=[.55,1,-1,0]
  pad.buttons[4]=1
  pad.buttons[5]=1
  pad.buttons[6]=.38
  input.poll()
  assert.ok(read().steer>.4 && read().steer<.5)
  assert.equal(read().shift,-1)
  assert.equal(read().front,.38)
  assert.equal(read().rear,1)
  assert.equal(read().pedal,.73)
  assert.equal(read().pump,true)
  for (const i of [8,1,9,10,12,13,14,15]) {
    pad.buttons[i]=1
    input.poll()
    input.poll()
    pad.buttons[i]=0
    input.poll()
  }
  assert.deepEqual(actions.splice(0),['retry','restart','pause','camera','guide','mute','previous','next'])
  pad.buttons.fill(0)
  pad.axes.fill(0)
  input.poll('select')
  pad.buttons[9]=1
  input.poll()
  input.poll('ride')
  assert.deepEqual(actions.splice(0),['confirm'])
  pad.buttons[9]=0
  input.poll()
  pad.buttons[9]=1
  input.poll()
  assert.deepEqual(actions.splice(0),['pause'])
  pad.buttons[9]=0
  input.poll('replay')
  for(const i of [4,5,2,10,12,13,0,1]){
    pad.buttons[i]=1
    input.poll()
    t+=600
    input.poll()
    pad.buttons[i]=0
    input.poll()
  }
  assert.deepEqual(actions.splice(0),['previous','next','guide','camera','up','down','confirm','back'])
  pad.connected=false
  input.poll()
  assert.deepEqual(read(),neutral)
  assert.equal(input.device,'mouse')
  // A focused replay slider accepts held seek keys, but one press of
  // up or down should only switch the camera or director once.
  const target={id:'transport',closest:()=>true}
  for(const code of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']){
    down(code,{target})
    t+=500
    down(code,{target,repeat:true})
    up(code)
  }
  assert.deepEqual(actions.splice(0),['up','down','left','left','right','right'])
  host.navigator.getGamepads=()=>{throw Error('unavailable')}
  input.poll()
  assert.ok(unlocks>0)
  input.destroy()
  down('KeyR')
  assert.equal(actions.length,0)
}

export function testRemap(){
  const settings={bindings:readBindings()}
  const {keys,pad,mouse}=settings.bindings
  const commands=[]
  const device={index:0,buttons:new Array(16).fill(0)}
  const world={closest:()=>null}
  const doc=events({body:{},getElementById:()=>world})
  const host=events({document:doc,performance:{now:()=>0},navigator:{getGamepads:()=>[device]}})
  let pending
  const input=createInput({host,action:n=>commands.push(n),settings,capture:()=>pending})
  const down=code=>host.fire('keydown',{code})
  assert.equal(assign(keys,'pedal','KeyS'),'front')
  assert.equal(assign(keys,'left','KeyJ'),'nohand')
  assert.equal(assign(keys,'retry','KeyB'),undefined)
  assign(pad,'camera',0)
  assign(pad,'pedal',6)
  assign(pad,'pump',4)
  assign(mouse,'pedal',2)
  input.poll('select')
  down('ArrowUp')
  assert.equal(commands.pop(),'up')
  assert.equal(input.read().pedal,0)
  host.fire('keyup',{code:'ArrowUp'})
  down('KeyS')
  assert.equal(commands.pop(),'up')
  host.fire('keyup',{code:'KeyS'})
  input.setScreen('ride')
  down('KeyS')
  input.poll('ride')
  assert.deepEqual(commands,[])
  down('KeyJ')
  down('KeyA')
  down('KeyB')
  const r=input.read()
  assert.equal(r.pedal,1)
  assert.equal(r.front,0)
  assert.equal(r.steer,-1)
  assert.equal(r.grab,'nohand')
  assert.equal(commands.pop(),'retry')
  host.fire('blur')
  device.buttons[6]=.33
  device.buttons[10]=device.buttons[4]=device.buttons[0]=1
  input.poll()
  const v=input.read()
  assert.equal(v.front,0)
  assert.equal(v.pedal,.33)
  assert.equal(v.grab,'nohand')
  assert.equal(v.pump,true)
  assert.equal(commands.pop(),'camera')
  device.buttons.fill(0)
  input.poll()
  doc.fire('pointerdown',{pointerType:'mouse',target:world,buttons:2,pointerId:2})
  assert.equal(input.read().pedal,1)
  assert.equal(input.read().front,0)
  doc.fire('pointerup',{pointerId:2})

  // A confirms the highlighted toolbar item even when mapped to pedal.
  // Holding it after starting the run should still power the bike.
  input.poll('select')
  assign(pad,'pedal',0)
  device.buttons[0]=1
  input.poll()
  assert.equal(commands.pop(),'confirm')
  input.poll('ride')
  assert.equal(input.read().pedal,1)
  device.buttons.fill(0)
  input.poll()
  input.poll('bindings')
  pending={device:'keys'}
  down('KeyB')
  down('Escape')
  pending.device='pad'
  device.buttons[0]=1
  input.poll()
  input.poll()
  device.buttons[9]=1
  input.poll()
  assert.deepEqual(commands,['bind.KeyB','cancel','bind.0','cancel'])
  input.destroy()

  assert.deepEqual(readBindings(settings.bindings),settings.bindings)
}

export function testBindings(){
  const restored=readBindings({
    keys:{pedal:'Escape',front:'KeyS',left:'KeyS',right:'<input>'},
    pad:{retry:9,front:7},mouse:{pump:'2',pedal:4}
  })
  for(const [device,layout] of Object.entries(restored)){
    assert.deepEqual(Object.values(layout).sort(),Object.values(DEFAULT_MAP[device]).sort())
  }
  assert.equal(allowed('pad',9),false)
  assert.equal(allowed('keys','ArrowUp'),false)
  assert.equal(allowed('keys','Digit4'),true)
  assert.equal(allowed('mouse','4'),false)
  const m={settings:{locale:'en'}}
  assert.equal(label(m,'keys','pump'),'Space')
  assert.equal(label(m,'pad','retry'),'View')
  assert.equal(label(m,'pad','restart'),'B')
  assert.equal(label(m,'mouse','front'),'Right')
  m.settings.locale='zh'
  assert.equal(label(m,'mouse','front'),'右鍵')

  const maps=m.settings.bindings=readBindings()
  let writes=0, redraws=0
  const env={open:screen=>assert.equal(screen,'bindings'),persist:()=>writes++,
    ui:{draw:()=>redraws++},sound:{play:name=>assert.equal(name,'select')}}
  const edit=(key,value)=>editBinding(m,key,value,env)
  assert.equal(edit('assign','leanForward'),true)
  assert.equal(edit('bind','Escape'),true)
  assert.ok(m.capture.invalid)
  assert.equal(writes,0)
  edit('bind','KeyQ')
  assert.equal(m.capture,null)
  assert.deepEqual(m.changed,['leanForward','leanBack'])
  assert.equal(label(m,'keys','leanForward'),'Q')
  assert.equal(label(m,'keys','leanBack'),'E')
  edit('assign','front')
  edit('bind','Digit5')
  assert.equal(label(m,'keys','front'),'5')
  edit('assign','restart')
  edit('cancel')
  assert.equal(maps.keys.restart,'Backspace')
  assert.equal(writes,2)

  edit('right')
  assert.equal(m.mapDevice,'pad')
  edit('assign','camera')
  edit('bind','2')
  assert.equal(label(m,'pad','camera'),'X')
  edit('assign','pump')
  edit('bind','11')
  assert.equal(label(m,'pad','pump'),'R3')
  edit('device','mouse')
  edit('assign','front')
  assert.equal(maps.mouse.front,4)
  assert.equal(maps.mouse.pump,2)
  assert.deepEqual(readBindings(JSON.parse(JSON.stringify(maps))),maps)
  assert.equal(writes,5)
  for(const device of ['keys','pad','mouse']){
    edit('device',device)
    edit('defaults')
  }
  assert.deepEqual(maps,DEFAULT_MAP)
  assert.equal(writes,8)
  assert.ok(redraws>writes)
}
