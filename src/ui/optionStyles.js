export const optionStyles=`
.info-page,.withdraw-page{background:linear-gradient(119deg,#051831f5,#051931dd 72%,#061222ce)}
[data-light=dusk] .info-page{background:linear-gradient(119deg,#1a1632f5,#291631d8 72%,#13182ecc)}
.info-page{gap:2.1vh}
.info-panel{display:flex;flex-direction:column;gap:1.55em;width:min(100%,70em);min-height:0;align-self:center;margin:auto 0}
.info-panel [data-scroll]{min-height:0;padding:.71em 1em .9em .75em}
.panel-actions{display:flex;gap:1.47em;align-items:center;justify-content:center;flex:none}
.info-panel .panel-actions .primary{min-width:9em}
.info-page h3,.devices button{color:var(--gold);font:italic 800 1.35em var(--race);text-transform:uppercase;letter-spacing:.038em}
.options{display:grid;grid-template-columns:1fr 1fr;gap:4.7em}
.options .choice{grid-template-columns:minmax(8.4em,1fr) 2.5em 9.7em 2.5em;min-height:3.73em}
.options article h3{margin-bottom:.54em}
.options .choice .setting{font-size:.98em}
.control-table>div{display:grid;grid-template-columns:1.61fr 1fr .8fr;align-items:center;font-size:.95em;border-bottom:1px solid #fff2;padding:.27em 0}
.control-table>div:first-child{font:800 1em var(--race);color:var(--gold);text-transform:uppercase;letter-spacing:.05em;padding-bottom:.89em}
.control-table>div span:nth-child(n+2){text-align:center}
.tips p,.credits p,.map-hint{line-height:1.61;color:#e8f1fb;max-width:52em;text-wrap:pretty}
.tips p:not(:last-child){margin-bottom:1.5em}
.credits{margin:auto;width:fit-content}
.credits h2,.decision h2{font:italic 900 3.6em/1 var(--heavy);text-transform:uppercase;letter-spacing:.023em;margin-bottom:.16em}
.credits h3{margin:1.24em 0 .35em}
.devices{display:flex;gap:2em}
.devices button{color:var(--paper);font-size:1.18em;padding:.72em .28em;border-bottom:.26em solid transparent}
.devices button.current,.devices button:hover{color:var(--gold);border-color:var(--gold)}
.map-hint{margin:.96em 0}
.mapping{display:grid;grid-template-columns:repeat(2,1fr);gap:0 2.38em}
.mapping button{justify-content:space-between;border-bottom:1px solid #bde1ff33;min-height:2.87em;padding:.44em .98em;white-space:normal;text-align:left;font-weight:600}
.mapping button.altered kbd{color:var(--mint);border-color:var(--mint)}
.mapping button.active,.mapping button:hover{background:#233d59;color:var(--gold)}
.listen{position:fixed;inset:0;z-index:3;background:#05172beb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.45em;pointer-events:auto}
.listen h3{font-size:2.4em}
.listen p{font-size:1.2em}
.pause-page,.kit-page{background:linear-gradient(90deg,#061931f7,#05172edb 26%,#06193257 56%,transparent),linear-gradient(0deg,#06162575,transparent 42%)}
.paused,.kit-options{margin:auto 0 auto 3vw;position:relative;width:fit-content}
.paused small,.kit-options small{font:700 clamp(13px,1.38vw,24px)/1 var(--race);color:var(--gold);letter-spacing:.05em;text-transform:uppercase}
.paused h2,.kit-options h2{margin:.16em 0 .33em;font:italic 900 calc(5.46*var(--unit))/1 var(--heavy);letter-spacing:.032em;text-transform:uppercase;text-shadow:-.041em .049em 0 var(--red)}
.paused .menu{margin-top:2vh;width:calc(26*var(--unit))}
.paused .menu-item{font-size:calc(1.59*var(--unit))}
.kit-page [data-orbit]{position:absolute;inset:0;cursor:grab;touch-action:none}
.kit-picker{display:flex;align-items:center;gap:1.33em;margin-top:2.7em}
.kit-preview{width:6em;aspect-ratio:1;border-radius:.22em;background:#132b4a;border:1px solid #bff1ff33;padding:.58em}
.kit-preview.chosen{box-shadow:0 .36em 0 var(--red)}
.kit-preview.active,.kit-preview:hover{background:var(--paper)}
.kit-preview span{display:block;width:100%}
.kit-options p{margin:2.1em 0 2.91em;display:flex;gap:.64em;font-weight:600}
.decision{margin:auto;text-align:center}
.decision p{margin:1.34em auto 2.5em;max-width:32em;line-height:1.56}
.decision>div{display:flex;gap:1.2em;justify-content:center}
/* The riding guide has longer lines than the binding table beside it. */
@media(min-width:960px) and (min-height:600px) and (min-aspect-ratio:9/10){
 [data-screen=controls] .info-panel{width:min(100%,80em);font-size:clamp(12px,min(max(13px,1.08vw),1.98vh),21px);gap:1.15em}
 [data-screen=controls] .info-panel [data-scroll]{padding-block:.43em}
 [data-screen=controls] .info-page .options{display:flex;gap:3.4em}
 .control-table{flex:0 0 39.5%}
 .control-table>div{padding-block:.19em}
 .tips{flex:1}
 .options .tips h3{font-size:1.27em;margin-bottom:.3em}
 .tips p{line-height:1.45}
 .tips p:not(:last-child){margin-bottom:1.02em}
}
@media(min-width:960px) and (min-height:600px) and (max-height:680px){
 [data-screen=controls] .info-page{gap:1.46vh;padding-block:max(2.68vh,env(safe-area-inset-top)) max(2.68vh,env(safe-area-inset-bottom))}
}
@media(max-width:1180px){
 .options{gap:2.18em}
}
@media(max-width:852px){
 .options{gap:1.97em}
 .options .choice{grid-template-columns:minmax(7em,1fr) 2.16em 8.45em 2.16em}
}
@media(max-height:590px) and (min-aspect-ratio:1/1){
 .info-panel,.kit-options{font-size:clamp(11px,2.54vh,14px);gap:.98em}
 .info-page footer,.pause-page footer,.kit-page footer{display:none}
 .kit-picker{margin-top:1.44em}
 .kit-preview{width:5.2em}
 .kit-options p{margin:1.28em 0 1.98em}
 .options .choice{min-height:3.18em}
 .paused h2{font-size:8.2vh}
 .paused .menu{width:46vh}
 .paused .menu-item{font-size:3.65vh}
}
@media(max-width:719px),(max-aspect-ratio:9/10){
 [data-screen=settings] .info-page{gap:1.35vh}
 .info-panel{gap:1em}
 .info-panel [data-scroll]{padding:.34em .51em .75em}
 .info-page .options{display:flex;flex-direction:column;gap:1.09em}
 .options article h3{margin-bottom:.32em}
 .info-page .options .choice{min-height:clamp(38px,calc(7vh - 17px),3.28em)}
 .options .choice{grid-template-columns:minmax(5.9em,1fr) 2.28em 7.66em 2.28em}
 .options .choice label{padding-left:.39em;gap:.29em}
 .info-page .panel-actions,.decision>div{font-size:clamp(10px,2.71vw,15px);gap:.84em}
 .panel-actions .action-button{padding-inline:1em}
 .devices{gap:.98em}
 .devices button{font-size:1.04em}
 .mapping{grid-template-columns:1fr}
 .kit-preview{width:min(18vw,6em)}
}
/* Keep both groups in reach on a phone turned sideways. */
@media(max-height:650px) and (min-width:530px) and (min-aspect-ratio:1/1){
 [data-screen=settings] .info-page{gap:1.35vh}
 [data-screen=settings] .info-panel{font-size:clamp(11px,min(2.54vh,2vw),14px)}
 [data-screen=settings] .panel-actions{font-size:1em}
 [data-screen=settings] .info-panel [data-scroll]{padding:.31em .68em}
 .info-page .options{display:grid;gap:1.84em;grid-template-columns:repeat(2,minmax(0,1fr))}
 .options article h3{margin-bottom:.26em}
 .info-page .options .choice{grid-template-columns:minmax(5em,1fr) 2.48em 7.76em 2.48em;min-height:clamp(30px,calc(11vh - 10px),3.18em)}
}
@media(max-aspect-ratio:9/10){
 .paused{margin-left:6vw}
 .paused h2{font-size:14.5vw}
 .paused .menu{width:min(75vw,48vh);gap:1.66vw}
 .paused .menu-item{font-size:clamp(17px,2.78vh,32px)}
 .kit-page{background:linear-gradient(0,#05172ef5,transparent 60%)}
 .kit-options{margin:auto auto var(--safe-b);text-align:center}
 .kit-options h2{font-size:9vw}
 .kit-options small{display:none}
 .kit-picker{margin:.64em 0 1.39em}
 .kit-options p,.kit-page footer,.info-page footer,.pause-page footer{display:none}
 .kit-options .action-button{font-size:1em;padding:.85em 2em}
}
`

