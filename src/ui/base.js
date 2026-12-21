import {icon,brand,titleArt,flag,crest,jersey} from './art.js'
import {KITS} from '../bike/kit.js'
import {COURSES} from '../route.js'
import {label} from '../bindings.js'

export {icon,brand,jersey,crest,flag}
export const tr=(m,en,zh)=>m.settings.locale==='zh'?zh:en
export function button(action,text,symbol='',cls='',more=''){
  return `<button type="button" class="${cls}" data-action="${action}" ${more}>${symbol?icon(symbol):''}<span>${text}</span></button>`
}
export function tool(action,title,symbol,cls='',more=''){
  return `<button type="button" class="tool ${cls}" data-action="${action}" aria-label="${title}" title="${title}" ${more}>${icon(symbol)}</button>`
}
export const lightName=(m,mode=m.settings.light)=>mode==='dusk'?tr(m,'Dusk','黃昏'):tr(m,'Day','白天')
export const lightIcon=mode=>mode==='dusk'?'sunset':'sun'
export const lightLabel=m=>tr(m,'Time of day','時段')
function daylight(m){
  // The two halves are direct pointer targets. A pad or keyboard only
  // needs one stop, always on the alternative to the selected time.
  const options=['day','dusk'].map(mode=>{
    const name=lightName(m,mode),on=(m.settings.light||'day')===mode
    return `<button type="button" class="${mode}" aria-label="${name}" aria-pressed="${on}"
      title="${lightLabel(m)} · ${name}" ${on?'disabled':'data-action="more.light"'}>
      ${icon(lightIcon(mode))}<span>${name}</span></button>`
  })
  return `<div class="daylight" data-choice="light" role="group" aria-label="${lightLabel(m)}">${options.join('')}</div>`
}
export function toolbar(m,settings=true){
  const muted=!m.settings.sound||m.settings.volume===0
  return `<nav class="tools">
    ${m.screen==='select'?daylight(m):''}
    ${button('language',tr(m,'繁中','EN'),'globe','language','aria-label="'+tr(m,'繁體中文','English')+'"')}
    ${tool('mute',muted?tr(m,'Unmute','開啟音效'):tr(m,'Mute','靜音'),muted?'muted':'volume')}
    ${settings?tool('settings',tr(m,'Settings','設定'),'sliders'):''}
    </nav>`
}
export function menuItem(action,text,symbol,extra=''){
  return `<button type="button" class="menu-item ${extra}" data-action="${action}" data-nav>${symbol?icon(symbol):''}<span>${text}</span>${icon('arrows')}</button>`
}
export function band(m,text='',hill=false){
  const location=hill?`<i class="course-caption">${nameOf(m,COURSES[m.line])}</i>`:''
  return `<header class="top"><div class="identity">${tool('back',tr(m,'Back','返回'),'back')}${brand()}
    ${text?`<b>${text}${location}</b>`:''}</div>${toolbar(m,false)}</header>`
}
export const nameOf=(m,c)=>tr(m,c.name,c.zh||c.name)
export const medalName=(m,n)=>tr(m,...[['',''],['Bronze','銅牌'],['Silver','銀牌'],['Gold','金牌']][n])
export const kitName=(m,id)=>nameOf(m,KITS[id])
export const key=(m,command)=>label(m,m.device==='gamepad'?'pad':'keys',command)
export const hint=(input,description)=>`<span><kbd>${input}</kbd>${description}</span>`
export function navigation(m,back=true,horizontal=''){
  if(m.touch)return ''
  const pad=m.device==='gamepad'
  const option=horizontal?hint(pad?'↔':'← →',`<span data-adjust="${horizontal}">${horizontal}</span>`):''
  return `<div class="nav-hints">${hint(pad?'↕':'↑ ↓',tr(m,'Navigate','選擇'))}${option}${hint(pad?'A':'Enter',tr(m,'Select','確認'))}${back?hint(pad?'B':'Esc',tr(m,'Back','返回')):''}</div>`
}
export function title(m) {
  return `<section class="page title-page">
    <header class="top"><div class="discipline">${crest} <strong>${tr(m,'Urban Downhill','城市下坡賽')}</strong></div>${toolbar(m)}</header>
    <div class="title-block">
      <h1>${titleArt}</h1>
      <div class="location">${flag}<span>Valparaíso</span><i></i>Chile</div>
      <nav class="menu">
        ${menuItem('practice',tr(m,'Practice','自由練習'),'ride')}
        ${menuItem('competition',tr(m,'Race day','正式比賽'),'flag')}
        ${menuItem('controls',tr(m,'How to ride','操作教學'),'head')}
      </nav>
    </div>
    <footer>${navigation(m,false)}
      <div class="title-side">${button('kits',jersey(m.settings.kit)+kitName(m,m.settings.kit),'','kit-tool','data-nav aria-label="'+tr(m,'Rider kit','車手裝備')+'"')}
      ${button('credits',tr(m,'Credits','製作名單'),'','credits-tool','data-nav')}</div></footer>
    </section>`
}
