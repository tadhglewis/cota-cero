import {COURSES,sectionAt} from './route.js'
// Benchmarks observe wall-clock frame intervals, including work outside the simulation.
export function createProbe(renderer) {
  let last=0,started=0,finished=false,line=0
  const samples=[]
  const getStats=(key,rows=samples)=>{
    const all=rows.map(row=>row[key]).sort((a,b)=>a-b)
    const at=q=>+(all[Math.floor(q*(all.length-1))]||0).toFixed(2)
    return {median:at(.5),p90:at(.9),p95:at(.95),p99:at(.99),max:at(1)}
  }
  return {
    start() {
      samples.length=0
      last=0
      started=performance.now()
      finished=false
    },
    sample(b,cpuStart) {
      if(!started||finished)return
      line=b.line
      const stamp=performance.now()
      const {calls,triangles}=renderer.info.render
      if(last)samples.push({section:sectionAt(line,b.s),ms:stamp-last,cpu:stamp-cpuStart,s:b.s,calls,triangles,
        programs:renderer.info.programs?.length,air:!b.grounded,pitch:+b.pitch.toFixed(1)})
      if(!last)started=stamp
      last=stamp
      if(b.finished)finished=true
    },
    report() {
      const elapsed=last-started
      return {finished,frames:samples.length,elapsedSec:+(elapsed/1000).toFixed(3),
        fps:+(samples.length*1000/elapsed).toFixed(2),
        ms:getStats('ms'),cpu:getStats('cpu'),calls:getStats('calls'),triangles:getStats('triangles'),
        sections:COURSES[line].sections.map(({name},i)=>{
          const list=samples.filter(x=>x.section===i)
          return {name,frames:list.length,p95:getStats('ms',list).p95,p99:getStats('ms',list).p99,
            worst:getStats('ms',list).max,maxTriangles:getStats('triangles',list).max,maxCalls:getStats('calls',list).max}
        }),
        over20:samples.filter(r=>r.ms>20).length,
        slowest:samples.slice().sort((a,b)=>b.ms-a.ms).slice(0,8)}
    }
  }
}
