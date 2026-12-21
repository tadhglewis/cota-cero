import {tr,icon} from './base.js'
import {clock,difference} from '../series.js'

export const dailyName=m=>tr(m,'Daily target','每日目標')

// Use the date pinned to the run. Reinterpreting it in the local time zone
// could put the wrong day on a late finisher's ticket.
function calendar(m,date){
  const [,mm,dd]=date.split('-')
  const month=tr(m,'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[+mm-1],+mm+'月')
  return `<time class="port-date" datetime="${date}"><span>${month}</span><b>${+dd}</b></time>`
}

export function dailyGoal(m,d){
  const selected=m.settings.ghost==='daily'
  const name=dailyName(m),time=clock(d.target)
  const prompt=selected?tr(m,'Ghost on','已選幽靈'):tr(m,'Use ghost','選用幽靈')
  const action=selected?tr(m,'Switch to personal best','改用個人最佳'):prompt
  const best=d.best?clock(d.best):''
  const caption=[name,time,best&&tr(m,'Today’s best','今日最佳')+' '+best,d.won?tr(m,'Target met','已達標'):'',action].filter(Boolean).join(' · ')
  return `<div class="daily-row" data-choice="ghost" role="group" aria-label="${tr(m,'Ghost','幽靈車手')}">
    <button type="button" class="daily-goal ${d.won?'goal-met':''}" data-nav data-action="daily"
        aria-pressed="${selected}" aria-label="${d.date} · ${caption}" title="${caption}">
      ${calendar(m,d.date)}
      <span class="goal-name">${name}</span><strong>${time}</strong>
      ${best?`<span class="today-time">${d.won?icon('check'):''}${tr(m,'Today','今日')} ${best}</span>`:''}
      <span class="goal-ghost">${icon('ghost')}${best?'':`<span>${prompt}</span>`}</span>
    </button>
  </div>`
}

export function dailyComparison(m,d){
  if(!d)return ''
  const status=d.beat?tr(m,'Daily target met','每日目標達成'):dailyName(m)
  return `<div class="daily-result ${d.beat?'goal-met':''}" role="group" aria-label="${dailyName(m)}">
    ${calendar(m,d.date)}
    <span class="goal-name">${d.beat?icon('check'):''}${status}</span>
    <strong>${clock(d.target)}</strong>
    <b class="day-diff">${difference(d.delta)}</b>
  </div>`
}

export const targetStyles=`
.daily-goal,.daily-result{--tint:#9edfeb;display:flex;align-items:center;gap:.66em;position:relative;isolation:isolate;white-space:nowrap;font-weight:700}
.goal-met{--tint:var(--mint)}
.daily-goal:before,.daily-result:before{content:'';position:absolute;inset:0;z-index:-1;border-radius:.19em;background:linear-gradient(101deg,#408ba954,#4ebbe320),repeating-linear-gradient(-58deg,#91cbda09 0 .24em,transparent .24em .49em)}
.goal-met:before{background:linear-gradient(101deg,#22a79045,#2ec9ad20),repeating-linear-gradient(-58deg,#7deadd0d 0 .24em,transparent .24em .49em)}
.port-date{display:grid;text-align:center;flex:none;width:1.97em;align-self:center;overflow:hidden;line-height:1;background:var(--paper);border-radius:.15em;box-shadow:0 .13em .13em #0512215e;transform:skewX(-6deg)}
.port-date span{background:#d73522;color:#fff;font:800 .68em/1.16 var(--race);padding-top:.05em;letter-spacing:.04em}
.port-date b{color:var(--ink);font:900 1.1em/1.12 var(--race)}
.goal-name{display:flex;align-items:center;gap:.34em;color:var(--tint);font:italic 800 1.04em var(--race);text-transform:uppercase;letter-spacing:.028em}
.daily-goal strong,.daily-result strong{font:800 1.12em var(--race)}
.daily-goal{justify-content:flex-start;width:100%;margin-top:1.08em;padding:.45em .87em .45em .74em}
.daily-goal:is(:hover,.active):before{outline:2px solid var(--gold);background-color:#50789e42}
.goal-ghost,.today-time{display:flex;align-items:center;gap:.38em;color:var(--tint);font-size:.95em}
.goal-ghost .glyph{width:1.34em;height:1.34em;stroke-width:2.45}
.today-time,.daily-goal strong+.goal-ghost{margin-left:auto}
.today-time .glyph,.daily-result .glyph{stroke-width:3.8}
.daily-goal[aria-pressed=true] .goal-ghost{color:var(--gold)}
.daily-goal[aria-pressed=true] .goal-ghost .glyph{fill:var(--gold);stroke:var(--ink);stroke-width:1.5}
.daily-result{margin-left:auto;padding:.61em .9em;display:grid;grid-template-columns:auto auto auto;column-gap:.72em;row-gap:.24em}
.daily-result .port-date{grid-row:1/3;font-size:1.26em;margin-right:.18em}
.daily-result .goal-name{grid-column:2/4;font-size:1.05em}
.day-diff{color:#ff9470;font:800 1.04em var(--type)}
.goal-met .day-diff{color:var(--mint)}
.headline:has(.daily-result){gap:1.7em}
.daily-result+.rider-data{margin-left:1em;gap:1.62em}
@media(min-width:1191px) and (max-width:1320px){
 .headline:has(.daily-result){gap:1.26em}
 .daily-result+.rider-data{margin-left:0;gap:1.49em}
}
@media(max-width:1190px),(max-aspect-ratio:11/10){
 .headline:has(.daily-result){flex-wrap:wrap;column-gap:1.28em;row-gap:.78em}
 .daily-result{order:5;display:flex;flex-basis:100%;gap:.69em;padding:.32em .85em}
 .daily-result .port-date{font-size:.96em}
 .daily-result .day-diff{margin-left:auto}
 .daily-result+.rider-data{margin-left:auto;gap:1.2em}
}
@media(max-aspect-ratio:11/10),(max-width:724px) and (min-height:572px){
 .headline:has(.daily-result){display:grid;grid-template-columns:auto 1fr auto;gap:.75em .84em}
 .headline:has(.daily-result) .official strong{font-size:7.68vw}
 .headline:has(.daily-result) .rank{font-size:.88em;margin-left:.6em}
 .headline:has(.daily-result) .rank strong{font-size:7.86vw}
 .headline:has(.daily-result) .achievement small{font-size:.95em}
 .daily-result,.daily-result+.rider-data{grid-column:1/-1;width:100%}
}
@media(max-width:370px){
 .headline:has(.daily-result){column-gap:.54em}
 .headline:has(.daily-result) .official strong{font-size:7.46vw}
 .headline:has(.daily-result) .achievement .coin{font-size:1.31em}
 .daily-result{gap:.44em;padding-inline:.52em}
 .daily-result .goal-name{font-size:.94em}
}
@media(max-height:600px) and (min-aspect-ratio:13/10),(max-aspect-ratio:13/10){
 .daily-goal{margin-top:.69em;padding-block:.34em}
}
@container (max-width:28em){
 .daily-goal .today-time+.goal-ghost{display:none}
 .daily-goal{gap:.45em;padding-inline:.53em}
 .daily-goal .goal-name{font-size:.92em}
 .daily-goal strong{font-size:1.02em}
 .daily-goal .today-time{font-size:.87em}
}
@container (max-width:23.5em){
 .daily-goal{display:grid;grid-template-columns:auto auto 1fr;grid-template-rows:auto auto;text-align:left;row-gap:0;padding-block:.19em}
 .daily-goal .port-date{grid-row:1/3}
 .daily-goal .goal-name,.daily-goal strong{grid-column:2;line-height:1.18}
 .daily-goal .today-time,.daily-goal strong+.goal-ghost{grid-column:3;grid-row:1/3}
}
`
