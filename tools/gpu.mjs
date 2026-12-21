// Median GPU time to shade a repeatable set of camera poses. Keep this
// separate from the full real-time playback probe, which includes the HUD,
// GC, presentation, sound and the cost of changing the scene every frame.
import {renderJob} from './host.mjs'
import fs from 'node:fs'
const args=process.argv.slice(2)
const param=(name,fallback)=>args.includes('--'+name)?args[args.indexOf('--'+name)+1]:fallback
const line=+param('line',0)
const light=param('light','day')
const poses=line?[0,3,6,10,15,18,21,24,26,29,34,37,42,48,51,54,59,63,67,72,77]:[0,9.6,12.2,16.5,20,25.3,33,37,45,51,63,77,84,88,94,97,103,108,113,118,123]
// Revisit the identical start view after the other poses to distinguish
// persistent scene cost from work during the first frames of a load.
if(args.includes('--repeat-start'))poses.push(0)
const quality=param('quality','high'),samples=+param('samples',13)
const url=(args.includes('--dist')?'/dist':'')+'/index.html?autopilot=1&freeze=1&hud=0&quality='+quality+'&line='+line+'&light='+light+'&'+param('params','')
const setup=async (poses,samples)=>{
  const d=game.debug,gl=document.querySelector('#world').getContext('webgl2')
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if(!ext)return {unavailable:true}
  const tick=()=>new Promise(requestAnimationFrame)
  const rows=[]
  for(const t of poses){
    const queries=[]
    d.photo({t})
    const {triangles,calls}=d.info()
    await tick()
    d.cam('helmet')
    await tick()
    gl.getParameter(ext.GPU_DISJOINT_EXT)
    for(let i=0;i<samples;i++){
      const q=gl.createQuery()
      gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
      d.cam('helmet')
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      queries.push(q)
      await tick()
    }
    for(let retries=0;retries<30&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);retries++)await tick()
    const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
    const values=[]
    for(const q of queries){
      if(!disjoint&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))values.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
      gl.deleteQuery(q)
    }
    values.sort((a,b)=>a-b)
    rows.push({t,s:Math.round(d.state().s),triangles,calls,ms:values[Math.floor(values.length/2)]??null,values})
  }
  return {rows,memory:d.memory()}
}
const job={url,size:[1920,1080],steps:[{waitFor:'window.game?.ready'},{eval:'('+setup.toString()+')('+JSON.stringify(poses)+','+samples+')'}]}
const answer=await renderJob(job)
const {ok,ms,console:log,errors,failedRequests}=answer
const result=answer.steps.at(-1).result
console.log({ok,ms,log,errors,failedRequests})
if(!ok||errors?.length||!result?.rows){
  console.log(answer.steps)
  process.exitCode=1
}else{
  const timings=result.rows.map(r=>r.ms).filter(v=>v!=null)
  console.log('Pose times in ms',timings.map(t=>+t.toFixed(2)).join(' '))
  console.log('Mean',(timings.reduce((s,v)=>s+v,0)/timings.length).toFixed(2),'Peak',Math.max(...timings).toFixed(2))
  fs.writeFileSync(param('out','.work/gpu.json'),JSON.stringify({url,...result},null,2))
}
