import {Ride} from './run.js'
import {COURSES} from './route.js'

// All names and clubs are original. The three fastest riders are actual
// runs of the same physics, with different lines and braking points.
const draw=[
  ['Inés Melga','Alero',8],['Leo Barrán','Braveza',12],['Cata Morán','Lítuma',4],
  ['Pablo Ribero','Nudo 33',19],['Ruth Antel','Lítuma',16],['Feli Rosel','Alero',6],
  ['Abril Malva','Cuesta',23],['Lucho Agredo','Braveza',14],['Emi Lorca','Cauce',21],
  ['Diego Galo','Travesía',2],['Elisa Ordaz','Cauce',22],['René Pardo','Cuesta',3],
  ['Vale Borja','Nudo 33',10],['Paz Senda','Alero',18],['Javi Ruil','Travesía',11]
]
const options=[
  {pace:1.32,fast:true},{pace:1.19,wall:true,stairs:true,cut:false},{pace:1.05,fast:true}
]
const offsets=[.012,.021,.032,.048,.061,.074,.093,.112,.154,.193,.265,.468]
const meets=[],openers=[]
export function recordPilot(line,opts){
  const r=new Ride(line)
  r.simulate(240,opts)
  const {b}=r
  if(!b.finished)throw new Error('No rival time for '+line)
  return {line,frames:r.frames.filter((f,i)=>i%3===0||!f.grounded||f.finished),
    duration:b.time,splits:b.splits.slice(),crashes:b.crashes,brushes:b.brushes}
}
// The opening film needs one real bike run. Defer the other two until
// registration and reuse the opener when ranking the three recordings.
export function openingRun(line){
  return openers[line]??=recordPilot(line,options[0])
}
export function meeting(line=0){
  if(meets[line])return meets[line]
  const rivals=options.map((o,i)=>i?recordPilot(line,o):openingRun(line)).sort((a,b)=>a.duration-b.duration)
  const base=rivals.at(-1).duration
  const riders=draw.map(([name,club,number],i)=>{
    const ghost=rivals[i]
    const time=ghost?ghost.duration:Math.round(1000*base*(1+offsets[i-3]))*.001
    return {number,name,club,time,ghost}
  })
  const leader=rivals[0]
  return meets[line]={riders,leader,rivals}
}
// Store and replay the interpolated crossing instant. Use posted
// milliseconds for ranks, records, deltas and every threshold a player
// can read. Equal placings share a rank, so 1, 1, 3 is possible.
export const ms=seconds=>Math.round(seconds*1000)
export const gap=(time,reference)=>(ms(time)-ms(reference))/1000
export const improves=(time,best)=>!best||ms(time)<ms(best)

export function leaderboard(line,time){
  const rows=meeting(line).riders.slice()
  if(time>0)rows.push({number:17,player:true,time,club:'Cota Cero'})
  rows.sort((a,b)=>ms(a.time)-ms(b.time))
  let place=0,rank=0
  const field=rows.map((entry,i)=>{
    if(!i||gap(entry.time,rows[i-1].time)!==0)rank=i+1
    if(entry.player)place=rank
    return {...entry,rank}
  })
  return {rows:field,place}
}
export function medalFor(line,t){
  if(!(t>0))return 0
  return COURSES[line].medals.reduce((n,goal)=>n+Number(ms(t)<=ms(goal)),0)
}
export function clock(seconds,precision=3){
  if(!Number.isFinite(seconds))return '—'
  const ticks=Math.max(0,ms(seconds))
  return Math.floor(ticks/60000)+':'+String(Math.floor(ticks/1000)%60).padStart(2,'0')+
    (precision?'.'+String(ticks%1000).padStart(3,'0').slice(0,precision):'')
}
export function difference(seconds){
  if(!Number.isFinite(seconds))return '—'
  const ticks=Math.sign(seconds)*ms(Math.abs(seconds))
  return (ticks<0?'−':ticks>0?'+':'±')+(Math.abs(ticks)/1000).toFixed(3)
}

// Relative to the same start gate. A section drill compares only the
// elapsed time since its own gate, with no credit for skipped sectors.
export function splitsFor(result,best){
  const {line,start,splits}=result,c=COURSES[line]
  const lead=meeting(line).leader.splits
  const mark=(times,i)=>i<0?0:times?.[i]
  return splits.map((time,j)=>{
    const i=start+j,part=time-(j?splits[j-1]:0)
    const other=times=>mark(times,i)-mark(times,start-1)
    const pb=other(best?.splits),leader=other(lead)
    const personal=best?.sectors?.[i]||NaN
    const sector={best:gap(part,personal),leader:gap(part,lead[i]-mark(lead,i-1))}
    return {time,part,index:i,gate:c.sections[i+1]?.s??c.finish,
      best:time-pb,leader:time-leader,sector:part-personal,
      posted:{best:gap(time,pb),leader:gap(time,leader),sector}}
  })
}

// Offer the most recoverable time against the player's earlier sectors.
// On a first finish, or with no sector losses, use the event leader.
export function practiceTarget(splits){
  for(const column of ['best','leader']){
    let pick
    for(const {index,posted} of splits){
      const loss=posted.sector[column]
      if(loss>(pick?.loss??.049))pick={index,loss,column}
    }
    if(pick)return pick
  }
  return null
}
