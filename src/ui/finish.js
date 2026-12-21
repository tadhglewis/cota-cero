import {tr,nameOf,band,icon,button,medalName} from './base.js'
import {primary,actionButton} from './form.js'
import {modeName,delta} from './hud.js'
import {dailyComparison} from './target.js'
import {clock,gap as margin,practiceTarget,difference} from '../series.js'
import {COURSES} from '../route.js'

export function finish(m){
  return `<section class="finish-banner"><h2>${tr(m,'Finish','終點')}</h2>
    <p>${clock(m.board.result.time)}</p>
    ${button('results',tr(m,'Results','成績'),'arrows','continue')}</section>`
}
function classification(m,board){
  const {rows}=board.field
  return `<article class="classification">
    <h3>${icon('podium')}${tr(m,'Standings','排名')}</h3>
    <div class="table-head"><span>#</span><span>${tr(m,'Rider','車手')}</span><span>${tr(m,'Club','車隊')}</span><span>${tr(m,'Time','時間')}</span></div>
    <div data-scroll class="finish-rows" tabindex="0">
    ${rows.map(({time,name,club,player,rank})=>`<div class="finish-row ${player?'personal':''}">
      <b>${String(rank).padStart(2,'0')}</b>
      <span>${player?tr(m,'You','你'):name}</span>
      <small>${club}</small>
      <b>${clock(time)}</b>
    </div>`).join('')}</div></article>`
}
function reports(m,narrow){
  const {partial}=m.board.result
  const active=m.tab==='field'&&!narrow?'splits':m.tab
  const option=(tab,label,icon='')=>button('tab.'+tab,label,icon,tab===active?'current':'',
    'data-nav aria-pressed="'+(tab===active)+'"')
  return (narrow&&!partial?option('field',tr(m,'Standings','排名'),'podium'):'')+
    option('splits',tr(m,'Splits','累計'),'clock')+option('sectors',tr(m,'Sectors','單段'),'flag')
}

function splitTable(m,board){
  const c=COURSES[m.line]
  const from=m.mode==='practice'
  const sectors=m.tab==='sectors'
  const target=from?practiceTarget(board.splits):null
  const segment=tr(m,'Section','路段')
  const cols=[segment,sectors?tr(m,'Time','時間'):tr(m,'Split','累計'),tr(m,'Best','個人最佳'),tr(m,'Leader','領先者')]
  const marks=board.updated?.sectors??[]
  return `<article class="report">
    <h3>${reports(m,false)}
    <small>${from?tr(m,'Select a section to ride again','選擇路段重新練習'):''}</small></h3>
    <div class="table-head">${cols.map(s=>`<span>${s}</span>`).join('')}</div>
    <div data-scroll class="split-rows" tabindex="0">
    ${board.splits.map(({time,index,posted,part})=>{
      const tag=from?'button':'div'
      const deltaTime=sectors?posted.sector:posted
      const focus=sectors&&target?.index===index
      return `<${tag} ${from?'type="button" data-action="drill.'+index+'" data-nav':''}
        class="finish-row${focus?' pinpoint':''}" title="${tr(m,'Section time','單段用時')} ${clock(part)}">
        <span>${marks.includes(index)?icon('star'):''}${nameOf(m,c.sections[index])}</span>
        <b>${clock(sectors?part:time)}</b>${delta(deltaTime.best)}${delta(deltaTime.leader)}</${tag}>`
    }).join('')}
    </div>
    <div class="report-foot">
      ${marks.length?`<small class="legend">${icon('star')}${tr(m,'Best section','單段最佳')}</small>`:''}
      ${target?`<button type="button" class="work-on" data-action="drill.${target.index}" data-nav>
        ${icon('reset')}<span>${tr(m,'Practice','練習')} <b>${nameOf(m,c.sections[target.index])}</b></span>
        <strong>${difference(target.loss)}</strong> ${target.column==='best'?tr(m,'vs best','與個人最佳比較'):tr(m,'vs leader','與領先者比較')}
      </button>`:''}
    </div>
  </article>`
}
export function results(m){
  const c=COURSES[m.line]
  const board=m.board,{field,updated,result,medal,previous}=board
  const {time,crashes,peak,partial,brushes}=result
  const practice=m.mode==='practice'
  const warmup=m.mode==='warmup'
  const words=warmup?tr(m,'Warm-up complete','熱身結束'):partial?tr(m,'Section practice','分段練習'):modeName(m)
  const headline=updated?.time?tr(m,'Personal best','個人最佳'):
    updated?.race?tr(m,'Race best','比賽最佳'):partial?nameOf(m,c.sections[result.start]):
    field.place===1?tr(m,'Winner','冠軍'):tr(m,'Finish time','完賽時間')
  let vs=m.warmup||previous
  const gap=!partial&&vs.time?delta(margin(time,vs.time))+' '+(m.warmup?tr(m,'vs warm-up','與熱身比較'):tr(m,'vs best','與個人最佳比較')):''
  const tabs=`<div class="report-tabs">${reports(m,true)}</div>`
  return `<section class="page results-page ${partial?'partial':''}" data-table="${m.tab}">
    ${band(m,words,true)}
    <div class="recap">
      <div class="headline">
        ${partial?'':`<div class="rank"><strong>${field.place}</strong><em>/ ${field.rows.length}</em></div>`}
        <div class="official"><b>${headline}</b><strong>${clock(time)}</strong></div>
        <div class="achievement">${medal?`<span class="coin place-${medal-1}">${icon('medal')}${medalName(m,medal)}</span>`:''}${gap?`<small>${gap}</small>`:''}</div>
        ${dailyComparison(m,board.daily)}
        <div class="rider-data">
          <span>${tr(m,'Top speed','極速')} <b>${Math.round(peak*3.6)} km/h</b></span>
          <span>${tr(m,'Brushes','擦撞')} <b>${brushes}</b></span>
          <span>${tr(m,'Crashes','摔車')} <b>${crashes}</b></span>
        </div>
      </div>
      ${tabs}
      <div class="time-tables">${partial?'':classification(m,board)}${splitTable(m,board)}</div>
      ${board.saved?'':`<p class="storage-warning">${tr(m,'Storage unavailable. Your run is in memory for this session.','無法寫入儲存空間，本次開啟遊戲期間仍保留成績。')}</p>`}
    </div>
    <footer>
      ${actionButton('title',tr(m,'Menu','主選單'),'back')}
      ${actionButton('replay',tr(m,'Replay','重播'),'replay')}
      ${practice? actionButton('select',tr(m,'Map','地圖'),'map'):''}
      ${warmup?primary('final',tr(m,'Start final','開始決賽')):practice?primary('again',tr(m,'Ride again','再騎一次')):primary('competition',tr(m,'Race again','再比一次'))}
    </footer>
  </section>`
}
