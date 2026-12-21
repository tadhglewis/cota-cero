import {validDate} from './daily.js'
import {clamp} from './math.js'
import {COURSES} from './route.js'
import {medalFor,improves} from './series.js'
import {readBindings} from './bindings.js'

const KEY='cotacero.records.2'
export const DEFAULTS={
  light:'day',locale:'en',quality:'high',camera:'helmet',volume:.76,music:true,sound:true,
  guide:true,attack:false,ghost:'best',assist:.6,distortion:1,shake:true,touch:false,kit:0,intro:false
}
const range=(n,min,max,otherwise)=>Number.isFinite(n)?clamp(n,min,max):otherwise
const choice=(value,list)=>list.includes(value)?value:list[0]
const valid=(time,max=86400)=>Number.isFinite(time)&&time>0&&time<=max
export function sanitize(value){
  const raw=value?.settings||{}
  const settings={...DEFAULTS}
  for(const k of ['sound','music','guide','attack','shake','touch','intro']){
    if(typeof raw[k]==='boolean')settings[k]=raw[k]
  }
  settings.quality=choice(raw.quality,['high','balanced','low'])
  settings.light=choice(raw.light,['day','dusk'])
  settings.locale=choice(raw.locale,['en','zh'])
  settings.camera=choice(raw.camera,['helmet','chase'])
  settings.ghost=choice(raw.ghost,['best','daily','off','rival1','rival2','rival3'])
  settings.kit=choice(raw.kit,[0,1,2])
  for(const k of ['volume','distortion','assist'])settings[k]=range(raw[k],0,1,DEFAULTS[k])
  const records=COURSES.map(({id,sections,finish})=>{
    const r=value?.records?.[id]
    const validTime=t=>valid(t)&&t>finish/43
    const time=validTime(r?.time)?r.time:0
    const n=sections.length,s=r?.splits
    const splits=time&&Array.isArray(s)&&s.length===n&&s[n-1]===time&&
      s.every((t,i)=>valid(t,time)&&(!i||t>s[i-1]))?s.slice():[]
    const sectors=sections.map((_,i)=>{
      const saved=r?.sectors?.[i]
      return valid(saved)?saved:(splits[i]||0)-(splits[i-1]||0)
    })
    const stamp=r?.daily
    const daily=validDate(stamp?.date)&&validTime(stamp.time)?{date:stamp.date,time:stamp.time}:null
    return {time,splits,sectors,daily,medal:medalFor(id,time),
      race:validTime(r?.race)?r.race:0,finishes:Math.floor(range(r?.finishes,0,1e7,0))}
  })
  settings.bindings=readBindings(raw.bindings)
  return {records,settings}
}
export function readSave(storage,quality='high'){
  let raw
  try{raw=JSON.parse((storage??globalThis.localStorage).getItem(KEY))}catch{}
  const data=sanitize(raw)
  if(!raw?.settings?.quality)data.settings.quality=quality
  return data
}
export function writeSave(data,storage){
  try{
    (storage??globalThis.localStorage).setItem(KEY,JSON.stringify(sanitize(data)))
    return true
  }catch{return false}
}
export function recordSector(sectors,key,dt){
  if(!valid(dt)||!improves(dt,sectors[key]))return false
  sectors[key]=dt
  return true
}
export function recordResult(data,result,mode='practice'){
  const {partial,finished,line,time,start,splits}=result
  const updates={time:false,medal:false,race:false,sectors:[]}
  if(!finished||!valid(time))return updates
  const r=data.records[line]
  for(let i=0;i<splits.length;i++){
    const dt=splits[i]-(i?splits[i-1]:0),key=start+i
    if(recordSector(r.sectors,key,dt))updates.sectors.push(key)
  }
  if(partial||start>0||splits.length!==COURSES[line].sections.length)return updates
  updates.time=improves(time,r.time)
  updates.race=mode==='race'&&improves(time,r.race)
  const medal=medalFor(line,time)
  updates.medal=medal>r.medal
  if(updates.time){
    r.time=time
    r.splits=splits.slice()
    r.medal=medal
  }
  if(updates.race)r.race=time
  r.finishes++
  return updates
}
