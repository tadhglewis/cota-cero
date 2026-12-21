export const styles=`
:root{
  --ink:#0b1c35;--deep:#081729;--paper:#fff9ea;--gold:#ffda34;--red:#ff4c30;--mint:#34ebc5;
  --type:"Segoe UI","Microsoft JhengHei",sans-serif;
  --race:"Bahnschrift","Segoe UI",sans-serif;
  --heavy:Impact,"Arial Black","Segoe UI",sans-serif;
  --unit:min(1vw,1.76vh);
  --edge:clamp(18px,4.3vw,120px);
  --vpad:clamp(14px,4.4vh,64px);
  --safe-l:max(var(--edge),env(safe-area-inset-left));
  --safe-r:max(var(--edge),env(safe-area-inset-right));
  --safe-t:max(var(--vpad),env(safe-area-inset-top));
  --safe-b:max(var(--vpad),env(safe-area-inset-bottom));
  font:500 clamp(14px,1.12vw,21px)/1.28 var(--type);
  color:var(--paper);color-scheme:dark;
}
:lang(zh-Hant){--type:"Microsoft JhengHei",sans-serif;--race:var(--type);--heavy:var(--type)}
*{box-sizing:border-box}
html,body{overscroll-behavior:none;touch-action:none;margin:0;height:100%;background:#0b1c35;overflow:hidden}
body{user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
canvas#world{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
#interface{position:fixed;inset:0;z-index:2;pointer-events:none;isolation:isolate;font-variant-numeric:tabular-nums}
#interface :is(button,input,a,select,[data-scroll],[data-orbit]){pointer-events:auto}
[hidden]{display:none!important}
button,a,input{font:inherit;color:inherit}
button{padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation;display:inline-flex;justify-content:center;align-items:center;gap:.52em;white-space:nowrap;line-height:1.1}
button:disabled{opacity:.48;cursor:auto}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--mint);outline-offset:3px}
button:active:not(:disabled){scale:.977}
svg{display:block;overflow:visible;flex:none}
[class~=glyph]{width:1.22em;height:1.22em}
h1,h2,h3,h4,p,ul{margin:0}
i{font-style:normal}
[data-scroll]{overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#7e8a9966 transparent}
.page{position:absolute;inset:0;padding:var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l);display:flex;flex-direction:column;pointer-events:auto}
.top,footer,.identity,.tools,.brand,.nav-hints,.nav-hints span{display:flex;align-items:center}
.top,footer{justify-content:space-between;position:relative;z-index:2;flex:none;gap:1em}
footer{margin-top:auto}
.identity{gap:1em}
.identity>b{font:700 1.18em var(--race);border-left:1px solid #ffffff66;padding-left:1.05em}
.course-caption{color:var(--gold);white-space:nowrap}
.course-caption:before{content:"/";margin:0 .78em;color:var(--red)}
.crest{width:2.1em;aspect-ratio:1.1;color:var(--gold)}
.brand{gap:.39em;white-space:nowrap;font:900 italic clamp(17px,1.7vw,34px)/1 var(--heavy);text-transform:uppercase;letter-spacing:.018em}
.brand .crest{width:1.61em}
.tools{gap:clamp(4px,.51vw,11px)}
.daylight{display:flex;align-items:stretch;height:2.72em;background:#07182cbf;border:1px solid #e6f4ff40;border-radius:5px;overflow:hidden;font:700 clamp(14px,1.05vw,20px) var(--type);margin-right:.38em}
.tools .daylight button{width:5.88em;gap:.5em;color:#d7e0eb;letter-spacing:.01em}
.tools .daylight .glyph{width:1.29em;height:1.29em;stroke-width:2.4}
.tools .daylight button:hover:not(:disabled){color:white;background:#ffffff26}
.tools .daylight button.active{color:var(--paper);background:#f4faff20}
.tools .daylight button:disabled{opacity:1;color:var(--ink);background:var(--gold)}
.tools .daylight .dusk:disabled{background:#ff9b62}
.daylight:has(.active){outline:2px solid var(--paper);outline-offset:2px}
.daylight button:focus-visible{outline-offset:-3px}
.options [data-choice=light] label .glyph{color:var(--gold)}
[data-light=dusk] .options [data-choice=light] label .glyph{color:#ff9b62}
.tool,.tools .language,.title-side button{font:700 clamp(14px,1.05vw,20px) var(--type);min-width:2.85em;height:2.72em;background:rgba(7,24,44,.71);border:1px solid #e6f4ff40;border-radius:5px;letter-spacing:.02em}
.tools .language,.title-side button{padding-inline:1em}
.tools .language .glyph{width:1.14em}
.tool:hover,.tool.active,.tools button:is(:hover,.active),.title-side button:is(:hover,.active){color:var(--ink);background:var(--paper)}
.nav-hints{gap:1.6em;color:#fffbf2e8;font:600 clamp(13px,1vw,20px) var(--type)}
.nav-hints span{gap:.61em;text-shadow:0 1.5px 3px #001022}
kbd{font:700 .94em var(--type);letter-spacing:.04em;display:inline-grid;place-items:center;line-height:1.16;white-space:pre;min-width:1.9em;height:1.78em;border:1px solid #fffa;border-bottom-width:2.4px;border-radius:.32em;padding-inline:.45em;color:white;background:#07152969}
.title-page{background:linear-gradient(90deg,#07162cef 0%,#081931c7 18%,#0a1b3375 31%,#071b3309 54%,transparent 80%),linear-gradient(0deg,#06122796,transparent 22%,transparent 90%,#07182c26)}
.title-page .top{color:white}
.discipline{display:flex;align-items:center;gap:.72em;font:italic 900 clamp(16px,1.49vw,32px)/1 var(--race);text-transform:uppercase;letter-spacing:.038em}
.discipline strong{font-weight:900;text-shadow:0 .13em .32em #0011277d}
.title-block{position:absolute;left:calc(var(--safe-l) + 2.05*var(--unit));top:49.9%;translate:0 -50%;width:calc(32.5 * var(--unit));display:flex;align-items:flex-start;flex-direction:column}
.title-block h1{width:100%;filter:drop-shadow(0 .7vmin 1vmin #021b3155);margin-left:-.65vw}
.wordmark{width:100%}
.location{display:flex;font:700 calc(1.34 * var(--unit))/1 var(--race);text-transform:uppercase;letter-spacing:.158em;align-items:center;gap:.57em;padding:.38em 0 .16em;white-space:nowrap;text-shadow:0 2px 5px #071626}
.location i{background:var(--red);width:.15em;height:1em;transform:skewX(-17deg);margin:0 .08em}
.flag{width:1.65em;border-radius:1.5px;overflow:hidden;box-shadow:0 1px 4px #02122655}
.menu{margin-top:calc(var(--unit) * 3.28);display:grid;gap:calc(var(--unit) * .38);width:calc(24.7 * var(--unit));margin-left:-.29vw}
.menu-item{position:relative;isolation:isolate;padding:0 1.08em 0 1.04em;justify-content:flex-start;gap:.68em;height:2.42em;transition:translate .15s;font:900 italic calc(1.82 * var(--unit))/1 var(--race);text-transform:uppercase;text-shadow:0 .1em .17em #0011229c;letter-spacing:.008em}
.menu-item:before{content:"";position:absolute;inset:0;z-index:-1;transform:skewX(-13deg);border-radius:.085em}
.menu-item .glyph{width:1.1em;height:1.1em}
.menu-item .glyph:last-child{margin-left:auto;width:.9em;visibility:hidden;stroke-width:3}
.menu-item.active{color:var(--ink);translate:.28em 0;text-shadow:none}
.menu-item.active:before{background:var(--gold);box-shadow:-.28em .23em 0 var(--red),-.42em .4em .62em #06132850}
.menu-item.active .glyph:last-child{visibility:visible}
.title-side{display:flex;gap:.62em;margin-left:auto}
.title-side .kit-tool{font-family:var(--race);font-weight:800}
.kit-tool .jersey{width:2.15em}
.kit-tool span{display:flex;align-items:center;gap:.7em}
@media(max-aspect-ratio:13/10){
  .title-block{width:39vw}
  .title-page .location{font-size:1.72vw}
  .title-page .menu-item{font-size:max(2.18vw,16px)}
  .title-page .menu{width:34vw;gap:1.3vw}
}
@media(max-aspect-ratio:9/10){
  .title-page{background:linear-gradient(0deg,#06172bec,transparent 58%),linear-gradient(130deg,#06172b99,transparent 55%)}
  .title-block{inset:calc(4.5em + var(--safe-t)) var(--safe-r) calc(var(--safe-b) + 4em) var(--safe-l);translate:none;width:auto;justify-content:flex-start}
  .title-block h1{width:min(58vw,36vh)}
  .title-page .location{font-size:clamp(12px,2.5vw,21px)}
  .discipline{font-size:clamp(11px,3vw,21px);gap:.5em}
  .discipline .crest{width:2em}
  .title-page .menu{margin-top:auto;gap:.52em;width:min(82vw,43vh)}
  .title-page .menu-item{font-size:clamp(17px,2.7vh,32px)}
  .title-side{margin-left:0}
  .title-page .tools .language{padding-inline:.7em}
  .title-page .tools .language .glyph{display:none}
  .title-page footer .nav-hints{display:none}
}
@media(max-height:530px) and (min-aspect-ratio:1/1){
  :root{--edge:3.75vw;--vpad:3.85vh}
  .discipline{font-size:min(3.98vh,1.98vw)}
  .title-page .title-block{left:var(--safe-l);width:51vh;top:51%}
  .title-block .location{font-size:2.45vh}
  .title-page .menu{margin-top:4vh;gap:.88vh;width:min(35vw,53vh)}
  .title-page .menu-item{font-size:min(2.21vw,3.86vh);height:2.5em}
  .title-side button,.tool,.tools .language,.nav-hints,.daylight{font-size:12px}
}
@media(max-width:749px){
  .course-caption{display:none}
}
@media(max-width:690px){
  .tools .daylight button{width:4.87em;gap:.34em}
  .daylight{margin-right:0}
  .identity,.top{gap:.67em}
  .identity>b{padding-left:.69em;font-size:1.04em;white-space:nowrap}
  .tools .language{padding-inline:.7em}
  .tools .language .glyph{display:none}
}
@media(max-width:620px){
  .select-page .identity .brand b{display:none}
}
@media(max-width:466px){
  .tools .daylight button{width:3.42em}
  .tools .daylight .glyph{display:none}
}
@media(max-width:425px){
  .select-page .identity>b{padding-left:0;border:none}
  .select-page .identity,.select-page .top{gap:.52em}
}
@media(max-width:381px){
  .select-page .identity .brand{display:none}
}
@media(max-width:333px){
  .tools .daylight button{width:3.12em}
}
@media(max-width:490px){
  .identity .brand b{display:none}
}
@media(max-width:359px){
  .identity .brand{display:none}
  .identity>b{padding-left:0;border:none}
  .tools .language,.tool,.daylight{min-width:2.61em;font-size:12px}
}
@media(max-width:309px){
 .select-page,.results-page{--safe-l:max(9px,env(safe-area-inset-left));--safe-r:max(9px,env(safe-area-inset-right))}
 .select-page .identity>b{font-size:.94em}
 .select-page .identity,.select-page .top{gap:.36em}
 .select-page .tools .language{padding-inline:.45em}
}
@media(prefers-reduced-motion:reduce){
  *,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}
`
