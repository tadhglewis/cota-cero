import {band,icon,tr,flag,navigation,medalName,nameOf,tool} from './base.js'
import {choose,primary,ghostChoice,cameraChoice} from './form.js'
import {COURSES} from '../route.js'
import {meeting,clock} from '../series.js'
import {today} from '../daily.js'
import {dailyGoal} from './target.js'

function brief(m){
  const {ghost}=m.settings
  if(m.mode==='warmup')return tr(m,'One warm-up, then one timed final from the hut.','從山頂出發，一次熱身，接著只有一次決賽機會。')
  if(m.section){
    const time=m.records[m.line].sectors[m.section]
    const mark=meeting(m.line).leader.splits
    const leader=mark[m.section]-mark[m.section-1]
    return tr(m,'Section best','單段最佳')+' <b>'+clock(time||NaN)+'</b>　'+tr(m,'Leader','領先者')+' <b>'+clock(leader)+'</b>'
  }
  if(ghost==='daily')return tr(m,'Full runs count. New target at midnight in Valparaíso.','完成全程即可挑戰。目標於瓦爾帕萊索午夜更新。')
  const target=ghost==='best'?m.records[m.line].time:ghost!=='off'&&meeting(m.line).rivals[Number(ghost.at(-1))-1]?.duration
  if(target){
    return icon('ghost')+tr(m,'Ghost time','幽靈成績')+' <b>'+clock(target)+'</b>'
  }
  if(ghost==='best')return tr(m,'Pick a gate to practice. A full run records your ghost.','點選計時門分段練習。完成全程可儲存個人幽靈。')
  return tr(m,'Pick a gate on the map to practice a section.','點選地圖上的計時門可以分段練習。')
}
function courseTitle(m,c){
  const name=nameOf(m,c),n=m.line+1,total=COURSES.length
  if(total<2)return `<h2>${name}</h2>`
  const label=tr(m,`Course ${n} of ${total}`,`賽道 ${n}，共 ${total} 條`)
  const prev=tr(m,'Previous course','上一條賽道')+' · '+nameOf(m,COURSES[(m.line+total-1)%total])
  const next=tr(m,'Next course','下一條賽道')+' · '+nameOf(m,COURSES[(m.line+1)%total])
  return `<div class="course-title" data-choice="course">
    <h2><button type="button" data-nav data-action="more.course" aria-label="${label} · ${name}" title="${next}" class="hill-name"><span>${name}</span></button></h2>
    <div class="course-switch">
      ${tool('less.course',prev,'prev','','tabindex="-1"')}
      <b aria-hidden="true">${n}<i></i>${total}</b>
      ${tool('more.course',next,'next','','tabindex="-1"')}
    </div>
  </div>`
}
// Keep each Spanish or Chinese name on a single baseline, even on phones
// where the system condensed font may be unavailable.
export function fitCourseName(root){
  const title=root.querySelector('.hill-name')
  if(!title)return
  const name=title.firstElementChild
  name.style.transform='scaleX('+Math.min(1,title.clientWidth/name.offsetWidth)+')'
}
export function medals(m,line,earned){
  return `<div class="podium">${COURSES[line].medals.map((t,i)=>
    `<span class="coin place-${i} ${earned>i?'earned':''}" title="${medalName(m,i+1)}">${icon('medal')}${clock(t,0)}</span>`).reverse().join('')}</div>`
}
export function select(m){
  const {line,section}=m
  const c=COURSES[line],r=m.records[line],practice=m.mode==='practice'
  const raceRecord=!practice&&r.race
  const start=section?String(section+1).padStart(2,'0')+' · '+nameOf(m,c.sections[section]):tr(m,'Start hut','起點小屋')
  return `<section class="page select-page">
    ${band(m,practice?tr(m,'Practice','自由練習'):tr(m,'Race day','正式比賽'))}
    <div class="sheet">
      <div class="chart"><div id="survey"></div></div>
      <div class="race-card">
        <div class="race-info">
          <div class="race-place">${flag}Valparaíso <i></i> Chile</div>
          ${courseTitle(m,c)}
          <div class="measure"><span>${icon('map')}${(c.finish/1000).toFixed(2)} km</span>
            <span>${icon('chute')}${Math.round(c.drop)} m</span><span>${icon('flag')}${c.sections.length} ${tr(m,'sections','段')}</span></div>
          <div class="goals">${medals(m,line,r.medal)}<span class="best-mark">${icon('clock')}<span>${raceRecord?tr(m,'Race best','比賽最佳'):tr(m,'Best','最佳')}</span><b>${raceRecord||r.time?clock(raceRecord||r.time):'—'}</b></span></div>
          ${dailyGoal(m,today(m))}
        </div>
        <div class="race-options">
          ${practice?choose(m,'section',tr(m,'Start','起點'),start,'pin'):`<div class="heat-plan">${icon('flag')}${tr(m,'Warm-up','熱身')}${icon('arrows')}${tr(m,'Final','決賽')}</div>`}
          ${ghostChoice(m)}${cameraChoice(m)}
        </div>
        <p class="brief">${brief(m)}</p>
        <div class="start-buttons">${primary('begin',practice?(section?tr(m,'Ride section','分段練習'):tr(m,'Start run','開始騎乘')):tr(m,'Start warm-up','開始熱身'))}</div>
      </div>
    </div>
    <footer><span class="source">© OpenStreetMap contributors · ODbL</span>${navigation(m,true,COURSES.length>1?tr(m,'Course','賽道'):'')}</footer>
  </section>`
}
export const selectStyles=`
.select-page{background:linear-gradient(120deg,#05152de8,#001426ef),linear-gradient(0deg,#061020,#07193400);--chart-height:69vh}
[data-light=dusk] .select-page{background:linear-gradient(120deg,#270f2cbb,#1f1538ec),linear-gradient(0deg,#07182c,#0a183100)}
.select-page .sheet{flex:1;display:grid;align-items:center;grid-template-columns:56vw 1fr;gap:3vw;min-height:0;margin-left:calc(0px - var(--safe-l));margin-block:1.4em}
.chart{height:min(var(--chart-height),100%);position:relative;border-block:4px solid var(--paper);box-shadow:0 1.5em 3.1em #0003;overflow:hidden}
#survey{position:absolute;inset:0;background:#e9cba1}
.chart:after{position:absolute;content:'';inset:0;box-shadow:inset 0 0 26px #8b512537;pointer-events:none}
.race-card{display:flex;flex-direction:column;gap:1.18em;font-size:clamp(13px,min(1.17vw,2.1vh),24px);min-width:0;container-type:inline-size}
.race-place{display:flex;align-items:center;gap:.73em;font:700 1.12em/1 var(--race);letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}
.race-place i{width:.14em;height:1em;background:var(--red);transform:skew(-15deg)}
.race-card h2{font:italic 900 4.03em/1.17 var(--heavy);text-transform:uppercase;letter-spacing:.014em;margin:.19em 0 .18em -.033em}
.race-card:lang(zh-Hant) h2{font-size:3.46em}
.course-title{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1.4em}
.hill-name{display:flex;width:100%;justify-content:flex-start;text-transform:inherit;font:inherit;letter-spacing:inherit}
.hill-name span{flex:none;transform-origin:left center}
.hill-name:is(:hover,.active){color:var(--gold)}
.course-switch{display:flex;align-items:center;margin-right:.31em;gap:.23em}
.course-switch b{display:flex;align-items:center;gap:.24em;min-width:2em;justify-content:center;font:italic 800 1.2em/1 var(--race);color:var(--gold)}
.course-switch i{width:.12em;height:.86em;transform:skewX(-21deg);background:var(--red)}
.course-switch .tool{transform:skewX(-9deg);background:#193351;border-color:#b6d1ea66;font-size:inherit;min-width:2.72em;height:2.85em}
.course-switch .glyph{transform:skewX(9deg);stroke-width:3}
.course-title:has(.active) .tool,.course-switch .tool:hover{background:var(--gold);color:var(--ink);border-color:var(--gold)}
.measure,.measure span,.goals,.podium,.coin,.best-mark,.heat-plan,.brief,.start-buttons{display:flex;align-items:center}
.measure{gap:1.64em;font-weight:700}
.measure span,.coin,.best-mark{gap:.52em;white-space:nowrap}
.measure .glyph{color:#b6d1ea}
.goals{margin-top:1.26em;gap:1.4em;flex-wrap:wrap}
.podium{gap:.98em}
.coin,.best-mark{gap:.36em;font-size:.98em;font-weight:700}
.coin .glyph{stroke-width:2.2;width:1.2em;height:1.2em}
.coin.place-0 .glyph{color:#ffa66a}
.coin.place-1 .glyph{color:#c0dbec}
.coin.place-2 .glyph{color:var(--gold)}
.coin.earned{color:var(--mint)}
.best-mark{border-left:1px solid #abc2da6e;padding-left:1.4em}
.race-options{border-top:1px solid #bbd4eb38}
.race-options .choice{min-height:3.53em;grid-template-columns:1fr 2.25em minmax(10em,1.61fr) 2.25em}
.race-options .setting{font-weight:700}
.race-card .brief{color:#c6d3e4;min-height:2.48em;font-weight:500;font-size:.95em;gap:.48em}
.race-card .brief b{color:var(--paper)}
.heat-plan{min-height:3.53em;gap:.82em;border-bottom:1px solid #bbd4eb38;font:italic 800 1.03em var(--race);text-transform:uppercase;color:var(--gold)}
.start-buttons{gap:1em;padding-inline:.4em}
.start-buttons .primary{min-width:14em;justify-content:space-between}
.source{font-size:clamp(10px,.92em,20px);color:#bfcee1}
@media(max-width:1150px){
 .race-card{gap:.87em}.race-card h2{font-size:3.56em}.goals,.measure{gap:.85em}
 .best-mark{padding-left:.8em}.podium{gap:.65em}
 .race-options .choice{min-height:3.12em}
}
@media(max-height:600px) and (min-aspect-ratio:13/10){
 .select-page{--chart-height:72vh}
 .select-page .sheet{margin-block:.56em;grid-template-columns:53vw 1fr;gap:2.72vw}
 .race-card{font-size:clamp(10px,min(2.96vh,1.76vw),16px);gap:.57em}
 .race-card h2,.race-card:lang(zh-Hant) h2{font-size:2.7em;margin-block:0 .15em}
 .race-place{display:none}
 .race-options .choice,.heat-plan{min-height:2.9em}
 .race-options .choice{grid-template-columns:1fr 3em 1.94fr 3em}
 .race-options:lang(zh-Hant) .choice{grid-template-columns:1.55fr 2.54em 1.74fr 2.54em}
 .goals{margin-top:.65em;gap:1em}
 .race-card .brief{min-height:1.6em}
 .start-buttons .primary{padding:.7em 1.14em}
 .source{font-size:10px}
}
@media(max-aspect-ratio:13/10){
 .select-page{--safe-t:max(2.7vh,env(safe-area-inset-top));--safe-b:max(2.7vh,env(safe-area-inset-bottom));--chart-height:35vh}
 .select-page .sheet{margin:1.25vh 0 1.26vh;display:flex;flex-direction:column;gap:1.75vh;justify-content:center}
 .chart{width:min(100%,84vh);height:var(--chart-height);min-height:22vh;border:0}
 .race-card{width:min(100%,68vh);font-size:clamp(12px,1.76vh,22px);gap:.75em}
 .race-card h2,.race-card:lang(zh-Hant) h2{font-size:2.74em;margin-block:0 .18em}
 .race-place{display:none}
 .race-card .brief{min-height:1.5em;font-size:.91em}
 .race-options .choice,.heat-plan{min-height:3.15em}
 .race-options .choice{grid-template-columns:.94fr 2.5em 2fr 2.5em}
 .race-options:lang(zh-Hant) .choice{grid-template-columns:1.35fr 2.5em 1.6fr 2.5em}
 .goals{margin-top:.72em}.goals,.measure{justify-content:space-between}
 .start-buttons .primary{width:100%;padding-block:.79em}
 .select-page footer{flex-direction:row-reverse;justify-content:center}
 .select-page footer .nav-hints{display:none}
 .source{font-size:11px}
}
@media(max-height:650px) and (max-aspect-ratio:13/10){
 .race-card{font-size:clamp(11px,1.91vh,12px);gap:.62em}
 .race-card h2,.race-card:lang(zh-Hant) h2{font-size:2.57em;margin-block:.11em .22em}
 .race-options .choice,.heat-plan{min-height:2.95em}
 .select-page .sheet{gap:1.44vh}
 .select-page .chart{height:min(34vh,67vw)}
}
@media(max-height:525px) and (max-aspect-ratio:13/10){
 .race-card{gap:.47em}
 .race-options .choice,.heat-plan{min-height:2.74em}
 .select-page .sheet{gap:.78vh}
 .select-page .chart{height:min(28vh,60vw)}
}
@media(min-height:600px) and (max-height:740px) and (min-aspect-ratio:13/10){
 .race-card{gap:.68em}
 .race-card h2{font-size:3.26em}
 .race-options .choice{min-height:3.12em}
}
@media(max-height:349px) and (min-aspect-ratio:13/10){
 .select-page{--safe-t:max(2.1vh,env(safe-area-inset-top));--safe-b:max(1.6vh,env(safe-area-inset-bottom));--chart-height:69vh}
 .select-page .sheet{margin-block:.3em;grid-template-rows:minmax(0,1fr)}
 .race-card{gap:.34em}
 .race-options .choice,.heat-plan{min-height:2.7em}
 .goals,.race-card .daily-goal{margin-top:.41em}
 .start-buttons .primary{padding-block:.61em}
}
@media(max-height:500px) and (max-aspect-ratio:13/10){
 .select-page .sheet{margin-block:.68vh}
 .race-card{gap:.32em}
 .goals,.race-card .daily-goal{margin-top:.42em}
 .start-buttons .primary{padding-block:.66em}
}
@container (max-width:25.5em){
 .goals{gap:.62em;font-size:min(1em,max(10px,4.62cqi))}
 .podium{gap:.61em}
 .coin{gap:.24em}
 .best-mark{padding-left:.67em}
 .best-mark .glyph{display:none}
}
@container (max-width:22.5em){
 .best-mark .glyph{display:block}
 .best-mark>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 .course-title{gap:1em}
 .course-switch b{font-size:1em}
 .podium{gap:.48em}
}
@media(max-width:760px){
 .select-page .nav-hints{display:none}
}
`
