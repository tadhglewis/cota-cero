import {tr,button,icon,tool} from './base.js'
import {meeting} from '../series.js'
import {dailyName} from './target.js'
import {COURSES} from '../route.js'

export function cameraLabel(m){
  return m.settings.camera==='helmet'?tr(m,'Helmet','頭盔鏡頭'):tr(m,'Chase','追蹤鏡頭')
}
export function ghostLabel(m){
  const g=m.settings.ghost
  if(g==='daily')return dailyName(m)
  return g==='off'?tr(m,'Off','關閉'):g==='best'?tr(m,'Personal best','個人最佳'):
    meeting(m.line).riders[Number(g.at(-1))-1].name
}
export const actionButton=(action,label,glyph,style='')=>button(action,label,glyph,'action-button '+style,'data-nav')
export const primary=(action,label,glyph='arrows')=>actionButton(action,label,glyph,'primary')
export function choose(m,k,label,value,glyph=''){
  return `<div class="choice" data-choice="${k}"><label>${glyph?icon(glyph):''}${label}</label>
    ${tool('less.'+k,tr(m,'Previous','上一個'),'prev','turn','tabindex="-1"')}
    ${button('more.'+k,value,'','setting','data-nav aria-label="'+label+' '+value+'"')}
    ${tool('more.'+k,tr(m,'Next','下一個'),'next','turn','tabindex="-1"')}</div>`
}
export const cameraChoice=m=>choose(m,'camera',tr(m,'Camera','鏡頭'),cameraLabel(m),'camera')
export const ghostChoice=m=>choose(m,'ghost',tr(m,'Ghost','幽靈車手'),ghostLabel(m),'ghost')
export function adjust(m,k,dir){
  const s=m.settings
  const cycle=(v,list)=>list[(list.indexOf(v)+dir+list.length)%list.length]
  switch(k){
    case 'light':s.light=s.light==='dusk'?'day':'dusk';break
    case 'course':
      if(m.screen!=='select'||COURSES.length<2)return false
      m.line=(m.line+dir+COURSES.length)%COURSES.length
      m.section=0
      break
    case 'plan':{
      const plan=cycle(s.guide?(s.attack?1:0):2,[0,1,2])
      s.guide=plan!==2
      if(s.guide)s.attack=plan===1
      break
    }
    case 'camera':s.camera=cycle(s.camera,['helmet','chase']);break
    case 'locale':s.locale=cycle(s.locale,['en','zh']);break
    case 'ghost':s.ghost=cycle(s.ghost,['best','daily','rival1','rival2','rival3','off']);break
    case 'quality':s.quality=cycle(s.quality,['low','balanced','high']);break
    case 'assist':case 'volume':case 'distortion':{
      const step=k==='volume'?.05:.1
      const value=Math.round(s[k]/step)*step+step*dir
      s[k]=value>1.001?0:value<-.001?1:+value.toFixed(2)
      if(k==='volume'&&s.volume)s.sound=true
      break
    }
    case 'section':{
      if(m.mode!=='practice')return false
      const n=COURSES[m.line].sections.length
      m.section=(m.section+n+dir)%n
      break
    }
    case 'kit':s.kit=(s.kit+dir+3)%3;break
    case 'sound':case 'music':case 'guide':case 'shake':case 'touch':s[k]=!s[k];break
    default:return false
  }
  return true
}

export const formStyles=`
.action-button{position:relative;isolation:isolate;font:800 italic 1.1em/1 var(--race);text-transform:uppercase;letter-spacing:.015em;padding:.93em 1.36em;gap:.69em}
.action-button:before{content:"";position:absolute;z-index:-1;inset:0;background:#142a43de;border:1px solid #ccddff48;border-radius:.18em;transform:skewX(-11deg)}
.action-button .glyph{width:1.09em;height:1.09em}
.action-button.active:before,.action-button:hover:before{background:var(--paper)}
.action-button.active,.action-button:hover{color:var(--ink)}
.action-button.primary{font-size:1.27em;font-weight:900;flex-direction:row-reverse}
.primary .glyph{stroke-width:2.85;width:.99em;height:.99em}
.action-button.primary:before{background:#354861ef}
.action-button.primary.active:before,.action-button.primary:hover:before{background:var(--gold);border-color:var(--gold);box-shadow:-.23em .23em var(--red)}
.choice{display:grid;grid-template-columns:minmax(6.2em,1fr) 2.2em minmax(10em,1.12fr) 2.2em;align-items:stretch;border-bottom:1px solid #bbd4eb38;min-height:3.09em;position:relative}
.choice:has(.active),.choice:hover{background:#a8d5ff16}
.choice:has(.active):before{content:"";position:absolute;inset:18% auto 18% -.32em;width:.19em;background:var(--gold)}
.choice label{display:flex;gap:.69em;align-items:center;font-weight:600;padding-left:.71em}
.choice label .glyph{color:#becee2}
.choice .setting{text-align:center;font-weight:700;font-family:var(--type);padding:.49em .1em;white-space:normal}
.choice .setting:is(.active,:hover){color:var(--gold)}
.choice .tool{background:none;min-width:0;min-height:100%;height:auto;font-size:inherit;border:0}
.choice .tool .glyph{width:1em;stroke-width:3}
.choice .tool:hover{background:#fff2;color:var(--paper)}
.choice .tool:active{background:#ffda34;color:var(--ink)}
`
