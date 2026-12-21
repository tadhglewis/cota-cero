// node tools/survey.mjs
// Compare the playable line, sampled at 25 cm, with the selected
// street polylines in plan. Does not assume a common stationing.
import {COURSES,point} from '../src/route.js'
import {terrain,ways,buildings} from '../src/data/district.js'
import {clamp} from '../src/math.js'

function distanceToPath(nodes,{x,z}){
  let best=Infinity
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],dx=b.x-a.x,dz=b.z-a.z
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))
    best=Math.min(best,(a.x+dx*t-x)**2+(a.z+dz*t-z)**2)
  }
  return Math.sqrt(best)
}
const round=n=>+n.toFixed(3)
const xyz=({x,y,z})=>[x,y,z].map(round)
const reports=COURSES.map(({id,name,finish,nodes,legs,stairs,sections})=>{
  const distances=[]
  for(let s=0;s<finish;s+=.25)distances.push({s,d:distanceToPath(nodes,point(id,s))})
  distances.sort((a,b)=>a.d-b.d)
  const percentile=q=>round(distances[Math.floor((distances.length-1)*q)].d)
  const start=point(id,0),end=point(id,finish)
  return {name,start:xyz(start),end:xyz(end),drop:round(start.y-end.y),
    graphLength:round(nodes.at(-1).raw),length:round(finish),nodes:nodes.length,
    wayCount:legs.length,legs:legs.map(({id,name,from,to})=>({id,name,from,to})),
    alignment:{samples:distances.length,median:percentile(.5),p95:percentile(.95),max:percentile(1),peakStation:distances.at(-1).s},
    flights:stairs.length,treads:stairs.reduce((n,f)=>n+f.count,0),
    gates:sections.map(({name,s})=>({name,s,position:xyz(point(id,s))}))}
})
console.log(JSON.stringify({
  source:'Street and building data © OpenStreetMap contributors (ODbL). Terrain from Mapzen/AWS Terrain Tiles (SRTM and other public sources).',
  units:'Metres. Each position is [east, elevation, south]. Deviations are perpendicular or to the closest endpoint in plan.',
  ways:ways.length,steps:ways.filter(w=>w.kind==='steps').length,buildings:buildings.length,
  elevations:terrain.cols*terrain.rows,courses:reports
},null,2))
