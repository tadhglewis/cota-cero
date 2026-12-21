// node tools/photos.mjs contact [--dist] [--quick]
// node tools/photos.mjs film --line 0 [--cam director] [--start 10 --end 14]
// node tools/photos.mjs probe --dist --line 0 [--hud] [--quality balanced] [--light dusk]
import {views as contactViews,fileName} from './views.mjs'
import {renderJob} from './host.mjs'
import fs from 'node:fs'
import {run} from './ride.mjs'

const args=process.argv.slice(2)
const mode=args[0]
const arg=(name,fallback)=>args.includes('--'+name)?args[args.indexOf('--'+name)+1]:fallback
const line=+arg('line',0)
const cam=arg('cam','helmet')
const quality=arg('quality','high')
const light=arg('light','day')
const dist=args.includes('--dist')
const fast=args.includes('--fast')
const hud=args.includes('--hud')
const output=arg('out',mode==='film'?'out/film':'out/shots')
const steps=[{waitFor:'window.game && game.ready'}]
const job={url:(dist?'/dist':'')+'/index.html?autopilot=1&freeze=1&hud='+Number(hud)+'&line='+line+'&cam='+cam+'&quality='+quality+'&fast='+Number(fast)+'&light='+light,
  size:[1920,1080],timeoutMs:280000,steps}
const views=contactViews(line).map(([label,s,camera='helmet'])=>({label,line,s,cam:args.includes('--cam')?cam:camera,fast}))

// Copy the live frame before the browser discards the drawing buffer.
// The filmstrip is collected in pages so a full descent fits in one host request.
function montage(list,cols,rows){
  let panel=document.getElementById('photographs')
  if(!panel){
    panel=document.createElement('canvas')
    panel.id='photographs'
    panel.width=innerWidth
    panel.height=innerHeight
    panel.style.cssText='position:fixed;inset:0;z-index:2147483647'
    document.body.appendChild(panel)
  }
  const ctx=panel.getContext('2d')
  ctx.fillStyle='#151513'
  ctx.fillRect(0,0,panel.width,panel.height)
  const w=panel.width/cols,h=panel.height/rows
  return list.map((view,index)=>{
    const frame=window.game.debug.photo(view)
    const b=window.game.debug.state()
    const x=index%cols*w,y=Math.floor(index/cols)*h
    ctx.drawImage(frame,x,y,w-2,h-2)
    const caption=view.label+'   '+Math.round(b.s)+'m  '+Math.round(b.speed*3.6)+'km/h'+(b.crash?'  '+b.crash:'')
    ctx.font='bold 13px sans-serif'
    ctx.fillStyle='#000b'
    ctx.fillRect(x,y+h-25,ctx.measureText(caption).width+20,23)
    ctx.fillStyle='#fff'
    ctx.fillText(caption,x+10,y+h-9)
    return [view.label,Math.round(b.s),b.crash||'']
  })
}
function sheet(list,cols,rows,file){
  steps.push({eval:'('+montage.toString()+')('+JSON.stringify(list)+','+cols+','+rows+')'},{shot:output+'/'+file+'.png'})
}
if(mode==='contact'){
  sheet(views,4,4,'contact')
  if(!args.includes('--quick')){
    steps.push({eval:"document.getElementById('photographs').remove()"})
    for(const v of views)steps.push({eval:'void game.debug.photo('+JSON.stringify(v)+')'},{shot:output+'/'+fileName(v.label)})
  }
}else if(mode==='film'){
  const frames=[]
  const end=+arg('end',run(line,{fast}).time+(cam==='director'?1.7:0))
  for(let t=+arg('start',0);t<=end;t+=.5)frames.push({t,line,cam,fast,label:t.toFixed(1)+'s'})
  for(let i=0;i<frames.length;i+=16)sheet(frames.slice(i,i+16),4,4,'line'+line+'-'+String(i/16).padStart(2,'0'))
}else if(mode==='probe'){
  // Start the audio device in the same way as the first player input.
  steps.push({press:'KeyG'},{press:'KeyG'},{wait:500},{eval:'game.debug.benchmark()'})
  // A single host wait is capped at a minute and a condition at 20 s.
  let warm=Math.round(run(line,{fast}).time*1000)-1500
  while(warm>0){steps.push({wait:Math.min(warm,45000)});warm-=45000}
  steps.push({waitFor:'game.debug.state().finished'},
    {eval:'({summary:game.debug.report(),state:game.debug.state(),audio:game.debug.audio(),memory:game.debug.memory()})'})
}else throw Error('Choose contact, film or probe')
const result=await renderJob(job)
if(mode==='probe'){
  fs.mkdirSync(output,{recursive:true})
  fs.writeFileSync(output+'/probe-'+line+'-'+quality+(light==='dusk'?'-dusk':'')+'.json',JSON.stringify(result,null,2))
}
if(mode==='film')for(const step of result.steps||[]) {
  if(Array.isArray(step.result))step.result=step.result.filter(([,s,crash],i)=>!i||crash)
}
console.log(JSON.stringify(result,null,1))
if(!result.ok||result.errors?.length||result.console?.some(line=>line.startsWith('[error]'))||mode==='probe'&&!result.steps?.at(-1)?.result?.state?.finished)process.exitCode=1
