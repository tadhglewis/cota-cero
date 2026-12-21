export const finishStyles=`
.finish-banner{position:absolute;inset:14% 0 6%;display:flex;flex-direction:column;align-items:center;animation:pop .24s ease-out}
.finish-banner h2{font:italic 900 min(7.54vw,12vh)/1 var(--heavy);text-transform:uppercase;text-shadow:-.028em .054em var(--red),-.063em .071em var(--ink)}
.finish-banner p{font:900 italic clamp(24px,3.2vw,62px) var(--race);text-shadow:0 .08em .23em var(--ink);margin-top:.32em}
.continue{background:var(--ink);padding:.87em 1.3em;border-radius:.3em;margin-top:auto;font-weight:700}
.results-page{background:linear-gradient(124deg,#06162bf8,#081c35e5);gap:2.51vh}
.recap{max-width:90em;width:100%;margin:auto;min-height:0;display:flex;flex-direction:column;gap:2.45vh}
.headline,.rider-data,.achievement,.official,.rank,.rank b,.time-tables h3,.legend,.report-tabs{display:flex;align-items:center}
.achievement,.official{flex-direction:column;align-items:flex-start;gap:.28em}
.headline{gap:2.2em;font-family:var(--race)}
.official strong{font:italic 900 clamp(34px,4.38vw,88px)/.98 var(--race);letter-spacing:-.029em}
.official>b{font-size:1.12em;text-transform:uppercase;color:var(--gold);letter-spacing:.1em}
.rank{transform:skewX(-11deg);padding:.86em 1.57em .76em 1.26em;align-items:baseline;gap:.42em;background:var(--gold);color:var(--ink);box-shadow:-.39em .39em 0 var(--red);margin:0 0 .42em .85em}
.rank strong{font:900 clamp(37px,5.54vw,115px)/1 var(--heavy)}
.rank em{opacity:.77;white-space:nowrap;font-style:normal;font-weight:700;font-size:1.35em}
.achievement{gap:.44em}
.achievement .coin{font:italic 900 1.92em var(--race);text-transform:uppercase}
.achievement small{white-space:nowrap;font:600 1em var(--type)}
.rider-data{margin-left:auto;gap:2.1em}
.rider-data span{display:grid;gap:.22em;font:600 .98em var(--type);color:#bbd2e9}
.rider-data b{font:italic 900 1.75em var(--race);color:var(--paper)}
.time-tables{display:grid;grid-template-columns:4fr 5fr;gap:3.3vw;min-height:0}
.time-tables article{display:flex;flex-direction:column;overflow:hidden}
.time-tables h3{color:var(--paper);font:800 italic 1.3em var(--race);text-transform:uppercase;gap:.62em;flex:none;margin-bottom:.63em}
.time-tables h3 .glyph,.legend .glyph,.report .finish-row .glyph{color:var(--gold)}
.time-tables h3 small{font:500 .66em var(--type);margin-left:auto;color:#afc4dc;text-transform:none}
.time-tables [data-scroll]{scrollbar-gutter:stable}
.table-head,.finish-row{display:grid;align-items:center;gap:.56em;min-height:clamp(2.19em,4.01vh,3.3em);font-size:.96em;line-height:1.2;width:100%;text-align:right;padding:.16em .95em;font-variant-numeric:tabular-nums}
.classification :is(.table-head,.finish-row){grid-template-columns:1.54em 1.56fr 1fr 6em}
.report :is(.table-head,.finish-row){grid-template-columns:1.53fr .86fr .81fr .81fr}
.classification .finish-row :not(:last-child),.classification .table-head :not(:last-child),.report :is(.table-head,.finish-row) :first-child{text-align:left}
.classification .finish-row small{font-size:.95em;color:#adc4d9}
.classification .finish-row:not(.personal)>b:first-child{color:#9ab3d1}
.finish-row:nth-child(odd){background:#f4fdff09}
.finish-row{border-bottom:1px solid #a9cae820;font-weight:600}
.time-tables .table-head{font:700 .89em var(--race);letter-spacing:.018em;text-transform:uppercase;padding-right:1.39em;background:#253a53;color:#deebf8;min-height:2.49em}
.classification .finish-row.personal{background:var(--gold);color:var(--ink)}
.classification .finish-row.personal>*{color:var(--ink)}
.report .finish-row>span{text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.report .finish-row .glyph,.legend .glyph{display:inline-block;width:.97em;height:.97em;margin-right:.39em;fill:var(--gold)}
.report button.finish-row:is(.active,:hover){background:#30639085;box-shadow:inset .31em 0 var(--gold)}
.legend{font-size:.84em;color:#bed3ea;margin-left:.59em;white-space:nowrap}
.report h3 button{display:flex;gap:.39em;align-items:center;font:inherit;text-transform:uppercase;color:#9ab5d5;padding:0 .34em .24em}
.report h3 button .glyph{color:inherit}
.report h3 button.current{color:var(--gold);box-shadow:inset 0 -.14em var(--gold)}
.report h3 button:is(.active,:hover),.report-tabs button:is(.active,:hover){outline:1px solid #ffec9c}
.report-foot{display:flex;flex:none;align-items:center;gap:1em}
.report-foot:has(>*){margin-top:.54em}
.work-on{display:flex;align-items:center;gap:.52em;margin-left:auto;color:#c9dff6;font-size:.86em;background:#38577c69;padding:.51em .81em;border-radius:.22em;white-space:nowrap}
.work-on .glyph,.work-on span{color:var(--gold)}
.work-on strong{color:#ff9976}
.work-on:is(:hover,.active){background:#30567b;outline:1px solid var(--gold)}
.report .finish-row.pinpoint{background:#864b3b55;box-shadow:inset .24em 0 #ff9976}
.classification h3{padding-bottom:.24em}
.results-page footer{gap:1.25em;justify-content:flex-start}
.results-page footer .primary{margin-left:auto}
.results-page.partial .time-tables{grid-template-columns:auto}
.storage-warning{color:#ffba64}
.report-tabs{display:none}
/* Let both columns share the room above the action bar. Only short
   windows need the scrolling layout. */
@media(min-aspect-ratio:11/10) and (min-width:965px) and (min-height:620px){
 .time-tables [data-scroll]{display:flex;flex-direction:column}
 .time-tables .finish-row{flex:0 1 3.5em;min-height:1.85em}
 .classification .finish-row{min-height:1.51em;padding-block:.055em;font-size:.89em}
 .time-tables .classification .table-head{font-size:.89em}
 .report .finish-row{max-height:4.75vh}
 .report h3 button{font-size:.98em}
}
@media(max-width:1000px){
 .recap{font-size:clamp(11px,1.37vw,15px)}
 .rider-data{gap:1.1em}
 .time-tables{gap:1.7vw}
 .headline{gap:1.5em}
 .table-head,.finish-row{padding-inline:.54em}
 .time-tables h3 small{display:none}
 .results-page footer{font-size:.83em}
}
@media(max-height:630px) and (min-aspect-ratio:6/5){
 .results-page,.recap{gap:1.57vh}
 .recap{font-size:clamp(10px,2.64vh,14px)}
 .time-tables h3{margin-bottom:.31em}
 .rank strong{font-size:8.6vh}
 .official strong{font-size:7.65vh}
 .table-head,.finish-row{min-height:2.53em}
 .legend{display:none}
 .report-foot:has(.legend:only-child){margin:0}
 .work-on{padding:.36em .68em}
 .results-page footer .action-button{padding:.75em 1.08em}
}
@media(max-aspect-ratio:11/10),(max-width:724px) and (min-height:572px){
 .results-page,.recap{gap:1.61vh}
 /* Keep the tabs under the rider's thumb when the shorter split list opens. */
 .results-page:not(.partial) .recap{margin-block:0 auto}
 .recap{font-size:clamp(11px,3vw,19px)}
 .results-page .rider-data{width:100%;justify-content:space-between}
 .results-page .rider-data span{display:flex;gap:.41em;align-items:baseline}
 .results-page .rider-data b{font-size:1.18em}
 .headline{flex-wrap:wrap;column-gap:1.08em}
 .official strong{font-size:8.44vw}
 .official>b{font-size:.94em}
 .rank{padding:.81em .84em}
 .rank em{font-size:1.11em}
 .rank strong{font-size:8.86vw}
 .achievement{margin-left:auto;font-size:.86em}
 .achievement .coin{font-size:1.41em}
 .time-tables{display:flex;flex-direction:column}
 .time-tables h3,[data-table=field]:not(.partial) .report,[data-table=splits] .classification,[data-table=sectors] .classification{display:none}
 .report-tabs{gap:1.27em;display:flex}
 .report-tabs button{display:flex;align-items:center;gap:.35em}
 .report-tabs .glyph{width:1em}
 .report-foot .legend:not(:only-child){display:none}
 .work-on{font-size:.95em;justify-content:center;flex-grow:1;padding-block:.74em}
 .report-tabs button{color:#bdd2e4;font:800 italic 1.28em var(--race);padding-block:.7em;text-transform:uppercase}
 .report-tabs .current{color:var(--gold);box-shadow:inset 0 -.21em currentColor}
 .time-tables .finish-row{min-height:3.29em}
 .results-page footer{font-size:clamp(10px,2.56vw,16px);gap:.81em}
 .results-page footer .action-button{padding-inline:.8em}
 .results-page footer .action-button:not(.primary) .glyph{display:none}
}
@media(max-height:571px) and (min-aspect-ratio:11/10){
 .recap{font-size:clamp(10px,2.8vh,14px)}
 .time-tables{grid-template-columns:4fr 6fr}
 .time-tables h3{font-size:1.13em}
 .time-tables .table-head{min-height:1.98em}
 .table-head,.finish-row{gap:.34em}
 .classification :is(.table-head,.finish-row){grid-template-columns:1.72em 1fr 6em}
 .classification :is(.table-head,.finish-row)>:nth-child(3){display:none}
 .report :is(.table-head,.finish-row){grid-template-columns:minmax(4em,1fr) 5.1em 4.5em 4.5em}
 .results-page footer{font-size:clamp(10px,2.4vh,14px);gap:1em}
 .rank{padding:.69em .94em}
 .rider-data{gap:1.35em}
 .achievement .coin{font-size:1.5em}
 .rider-data b{font-size:1.4em}
}
@media(max-width:640px) and (max-height:571px) and (min-aspect-ratio:11/10){
 .results-page footer .action-button:not(.primary) .glyph{display:none}
 .rider-data span:nth-child(2){display:none}
}
@media(max-width:370px){
 .report-tabs .glyph{display:none}
 .work-on{font-size:.91em}
 .headline{gap:1em}
 .achievement small{display:none}
 .results-page footer .action-button{font-size:1em}
}
@media(max-width:309px){
 .results-page .recap{font-size:10px}
 .results-page footer{gap:.56em}
}
`
