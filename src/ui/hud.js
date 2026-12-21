import {tr,tool,icon,key,crest,nameOf,button,hint} from './base.js'
import {clock,difference,gap} from '../series.js'
import {launchCue,turnCue} from '../notes.js'
export {turnCue}
import {COURSES} from '../route.js'
import {clamp} from '../math.js'

const surfaces={
  wood:['Timber','木板'], concrete:['Concrete','水泥'], asphalt:['Asphalt','柏油'],
  cobble:['Cobbles','石板'],dirt:['Dirt','泥地'],roof:['Roof','屋頂'],
  stairs:['Stairs','階梯'],air:['Air','騰空']
}
const reasons={
  wall:['Wall','撞牆'],pole:['Pole','電線桿'],car:['Car','汽車'],door:['Door frame','門框'],van:['Van','廂型車'],
  landing:['Hard landing','落地衝擊過大'],bus:['Bus jump','公車飛躍'],roof:['Roof gap','屋頂飛躍']
}
function fingers(m){
  const hold=(name,text,symbol)=>`<button data-hold="${name}" class="finger ${name}">${symbol?icon(symbol):''}${text}</button>`
  return `<div class="steering"><button data-hold="steer" aria-label="${tr(m,'Steer','轉向')}">${icon('prev')}<span></span>${icon('next')}</button>
    ${hold('leanBack',tr(m,'Back','後移'))}${hold('leanForward',tr(m,'Tuck','前傾'))}</div>
    <div class="pedals">${hold('pedal',tr(m,'Pedal','踩踏'),'arrows')}${hold('front',tr(m,'Brake','煞車'))}
    ${hold('pump',tr(m,'Pump','蓄力'))}${hold('rear',tr(m,'Rear','後煞'))}
    <div class="grabs">${hold('tailwhip',tr(m,'Whip','甩尾'))}${hold('nohand',tr(m,'Hands','放手'))}</div></div>`
}
export function modeName(m){
  return m.mode==='race'?tr(m,'Race','決賽'):m.mode==='warmup'?tr(m,'Warm-up','熱身'):
    tr(m,'Practice','練習')
}
export function delta(t){
  return `<b class="delta ${t<0?'ahead':t>0?'behind':''}">${difference(t)}</b>`
}
export function hud(m){
  const {sections,finish}=COURSES[m.line]
  const marks=sections.slice(1).map(g=>`<i style="left:${g.s*100/finish}%"></i>`).join('')
  return `<div class="in-ride ${m.touch?'thumbs':''}">
    <div class="timing">
      <div class="watch"><span>${crest}</span><b><span id="race-time"></span><i id="fractions"></i></b></div>
      <div class="route-strip"><i id="progress"></i>${marks}</div>
      <div class="sector"><b id="station"></b> <span id="sector-name"></span></div>
      <div id="sector-diff"></div>
    </div>
    <div class="ride-buttons">${m.mode==='practice'?tool('retry',tr(m,'Retry section','重來本段'),'reset'):''}${tool('camera',tr(m,'Switch camera','切換鏡頭'),'camera')}${tool('pause',tr(m,'Pause','暫停'),'pause')}</div>
    <div id="instruction"></div>
    <div id="speedo"><strong id="velocity"></strong><span>km/h</span><i id="paving"></i><div><b id="power"></b></div></div>
    <div class="where"><small id="metres"></small><div>${icon('arrows')}<b id="upcoming"></b></div></div>
    <div id="note"></div><div id="toast"></div><div id="checkpoint"></div>
    <div class="flashes"></div>${m.touch?fingers(m):''}</div>`
}

function lesson(m){
  const steer=m.touch?tr(m,'Slide left or right','左右滑動'):m.device==='gamepad'?tr(m,'Left stick','左搖桿'):key(m,'left')+' '+key(m,'right')
  const ctrl=[steer,m.touch?tr(m,'Brake','煞車'):key(m,'front'),m.touch?tr(m,'Pedal','踩踏'):key(m,'pedal')]
  const tips=[tr(m,'Turn the bars','試試轉向'),tr(m,'Squeeze the brake','按住煞車'),tr(m,'Pedal to start','踩踏開始倒數')]
  return `<div class="lesson"><small>${tr(m,'Bike check','試車')}<i>  0${m.coach+1} / 03</i></small>
    <h2>${tips[m.coach]}</h2><kbd>${ctrl[m.coach]}</kbd>
    ${m.coach<2?button('skip',tr(m,'Skip','略過'),'skipNext','skip'):''}</div>`
}
function startText(m,b){
  const pedal=m.touch?tr(m,'Pedal','踩踏'):key(m,'pedal')
  if(m.phase==='intro')return lesson(m)
  if(m.phase==='armed')return `<div class="launch">${hint(pedal,tr(m,'Pedal to start','踩踏出發'))}</div>`
  const count=Math.ceil(b.countdown)
  return `<div class="signal ${!count?'green':''}"><b>${count||tr(m,'Go','出發')}</b>
    <small>${count?modeName(m):''}</small></div>
    ${count?`<div class="launch">${hint(pedal,tr(m,'Hold to pedal','按住踩踏'))}</div>`:''}`
}
function retryRow(m,split){
  if(m.mode!=='practice')return ''
  const diff=split.posted.sector.best
  const value=Number.isFinite(diff)?delta(diff):'<b>'+clock(split.part)+'</b>'
  const title=tr(m,'Repeat sector','重跑前一段')
  const mark=m.touch?'':'<kbd>'+key(m,'previous')+'</kbd>'
  return `<button data-action="previous" class="repeat-leg" title="${title}" aria-label="${title}">
    ${icon('reset')}${mark}<span>${tr(m,'Sector','單段')}</span>${value}</button>`
}
function splitPanel(m,split){
  const daily=m.pace?.kind==='daily'?m.pace:null
  const target=daily?daily.track.splits[split.index]-daily.offset:0
  return `<div class="gate"><strong>${tr(m,'Split','分段')} ${String(split.index+1).padStart(2,'0')}</strong>${clock(split.time)}</div>
    <div>${tr(m,'Best','個人最佳')} ${delta(split.posted.best)}</div>
    <div>${tr(m,'Leader','領先者')} ${delta(split.posted.leader)}</div>
    ${daily?`<div>${tr(m,'Daily','每日目標')} ${delta(gap(split.time,target))}</div>`:''}${retryRow(m,split)}`
}

function arrow(m,c){
  const reverse=Math.abs(c.arc)>1.88
  const label=c.side<0?
    reverse?tr(m,'Sharp left','左急彎'):tr(m,'Left','左轉'):
    reverse?tr(m,'Sharp right','右急彎'):tr(m,'Right','右轉')
  const path=reverse?'M6 29V13a9 9 0 1 1 18 0v9m-6-6 6 6 6-6':'M7 29V16q0-6 6-6h14m-7-7 7 7-7 7'
  return `<svg viewBox="0 0 32 32" role="img" aria-label="${label}"><path transform="scale(${c.side} 1) translate(${c.side<0?-32:0} 0)" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>`
}
export function caution(m,b){
  if(!m.settings.guide||m.phase!=='live'||b.crash)return ''
  const {speed:v,s}=b
  // Approach speeds leave room for a little drag up the take-off. The
  // target is for rolling the lip, without a pump or a bunny hop.
  const lip=launchCue(b,m.settings.attack)
  if(lip){
    const speed=lip.attackSpeed||lip.advice
    const side=lip.side<0?tr(m,'Left','左側'):tr(m,'Right','右側')
    const need=v*3.6<speed, cls=need?'push':'good'
    return '<span class="direction launch-note '+cls+'">'+icon('jump')+
      '<b>'+speed+'+ km/h</b><em>'+(lip.side?side:need?tr(m,'Pedal','加速'):Math.ceil(lip.s-s)+' m')+'</em></span>'
  }
  const cue=turnCue(b)
  if(!cue)return ''
  const {current,next,d,urgent,target}=cue
  const label=d>0?Math.ceil(d)+' m':Math.round(target*3.6)+' km/h'
  const primary=`<span class="direction ${urgent?'urgent':''}">${arrow(m,current)}<b>${label}</b>
    ${urgent?`<em>${tr(m,'Brake','煞車')}</em>`:''}</span>`
  if(!next)return primary
  return `<span class="turn-pair">${primary} <span class="turn-after"><small>${tr(m,'Then','接著')}</small>${arrow(m,next)}</span></span>`
}


// Keep the first ride interactive. Prompts occupy the unused timing row
// and leave the street and the controls clear even in portrait mode.
function ridingTip(m,b){
  if(!m.tutorial||b.crash||m.phase!=='live')return ''
  const {s,line}=b
  const steps=line?s>=122&&s<178:s>=24&&s<76
  if(steps){
    if(m.touch)return tr(m,'Lean back on stairs','下階梯時重心後移')
    const back=m.device==='gamepad'?'R ↓':key(m,'leanBack')
    return hint(back,tr(m,'Lean back on stairs','下階梯時重心後移'))
  }
  if(m.settings.guide){
    if(!line&&s>=76&&s<117)return tr(m,'Centre the bars in the gap','對準窄道中央')
    if(line?s>=46&&s<114:s>=120&&s<182)
      return '<i class="red-flag"></i>'+(m.touch?tr(m,'Brake on red','紅色時煞車'):hint(key(m,'front'),tr(m,'Brake on red','紅色時煞車')))
  }
  return ''
}

export function instrumentPanel(root,m){
  const by=id=>root.querySelector('#'+id)
  const layer=root.querySelector('.in-ride')
  const nodes={},cache={}
  const put=(id,content,html=false)=>{
    if(content===cache[id])return
    cache[id]=content
    const el=nodes[id]??=by(id)
    if(html)el.innerHTML=content
    else el.textContent=content
    el.hidden=!content
  }
  const {sections,finish}=COURSES[m.line]
  let last=-1,lastCoach='',lastCrash='',gate=null
  const progress=by('progress'),power=by('power')
  const flashes=layer.querySelector('.flashes')
  return b=>{
    const {s,time}=b
    const sec=m.ride.section
    const d=sections[sec+1]?.s??finish
    if(last!==sec){
      last=sec
      put('station',String(sec+1).padStart(2,'0'))
      put('sector-name',nameOf(m,sections[sec]))
      put('upcoming',sec+1<sections.length?nameOf(m,sections[sec+1]):tr(m,'Finish','終點'))
    }
    put('metres',tr(m,'Next','下一段')+'  '+Math.max(0,Math.ceil(d-s))+' m')
    const ms=clock(time)
    put('race-time',ms.slice(0,-4))
    put('fractions',ms.slice(-4))
    progress.style.transform='scaleX('+clamp(s/finish)+')'
    power.style.transform='scaleX('+clamp(b.preload)+')'
    put('velocity',String(Math.round(b.speed*3.6)))
    put('paving',tr(m,...surfaces[b.grounded?b.surface:'air']))
    const go=m.phase==='live'&&time<.72&&!m.ride.index
    const notice=go||m.phase!=='live'
    const coach=m.phase+' '+m.coach+' '+Math.ceil(b.countdown)+' '+go
    if(coach!==lastCoach){
      put('instruction',notice?startText(m,b):'',true)
      lastCoach=coach
    }
    if(b.crash!==lastCrash){
      layer.classList.toggle('fallen',!!b.crash)
      lastCrash=b.crash
    }
    const uiTime=b.crash?clamp((b.crashTime-1.36)*4.5):0
    flashes.style.opacity=String(Math.max(uiTime,b.scrape*.76,b.crash?Math.max(.04,1-b.crashTime*2):0))
    put('toast',b.crash?`<strong>${tr(m,...(reasons[b.crash]||['Short landing','未能越過']))}</strong>
        ${tr(m,'Back on course in','即將重新出發')} ${Math.max(0,1.6-b.crashTime).toFixed(1)} s`:
      m.locked>time?tr(m,'Race day · No restarts','正式比賽無法重來'):
      m.cameraTime>time?(m.cam==='chase'?tr(m,'Chase','追蹤鏡頭'):tr(m,'Helmet','頭盔鏡頭')):'',true)
    put('note',caution(m,b),true)
    const split=(!b.crash&&m.split&&time-m.split.time<4)?m.split:null
    if(gate!==split){
      gate=split
      put('checkpoint',gate?splitPanel(m,gate):'',true)
    }
    const pace=m.pace
    const age=m.split?time-m.split.time:Infinity
    const tip=!notice&&!split&&ridingTip(m,b)
    if(tip)put('sector-diff',tip,true)
    else if(!notice&&!split&&pace&&time>1.5){
      const label=pace.kind==='daily'?tr(m,'Daily','每日目標'):pace.name||tr(m,'Best','最佳')
      put('sector-diff',icon('ghost')+label+delta(Math.round(pace.delta*100)/100),true)
    }else if(!notice&&!split&&age>4&&m.split){
      put('sector-diff',tr(m,'Leader','領先者')+' '+delta(m.split.posted.leader),true)
    }else if(!m.touch&&!b.crash&&s<32&&time<5)put('sector-diff',hint(key(m,'camera'),tr(m,'Camera','鏡頭'))+hint(key(m,'guide'),tr(m,'Guide','路線')),true)
    else put('sector-diff','')
  }
}
