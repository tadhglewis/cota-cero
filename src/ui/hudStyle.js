export const hudStyles=`
.in-ride{
  --rh:clamp(11px,1.17vw,24px);
  --nx:max(2.8vw,env(safe-area-inset-left));
  --ny:max(3.95vh,env(safe-area-inset-top));
  --ex:max(2.8vw,env(safe-area-inset-right));
  --ey:max(4.25vh,env(safe-area-inset-bottom));
  position:absolute;inset:0;font:700 var(--rh)/1 var(--race);font-variant-numeric:tabular-nums;
  --plate:rgba(6,20,40,.87);
  text-shadow:0 .07em .15em #0312238a
}
.timing{position:absolute;top:var(--ny);left:var(--nx);width:14.6em;z-index:1}
.watch{background:var(--plate);display:flex;align-items:center;height:3.73em;gap:.76em;transform:skewX(-11deg);margin-left:.45em;border-radius:.18em .18em 0 0}
.watch>span{align-self:stretch;background:var(--gold);padding:0 .59em;display:grid;align-items:center;border-radius:.18em 0 0}
.watch .crest{width:2.38em;color:var(--ink);transform:skewX(10deg)}
.watch b{white-space:nowrap;font:900 2.63em/1 var(--race);letter-spacing:-.043em}
.watch i{color:var(--gold);font-size:.71em;margin-left:.04em;letter-spacing:-.017em}
.route-strip{background:#a1a9b7e6;position:relative;height:.34em;margin-inline:.04em -.04em;transform:skewX(-11deg);box-shadow:0 2px 3px #02132547}
.route-strip i{position:absolute;inset-block:0;width:2px;background:var(--plate)}
.route-strip #progress{left:0;width:100%;background:var(--red);transform-origin:0 0}
.sector,#sector-diff,.where,.where>div,#checkpoint>div{display:flex;align-items:center}
.sector{font-size:1em;gap:.65em;padding:.55em .86em .56em .54em;white-space:nowrap;width:fit-content;max-width:22em;border-radius:0 0 .3em 0;background:var(--plate)}
.sector b{color:var(--gold)}
.sector span{font:600 .96em/1 var(--type)}
#sector-diff{gap:.64em;padding:.53em .65em;width:fit-content;font:650 .88em/1 var(--type);background:#08172bba;border-radius:0 0 .3em .3em}
#sector-diff .red-flag{border-top:.32em solid var(--red);border-left:.32em solid var(--red);width:.88em;height:.88em;margin:.27em .12em 0;transform:rotate(45deg)}
#sector-diff kbd{margin-right:.41em}
#sector-diff .glyph{width:1em;height:1em;color:var(--mint)}
.delta{font-weight:800;font-variant-numeric:tabular-nums}
.delta.ahead,.gain{color:var(--mint)}
.delta.behind,.loss{color:#ff8064}
.ride-buttons{display:flex;gap:.46em;position:absolute;right:var(--ex);top:var(--ny)}
.ride-buttons button{font-size:1em;background:var(--plate);min-width:2.78em;height:2.65em}
#speedo{position:absolute;left:var(--nx);bottom:var(--ey);display:grid;grid-template-columns:auto auto;column-gap:.67em;align-items:center;padding:.46em 1.12em .6em .99em;background:var(--plate);transform:skew(-11deg);border-radius:.24em}
#speedo strong{grid-row:span 2;text-align:right;min-width:1.24em;font:900 3.27em/.95 var(--race);letter-spacing:-.055em}
#speedo span{color:var(--gold);font-size:1.15em;margin-top:.15em}
#speedo i{font:700 .87em/1.28 var(--type);transform:skew(11deg)}
#speedo div{height:.34em;position:absolute;bottom:0;width:100%;overflow:hidden;border-radius:0 0 .2em .2em}
#speedo div b{display:block;background:var(--mint);height:100%;transform-origin:left}
.where{align-items:flex-end;flex-direction:column;position:absolute;right:var(--ex);bottom:var(--ey);margin-right:.32em}
.where div,.where small{background:var(--plate);transform:skew(-11deg);padding:.6em .97em;gap:.52em}
.where div{font-size:1.28em}
.where .glyph{color:var(--gold)}
.where small{font-size:.85em;text-shadow:none;background:var(--gold);color:var(--ink);margin-right:-.29em;text-transform:uppercase;white-space:pre}
#note{position:absolute;right:var(--ex);top:calc(var(--ny) + 4.65em)}
.direction{display:grid;place-items:center;background:var(--gold);color:var(--ink);border-radius:.4em;padding:.74em .62em .54em;width:6.22em;gap:.55em;text-shadow:none;box-shadow:0 .28em .8em #061b3275;font-style:italic}
.direction svg{width:2.89em}
.direction.launch-note{padding-inline:.21em;white-space:nowrap}
.direction.launch-note .glyph{width:2.74em;height:2.4em}
.direction.launch-note.good{background:var(--mint)}
.direction.launch-note em{color:white}
.direction.urgent{background:#ef3b1c;color:white}
.direction em{text-transform:uppercase;position:absolute;top:90%;left:0;right:0;text-align:center;background:var(--ink);padding:.47em .25em;border-radius:0 0 .4em .4em}
.turn-pair{display:grid;background:var(--plate);overflow:hidden;border-radius:.4em;box-shadow:0 .28em .8em #061b3275}
.turn-pair .direction{border-radius:0;box-shadow:none}
.turn-pair .direction.urgent{padding-bottom:0}
.turn-pair .direction em{position:static;width:calc(100% + 1.24em);margin-inline:-.62em;border-radius:0}
.turn-after{display:flex;align-items:center;justify-content:center;gap:.42em;padding:.44em .22em;border-top:1px solid #d2e9ff55}
.turn-after small{font-size:.92em;text-transform:uppercase;color:#d6e2f2;font-weight:800}
.turn-after svg{width:2.08em;color:var(--gold)}
#checkpoint{position:absolute;top:calc(var(--ny) + 7.5em);left:var(--nx);background:var(--plate);min-width:14.7em;border-radius:.29em;overflow:hidden;box-shadow:0 .18em .47em #0310223b;animation:pop .23s ease-out both}
#checkpoint div{justify-content:space-between;gap:.93em;padding:.59em .76em;font-weight:600}
#checkpoint .gate{background:var(--paper);color:var(--ink);font-weight:800;text-shadow:none;text-transform:uppercase;padding:.62em .76em .54em}
#checkpoint .gate strong{font-style:italic}
#checkpoint .delta{font-size:1.14em}
.repeat-leg{display:flex;width:100%;padding:.59em .76em;min-height:2.75em;background:#203c58;font-weight:600;gap:.46em;border-top:1px solid #d5ebff3b}
.repeat-leg span{margin-right:auto}
.repeat-leg .glyph,.repeat-leg kbd{color:var(--gold);font-weight:900}
.repeat-leg:is(:hover,:focus-visible){background:#294968}
.thumbs .repeat-leg{min-height:3.1em}
#toast,.launch{position:absolute;left:50%;bottom:23%;translate:-50% 0;display:flex;align-items:center;gap:.51em;background:var(--plate);padding:.74em 1.07em;font:700 1.1em var(--type);border-radius:.32em;white-space:nowrap}
#toast strong{color:#ff8468;text-transform:uppercase;margin-right:.22em}
.flashes{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 34%,#ff731eec);opacity:0;z-index:-1}
.fallen .flashes{background:radial-gradient(ellipse at center,#230f12b5 34%,#580000ea)}
.lesson,.signal,.launch{position:absolute;left:50%;translate:-50% 0;display:flex;align-items:center;white-space:nowrap}
.lesson{top:23%;flex-direction:column;background:var(--plate);min-width:22em;border-radius:.35em;padding:1.44em 2em 1.52em;border-top:.31em solid var(--gold);box-shadow:0 1em 2.5em #061a3399}
.lesson small{color:var(--gold);font-size:.92em;text-transform:uppercase;letter-spacing:.11em}
.lesson small i{color:var(--paper);margin-left:.4em}
.lesson h2{font-size:2.11em;margin:.55em 0 .75em;font-style:italic}
.lesson kbd{font-size:1.22em;color:var(--ink);background:var(--paper);text-shadow:none;border-bottom-color:#a9b2c4}
.lesson .skip{position:absolute;top:100%;margin-top:.53em;font:700 1em var(--type);background:var(--plate);border-radius:.33em;padding:.58em 1.17em}
.signal{top:23%;flex-direction:column;gap:.47em}
.signal b{font:900 italic 7.45em/1 var(--heavy);color:var(--paper);text-shadow:-.039em .037em 0 var(--red),-.072em .075em 0 var(--ink),0 .1em .23em var(--ink)}
.signal small{font:700 italic 1.38em/1.15 var(--race);text-shadow:0 .13em .39em var(--ink),0 1px .24em var(--ink);text-transform:uppercase;letter-spacing:.063em}
.signal.green b{color:var(--gold);text-transform:uppercase}
.launch kbd{margin-right:.6em}
@keyframes pop{from{transform:translateY(-.36em);opacity:.9}to{transform:none;opacity:1}}


.thumbs .where{top:calc(var(--ny) + 3.27em);bottom:auto;font-size:.78em}
.thumbs #note{top:calc(var(--ny) + 7.74em)}
.thumbs .where div{padding:.39em .62em}
.thumbs #speedo{bottom:auto;left:50%;top:var(--ny);translate:-50% 0;font-size:.83em}
.thumbs .launch{bottom:36%}
.steering,.pedals{--finger:clamp(42px,12.45vmin,83px);position:absolute;bottom:max(var(--ey),6vmin);height:calc(2.78 * var(--finger));width:calc(3.63 * var(--finger))}
.steering{left:var(--nx)}
.pedals{right:var(--ex)}
.thumbs [data-hold]{position:absolute;background:#06182dc2;border:2px solid #fff9eaac;height:var(--finger);border-radius:var(--finger);font:800 clamp(11px,2.75vmin,19px)/1.1 var(--type);color:var(--paper);touch-action:none;width:calc(1.16 * var(--finger));letter-spacing:.015em}
.steering [data-hold=steer]{bottom:0;justify-content:space-between;padding:0 6%;width:100%;height:calc(1.17 * var(--finger))}
.steering [data-hold=steer] span{position:absolute;left:calc(50% + var(--steer,0) * 34%);translate:-50% 0;height:82%;aspect-ratio:1;border-radius:50%;background:#fffb;border:2px solid var(--paper)}
.steering [data-hold=steer].held span{background:var(--gold);color:var(--ink)}
.thumbs .finger.pedal{right:0;bottom:0;width:calc(1.62 * var(--finger));height:calc(1.62 * var(--finger));flex-direction:column;gap:.17em;color:var(--ink);background:#ffda34eb}
.finger.pedal svg{rotate:-90deg;width:1.78em;height:1.78em;stroke-width:3}
.finger.rear{bottom:calc(1.36 * var(--finger));right:calc(1.63 * var(--finger))}
.finger.leanBack{bottom:calc(1.33 * var(--finger));left:0}
.finger.leanForward{bottom:calc(1.33 * var(--finger));left:calc(1.27 * var(--finger))}
.finger.pump{bottom:calc(1.79 * var(--finger));right:0}
.thumbs .finger.front{bottom:0;right:calc(1.81 * var(--finger));background:#cd301bd9;height:calc(1.23 * var(--finger));width:calc(1.23 * var(--finger))}
.grabs{position:absolute;right:calc(3.12 * var(--finger));bottom:0;display:flex;flex-direction:column;gap:.4em}
.grabs .finger{position:relative;height:calc(.85 * var(--finger));width:calc(1.07 * var(--finger))}
.thumbs .finger.held{background:var(--paper);color:var(--ink);box-shadow:0 0 1.1em #fff8}
@media(max-aspect-ratio:6/5){
  .in-ride{--rh:clamp(10px,2.35vw,16px)}
  .thumbs #speedo{top:auto;bottom:var(--ey);font-size:.92em}
  .thumbs .ride-buttons button{min-width:3.25em;height:3.2em}
  .thumbs .where{top:calc(var(--ny) + 4.25em)}
}
@media(max-aspect-ratio:9/10){
  .thumbs .steering,.thumbs .pedals{bottom:max(8vmin, calc(var(--ey) + 6em));--finger:clamp(36px,11.25vmin,81px)}
  .in-ride:not(.thumbs) .where{font-size:.83em}
  .lesson{font-size:1.14em}
  .signal{top:28%}
  .where div{max-width:46vw}
}
@media(max-height:530px) and (min-aspect-ratio:1/1){
  .in-ride{--rh:clamp(10px,2.95vh,13px)}
  .thumbs .ride-buttons button{min-width:3.55em;height:3.48em}
  .thumbs .where{top:calc(var(--ny) + 4.7em)}
  .thumbs #checkpoint div{padding-block:.32em}
  .thumbs #note{top:33%;font-size:max(10px,.92em)}
  .thumbs .direction{display:flex;width:auto;padding:.52em}
  .thumbs .direction svg{width:2.41em}
  .thumbs .turn-pair{display:flex}
  .thumbs .turn-pair .direction{position:relative;width:8.4em;padding:.52em;justify-content:center;white-space:nowrap}
  .thumbs .turn-pair .direction.urgent{padding-bottom:2.36em}
  .thumbs .turn-pair .direction em{position:absolute;inset:auto 0 0;margin:0;width:100%}
  .thumbs .turn-after{flex-direction:column;min-width:3.72em;gap:.2em;padding:.36em .52em;border-top:0}
  .thumbs .lesson{top:17%}
  .lesson .skip{padding:1em 1.44em}
  .signal{top:24%}
  .signal b{font-size:6em}
  .launch{bottom:17%}
  .thumbs .launch{bottom:28%}
}
`
