import {recordPilot,ms,gap,improves} from './series.js'

// The same hill and the same target worldwide. A late start keeps its
// original date through the finish even when midnight passes on the way.
const localTime=new Intl.DateTimeFormat('sv-SE',{
  year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Santiago'
})
export function portDate(time=new Date()){
  const parts=localTime.formatToParts(time)
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-')
}
export function validDate(date){
  return typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&
    Number.isFinite(Date.parse(date))&&new Date(date).toISOString().startsWith(date)
}

// Eight corner speeds and four combinations of optional lines. A stride
// relatively prime to 32 visits them all before the programme repeats.
export function targetOptions(line,date){
  const day=Date.parse(date)/86400000
  const turn=(day*11+line*17)&31
  const pace=[.79,.828,.864,.903,.949,.992,1.044,1.109][turn%8]
  return {pace,stairs:!!(turn&8),wall:!!(turn&16),cut:(turn&24)===24}
}
const visits=[]
export function today(m){
  const {line,records}=m
  const date=m.date||portDate()
  if(visits[line]?.date!==date){
    const track=recordPilot(line,targetOptions(line,date))
    visits[line]={date,target:track.duration,track}
  }
  const {target,track}=visits[line]
  const result=records[line].daily
  const best=date===result?.date?result.time:0
  return {date,target,best,won:best>0&&ms(best)<=ms(target),track}
}

export function dailyResult(daily,time,record){
  const {date,target}=daily
  const delta=gap(time,target)
  let best=daily.best
  if(record&&improves(time,best)){
    best=time
    record.daily={date,time}
  }
  return {date,target,best,won:best>0&&ms(best)<=ms(target),delta,beat:delta<=0}
}
