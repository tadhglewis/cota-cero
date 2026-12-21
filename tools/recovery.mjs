// node tools/recovery.mjs --dist --out out/verification/recovery.json
// Deliberately miss every braking point. Compare the keyboard runs in
// Chromium with exactly the same fixed-step controls in plain Node.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {Ride} from '../src/run.js'
import {renderJob} from './host.mjs'

const args=process.argv.slice(2)
const arg=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback
const out=arg('--out','.work/recovery.json')
const line=Number(arg('--line','0'))
assert.ok(line===0||line===1)
function reference(shift){
  const ride=new Ride(line)
  while(!ride.b.finished&&ride.b.time<220)ride.advance({pedal:1,assist:.6,shift})
  const {time,splits,crashes,brushes}=ride.result()
  return {time,splits,crashes,brushes}
}
const expected=[reference(0),reference(-1)]
const steps=[{waitFor:'window.game?.ready'},{eval:"game.debug.action('competition')"},{press:'Enter'}]
const state=label=>({eval:'('+function snapshot(label){
  const m=game.debug.model(),r=m.ride,b=r.b
  const progress={label,mode:m.mode,screen:m.screen,phase:m.phase,clean:m.clean,time:b.time,s:b.s,
    speed:b.speed,crash:b.crash,crashes:b.crashes,locked:m.locked>b.time}
  if(m.screen!=='results')return progress
  const samples=r.frames
  return {...progress,brushes:b.brushes,splits:b.splits,saved:m.board.saved,
    falls:samples.flatMap((f,i)=>!f.crash||samples[i-1]?.crash?[]:[{at:f.s,t:f.time,hit:f.crash}]),
    resets:samples.flatMap((f,i)=>f.crash||!samples[i-1]?.crash?[]:[{at:f.s,t:f.time,speed:f.speed}])}
}.toString()+')('+JSON.stringify(label)+')'})
const shot=tag=>({shot:'.work/incident-'+line+'-'+tag+'.png'})
for(let i=0;i<2;i++){
  if(i)steps.push({eval:"game.debug.action('final')"})
  steps.push({waitFor:"game.debug.model().screen==='ride'"})
  if(i)steps.push({keyDown:'KeyQ'})
  steps.push({keyDown:'KeyW'},{waitFor:"game.debug.state().time>2"},{press:i?'Backspace':'KeyR'},
    state('restart attempt'),{waitFor:'game.debug.state().crashTime>.33 && !!game.debug.state().crash'},
    state('impact'),shot(i?'final':'warmup'),{waitFor:'!game.debug.state().crash'},state('rolling'),
    {wait:line?17200:36500},{waitFor:"game.debug.model().screen==='results'"},
    {keyUp:'KeyW'})
  if(i)steps.push({keyUp:'KeyQ'})
  steps.push(state('finish'),shot('report'+i))
}
steps.push({eval:'setTimeout(()=>location.reload(),20);true'},{wait:600},
  {waitFor:"window.game?.ready && game.debug.model().screen==='title'"},
  {eval:"(()=>{const m=game.debug.model(),track=m.pacer.best(m,m.line);return {label:'reloaded',record:m.records[m.line],duration:track?.duration,resets:track?.frames.filter((f,i,a)=>!f.crash&&a[i-1]?.crash).length}})()"})
const url=(args.includes('--dist')?'/dist':'')+'/index.html?rate=3&line='+line
const answer=await renderJob({url,size:[1280,720],steps,timeoutMs:165000})
const observations=answer.steps.flatMap(({result})=>result?.label?[result]:[])
const {ok,errors,console:log,ms}=answer
console.log({ok,errors,log,ms})
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,JSON.stringify({url,expected,observations,ok,errors,log,ms},null,2))
if(!ok)console.log(answer.steps.at(-1))
assert.ok(ok&&!errors?.length&&!log?.some(line=>line.startsWith('[error]')))
assert.equal(observations.length,9)
for(let i=0;i<2;i++){
  const [lock,hit,rolling,end]=observations.slice(i*4)
  assert.ok(lock.locked && lock.clean)
  assert.ok(hit.crash&&!rolling.crash&&rolling.speed>0&&rolling.time>hit.time)
  assert.equal(end.mode,i?'race':'warmup')
  assert.ok(end.saved&&end.clean)
  for(const prop of ['crashes','brushes'])assert.equal(end[prop],expected[i][prop])
  assert.equal(end.splits.length,expected[i].splits.length)
  const diff=Math.max(...end.splits.map((t,j)=>Math.abs(t-expected[i].splits[j])))
  const longest=Math.max(...end.falls.map((hit,j)=>end.resets[j].t-hit.t))
  console.log(end.mode,end.time,'s,',end.crashes,'crashes,',end.brushes,'brushes, longest reset',longest,'s, maximum gate difference',diff,'s')
  assert.ok(diff<.0005&&longest<=2)
}
const {record,duration,resets}=observations.at(-1)
assert.equal(record.race,observations[7].time)
assert.equal(record.time,Math.min(observations[3].time,observations[7].time))
assert.equal(duration,record.time)
assert.equal(resets,duration===observations[3].time?observations[3].crashes:observations[7].crashes)
console.log('Reloaded',duration,'s with',resets,'recoveries')

