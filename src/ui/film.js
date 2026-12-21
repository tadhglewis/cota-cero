import {tool,tr,icon} from './base.js'
import {clock} from '../series.js'

export function replay(m){
  const {film:f}=m
  return `<section class="cinema">
    <div class="film-title">
      ${tool('back',tr(m,'Results','成績'),'back')}
      <span>${tr(m,'Replay','重播')}</span>
      <small id="view-label"></small>
    </div>
    <div class="timeline">
      ${tool('previous',tr(m,'Previous jump','上次跳躍'),'skipBack')}
      ${tool('play',tr(m,'Play / pause','播放／暫停'),'go')}
      ${tool('next',tr(m,'Next jump','下次跳躍'),'skipNext')}
      <b id="elapsed"></b>
      <label><input id="transport" aria-label="${tr(m,'Position','時間')}" type="range" min="0" max="${f.duration}" step=".01">
      ${f.jumps.map(t=>`<i style="left:${100*t/f.duration}%"></i>`).join('')}</label>
      <b class="total">${clock(f.stop,2)}</b>
      ${f.highlight!=null?tool('hero',tr(m,'Biggest jump','最大跳躍'),'star'):''}
      ${tool('guide',tr(m,'Automatic slow motion','自動慢動作'),'speed')}
      ${tool('camera',tr(m,'Camera','鏡頭'),'camera')}
    </div></section>`
}
export function filmHud(root,m){
  const f=m.film
  const get=k=>root.querySelector(k)
  const elapsed=get('#elapsed'),view=get('#view-label')
  const bar=get('#transport'),toggle=get('[data-action=play]'),slow=get('[data-action=guide]')
  const labels={helmet:['Helmet','頭盔'],chase:['Chase','追蹤'],track:['Trackside','路旁'],drone:['Aerial','空拍'],scene:['Camera','鏡頭']}
  let paused=null
  return ()=>{
    if(paused!==f.paused){
      paused=f.paused
      toggle.innerHTML=icon(paused?'go':'pause')
    }
    slow.classList.toggle('enabled',f.director)
    if(!f.seeking)bar.value=String(f.time)
    elapsed.textContent=clock(Math.min(f.time,f.stop),2)
    view.textContent=(f.view==='auto'?tr(m,'Auto','自動')+' · ':'')+tr(m,...labels[f.cam])+(f.rate<.98?'  '+f.rate.toFixed(2)+'×':'')
  }
}
export const filmStyles=`
.cinema{position:absolute;inset:0;background:linear-gradient(0deg,#04192baa,transparent 24%)}
.film-title,.timeline{position:absolute;left:var(--safe-l);display:flex;align-items:center;gap:.59em}
.film-title{top:var(--safe-t);background:#051931d9;padding-right:1em;border-radius:.3em}
.film-title span{font:800 italic 1.24em var(--race);text-transform:uppercase;color:var(--gold)}
.film-title small{font-weight:600;margin-left:.51em}
.timeline{right:var(--safe-r);bottom:var(--safe-b);padding:.53em .64em;border-radius:.4em;background:#03152be8}
.timeline button,.film-title .tool{border:none;background:none}
.timeline .enabled{color:var(--gold)}
.timeline b{font:700 1em var(--race);min-width:4.61em;text-align:center}
.timeline label{position:relative;flex:1;display:flex;margin-inline:.72em}
.timeline i{position:absolute;top:0;bottom:0;width:.24em;border-radius:.18em;background:var(--paper);pointer-events:none;opacity:.5;height:.38em}
#transport{appearance:none;width:100%;background:none;accent-color:var(--gold);margin:0;height:2.24em;cursor:pointer}
#transport::-webkit-slider-runnable-track{background:#7d95b5;height:.4em;border-radius:.25em}
#transport::-webkit-slider-thumb{appearance:none;background:var(--gold);height:1.31em;width:1.31em;border-radius:100%;margin-top:-.45em}
#transport::-moz-range-track{background:#7d95b5;height:.4em;border-radius:.25em}
@media(max-width:740px){
 .timeline{gap:.36em;font-size:12px}
 .timeline button{min-width:2.38em;font-size:12px}
 .timeline .total{display:none}
}
@media(max-width:530px){
 .timeline{justify-content:space-between}
 .timeline label{position:absolute;bottom:115%;left:0;right:0;margin:0}
 .timeline b{font-size:.9em}
}
`
