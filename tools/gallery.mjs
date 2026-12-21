// node tools/gallery.mjs [--root out]
// Open out/index.html directly. All images stay alongside it. Rebuild this
// index after adding captures, including partial or additional camera runs.
import fs from 'node:fs'
import path from 'node:path'
import {inflateSync} from 'node:zlib'
import {views,fileName} from './views.mjs'
import {COURSES} from '../src/route.js'
import {brand,icon} from '../src/ui/art.js'

const args=process.argv.slice(2)
if(args.includes('--help')){
  console.log('node tools/gallery.mjs [--root out]\nIndexes shots/, timeline/, film/, film/chase/ and film/director/ into index.html. Open it offline with the image folders alongside.')
  process.exit()
}
const root=args.includes('--root')?args[args.indexOf('--root')+1]:'out'
if(!root||['.','dist'].some(dir=>path.relative(dir,root)===''))throw Error('Choose an output folder for the gallery.')
const files=dir=>{
  const folder=path.join(root,dir)
  return fs.existsSync(folder)?fs.readdirSync(folder).filter(f=>/\.png$/i.test(f)).sort():[]
}
const link=name=>name.split('/').map(encodeURIComponent).join('/')
const title=name=>name.slice(0,-4).replace(/[-_]+/g,' ').replace(/(^| )[a-z]/g,c=>c.toUpperCase()).replace(' The ',' the ')

// photos.mjs fills unused cells with a flat background. Read just the last
// PNG in each sequence so older captures, fast runs and partial sheets keep
// their own frame counts, even after the bike physics change. Reading here
// also avoids restrictions on canvas pixel access under file://.
function lastPage(file){
  const png=fs.readFileSync(path.join(root,file))
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  const channels=({2:3,6:4})[png[25]]
  if(!channels||png[24]!==8||png[28]||w%4||h%4)return 16
  const blocks=[]
  for(let i=8;i<png.length;){
    const length=png.readUInt32BE(i)
    if(png.toString('ascii',i+4,i+8)==='IDAT')blocks.push(png.subarray(i+8,i+8+length))
    i+=length+12
  }
  const bytes=inflateSync(Buffer.concat(blocks)),stride=w*channels+1
  let count=0
  for(let y=0;y<h;y++){
    const row=y*stride,filter=bytes[row]
    if(filter)for(let i=row+1;i<row+stride;i++){
      const left=i>row+channels?bytes[i-channels]:0
      const up=y?bytes[i-stride]:0
      const corner=y&&i>row+channels?bytes[i-stride-channels]:0
      if(filter===1)bytes[i]+=left
      if(filter===2)bytes[i]+=up
      if(filter===3)bytes[i]+=(left+up)>>1
      if(filter===4){
        const a=Math.abs(up-corner),b=Math.abs(left-corner),c=Math.abs(left+up-corner*2)
        bytes[i]+=a<=b&&a<=c?left:b<=c?up:corner
      }
    }
    // A horizontal sample across each cell detects real image content.
    if(y%(h/4)===Math.floor(h/8)){
      for(let j=0;j<4;j++){
        const start=row+1+j*w/4*channels
        for(let i=start+channels;i<start+w/4*channels;i+=channels){
          if(bytes[i]!==bytes[start]||bytes[i+1]!==bytes[start+1]||bytes[i+2]!==bytes[start+2]){
            count=Math.floor(4*y/h)*4+j+1
            break
          }
        }
      }
    }
  }
  return count
}
const timeline=files('timeline').map(file=>{
  const stamp=file.match(/^(\d\d)(\d\d)_/)
  return {file:link('timeline/'+file),caption:title(file.replace(/^\d{4}_/,'')),time:stamp?stamp[1]+':'+stamp[2]:''}
})
// Present the contact sheet and its full-size views in downhill order.
const shots=[]
const folders=['shots']
if(fs.existsSync(path.join(root,'shots'))){
  for(const d of fs.readdirSync(path.join(root,'shots'),{withFileTypes:true}))if(d.isDirectory())folders.push('shots/'+d.name)
}
for(const dir of folders.sort()){
  const list=files(dir)
  const id=COURSES.find(c=>list.includes(fileName(c.name)))?.id
  const order=id==null?[]:['contact.png',...views(id).map(([label])=>fileName(label))]
  const rank=f=>order.includes(f)?order.indexOf(f):order.length
  list.sort((a,b)=>rank(a)-rank(b))
  const sheet=shots.length
  const tiles=order.length&&order.every((name,i)=>list[i]===name)
  const location=COURSES[id]?.name||'Valparaíso'
  for(const file of list){
    const item={file:link(dir+'/'+file),caption:file==='contact.png'?'Contact sheet':title(file),location}
    if(tiles&&rank(file)<order.length)item.sheet=sheet
    shots.push(item)
  }
}
const groups=[]
const highlights=shots.length?shots:timeline.slice(-16)
if(highlights.length)groups.push({key:'highlights',name:'Highlights',items:highlights})
const lines=new Map()
for(const [camera,dir] of [['Helmet','film'],['Chase','film/chase'],['Director','film/director']]){
  const pages=new Map()
  for(const file of files(dir)){
    const match=file.match(/^line(\d+)-(\d+)\.png$/)
    if(!match)continue
    const id=+match[1]
    if(!pages.has(id))pages.set(id,[])
    pages.get(id).push({index:+match[2],file:dir+'/'+file})
  }
  for(const [id,items] of pages){
    items.sort((a,b)=>a.index-b.index)
    const frames=16*(items.length-1)+lastPage(items.at(-1).file)
    if(!frames)continue
    if(!lines.has(id))lines.set(id,{key:'line'+id,name:COURSES[id]?.name||'Course '+(id+1),views:[]})
    lines.get(id).views.push({camera,items,frames})
  }
}
for(const id of [...lines.keys()].sort((a,b)=>a-b))groups.push(lines.get(id))
if(timeline.length)groups.push({key:'timeline',name:'Timeline',items:timeline})
if(!groups.length)throw Error('No captures found. Run node tools/photos.mjs contact first.')

// Plain inline script. Image URLs are relative to the gallery document.
function viewer(groups){
  const get=id=>document.getElementById(id)
  const picture=get('picture'),photo=get('photo'),play=get('play'),range=get('seek')
  const preview=get('preview'),mosaic=get('mosaic'),compact=matchMedia('(max-aspect-ratio: 10/17)')
  const preload=new Image(),tabs=new Map()
  let group,view,frame=0,whole=false,playing=false,raf,rate=1
  const max=()=>view?view.frames-1:group.items.length-1
  const index=()=>view?Math.floor(frame/16):frame
  const cells=()=>view?16:9
  const stamp=i=>8*view.items[Math.floor(i/16)].index+i%16/2
  const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')
  const within=n=>Math.min(max(),Math.max(0,n))
  const seekTime=t=>{
    // Preserve capture time across cameras, even with gaps in the pages.
    let best=0
    for(let i=1;i<=max();i++)if(Math.abs(stamp(i)-t)<Math.abs(stamp(best)-t))best=i
    return best
  }
  function remember(){
    const key=view?group.key+'-'+view.camera.toLowerCase()+'/'+stamp(frame):group.key+'/'+(frame+1)
    try{history.replaceState(null,'','#'+key)}catch{}
  }
  // Keep one page of development shots in the DOM, even on long timelines.
  function thumbnails(page){
    const first=page*cells()
    const id=group.key+page
    if(mosaic.dataset.id!==id){
      mosaic.dataset.id=id
      mosaic.replaceChildren()
      group.items.slice(first,first+cells()).forEach((item,i)=>{
        const tile=document.createElement('button')
        const image=new Image(),label=document.createElement('span')
        image.src=item.file
        image.alt=item.caption
        label.textContent=item.time||String(first+i+1)
        tile.title=item.caption
        tile.append(image,label)
        tile.onclick=()=>{whole=false;move(first+i)}
        mosaic.append(tile)
      })
    }
    for(let i=0;i<mosaic.children.length;i++)mosaic.children[i].classList.toggle('selected',i===frame-first)
  }
  function show(){
    const page=index(),items=view?view.items:group.items,item=items[page]
    const sheet=Math.floor(frame/cells()),lastSheet=Math.floor(max()/cells())
    if(photo.getAttribute('src')!==item.file){
      photo.src=get('file').href=item.file
      if(items[page+1])preload.src=items[page+1].file
    }
    const contact=item.sheet===frame,tile=view?frame%16:item.sheet!=null?frame-item.sheet-1:-1
    const album=!view&&(whole||item.sheet==null&&items.length>1)
    const translate='translate('+(tile%4)*100+'%,'+Math.floor(tile/4)*100+'%)'
    picture.className=view?whole?'sheet':'crop':contact?'contact':''
    picture.hidden=album&&whole
    const x=frame%4,y=Math.floor(frame%16/4)
    photo.style.transform=view&&!whole?'translate('+(-25*x)+'%,'+(-25*y)+'%)':''
    if(whole)get('cell').style.transform=translate
    const previewing=compact.matches&&!whole&&tile>=0
    const browsing=album&&(whole||compact.matches&&photo.naturalHeight<=photo.naturalWidth)
    get('stage').classList.toggle('split',previewing||browsing&&!whole)
    preview.hidden=!previewing
    mosaic.hidden=!browsing
    if(browsing)thumbnails(sheet)
    if(previewing){
      const file=view?item.file:items[item.sheet].file
      if(get('overview').getAttribute('src')!==file)get('overview').src=file
      get('cursor').style.transform=translate
    }
    get('grid').disabled=get('grid').hidden=!view&&!album&&item.sheet==null
    get('camera').hidden=!view
    get('grid').setAttribute('aria-pressed',String(whole||contact))
    get('grid').title=(whole||contact?'Single frame':'Full sheet')+' · G'
    get('caption').textContent=view?group.name:item.caption
    get('clock').textContent=view?clock(stamp(frame)):item.time||String(frame+1).padStart(2,'0')
    get('total').textContent=view?clock(stamp(max())):items.at(-1).time||String(items.length)
    get('info').textContent=whole?'Sheet '+(sheet+1)+' / '+(lastSheet+1):
      view?'Frame '+(frame+1)+' / '+(max()+1):contact?'Choose a view':item.time?(frame+1)+' / '+items.length:item.location
    if(view){
      get('angle').textContent=view.camera
      get('camera').disabled=group.views.length===1
    }
    photo.alt=(view?group.name+' · '+view.camera+' · '+clock(stamp(frame)):item.caption)
    range.max=whole?lastSheet:max()
    range.value=whole?sheet:frame
    range.setAttribute('aria-valuetext',photo.alt)
    range.style.setProperty('--progress',100*range.value/Math.max(1,range.max)+'%')
    play.disabled=max()===0
    range.disabled=get('next').disabled=get('prev').disabled=+range.max===0
  }
  function pause(){
    cancelAnimationFrame(raf)
    playing=false
    play.setAttribute('aria-label','Play')
    if(group)remember()
  }
  function start(){
    const origin=performance.now()
    const interval=(view?500:group.key==='timeline'?1500:2600)/rate
    if(frame>=max()){frame=0;show()}
    const first=frame
    play.setAttribute('aria-label','Pause')
    playing=true
    // Absolute elapsed time prevents repeated decode delays drifting the clock.
    function tick(now){
      const target=first+Math.floor(Math.max(0,now-origin)/interval)
      if(target>max())return pause()
      if(target!==frame){frame=target;show()}
      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
  }
  function move(n){
    pause()
    frame=within(n)
    show()
    remember()
  }
  function step(d){
    const i=whole?(Math.floor(frame/cells())+d)*cells():frame+d
    move(i<0?max():i>max()?0:i)
  }
  function select(hash){
    const [slug,value]=hash.split('/'),[key,angle]=slug.split('-')
    pause()
    group=groups.find(g=>g.key===key)||groups[0]
    view=group.views?.find(v=>v.camera.toLowerCase()===angle)||group.views?.[0]
    whole=false
    frame=view?seekTime(+value||0):within(Math.round(+value||1)-1)
    for(const [g,tab] of tabs){
      if(g===group){
        tab.setAttribute('aria-current','page')
        tab.scrollIntoView({block:'nearest',inline:'nearest'})
      }else tab.removeAttribute('aria-current')
    }
    show()
    remember()
  }
  for(const g of groups){
    const tab=document.createElement('a')
    tab.textContent=g.name
    tab.href='#'+g.key
    get('tabs').append(tab)
    tabs.set(g,tab)
  }
  get('camera').onclick=()=>{
    if(!view)return
    const resume=playing,t=stamp(frame)
    pause()
    view=group.views[(group.views.indexOf(view)+1)%group.views.length]
    frame=seekTime(t)
    show()
    remember()
    if(resume&&frame<max())start()
  }
  get('rate').onclick=()=>{
    const resume=playing
    pause()
    rate=rate===4?.5:rate*2
    get('rate').textContent=rate+'×'
    if(resume)start()
  }
  get('grid').onclick=()=>{
    if(!view&&!whole&&group.items[frame].sheet!=null){
      const sheet=group.items[frame].sheet
      move(frame===sheet?frame+1:sheet)
      return
    }
    pause()
    whole=!whole
    show()
  }
  play.onclick=()=>{
    if(playing)return pause()
    if(whole){whole=false;show()}
    start()
  }
  get('prev').onclick=()=>step(-1)
  get('next').onclick=()=>step(1)
  range.oninput=()=>move(+range.value*(whole?cells():1))
  picture.onclick=preview.onclick=e=>{
    if(e.currentTarget===picture&&!whole&&group.items?.[frame].sheet!==frame)return play.click()
    const rect=e.currentTarget.getBoundingClientRect()
    const col=Math.floor(4*(e.clientX-rect.x)/rect.width)
    const row=Math.floor(4*(e.clientY-rect.y)/rect.height)
    whole=false
    const start=view?index()*16:group.items[frame].sheet+1
    move(start+row*4+col)
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    switch(e.code){
      case 'Space':play.click();break
      case 'ArrowLeft':step(-1);break
      case 'ArrowRight':step(1);break
      case 'Home':move(0);break
      case 'End':move(max());break
      case 'KeyC':get('camera').click();break
      case 'KeyG':get('grid').click();break
      case 'KeyV':get('rate').click();break
      default:return
    }
    e.preventDefault()
  })
  photo.onload=()=>{if(compact.matches&&!view)show()}
  compact.addEventListener('change',show)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  addEventListener('hashchange',()=>select(location.hash.slice(1)))
  select(location.hash.slice(1))
}
const game=link(path.relative(root,'dist/index.html').replaceAll('\\','/'))
const data=JSON.stringify(groups).replaceAll('<','\\u003c')
const page=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Cota Cero · Film room</title>
<style>
:root{color-scheme:dark;--ink:#0b1c35;--paper:#fff9ea;--gold:#ffda34;--red:#ff4c30;--mint:#34ebc5;--muted:#b6c8db;
 --edge:clamp(16px,3.15vw,100px);--race:"Bahnschrift","Segoe UI",sans-serif;
 font:600 clamp(13px,1.03vw,22px)/1.2 "Segoe UI",sans-serif;color:var(--paper);background:var(--ink)}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;height:100vh;height:100dvh;display:grid;grid-template: auto minmax(0,1fr) auto / minmax(0,1fr);font-variant-numeric:tabular-nums}
a,button,input{color:inherit;font:inherit;cursor:pointer;touch-action:manipulation}
a,button,.brand,header,footer,.transport,.tools,nav,.details{display:flex;align-items:center;gap:.65em;white-space:nowrap}
a,button{background:none;border:0;padding:0;text-decoration:none;justify-content:center}
a:hover,button:enabled:hover{color:var(--gold)}
button:disabled{cursor:default}
:focus-visible{outline:2px solid var(--mint);outline-offset:-2px}
.glyph{width:1.32em;height:1.32em}
header,footer{padding-left:max(var(--edge),env(safe-area-inset-left));padding-right:max(var(--edge),env(safe-area-inset-right));justify-content:space-between}
header{padding-top:max(.88em,env(safe-area-inset-top));padding-bottom:.9em;gap:1.5em;border-bottom:1px solid #fff2}
.brand{gap:.39em;font:italic 900 1.57em/1 Impact,"Arial Black",sans-serif;text-transform:uppercase;letter-spacing:.018em}
.crest{width:1.61em;color:var(--gold)}
nav{gap:clamp(1.1em,2.4vw,3em);overflow:auto;scrollbar-width:none}
nav a{height:2.5em;font:800 1.1em var(--race);color:var(--muted);position:relative}
nav [aria-current]{color:var(--paper)}
nav [aria-current]:after{content:"";position:absolute;bottom:.08em;inset-inline:0;height:.2em;background:var(--gold);transform:skew(-13deg)}
.jump{font:italic 900 1.05em var(--race);text-transform:uppercase;padding:.48em 1.22em;position:relative;isolation:isolate;color:var(--ink)}
.jump:before{content:"";position:absolute;inset:0;z-index:-1;background:var(--gold);border-radius:2px;transform:skewX(-13deg);box-shadow:-.22em .19em var(--red)}
.jump:hover:before{background:var(--paper)}
.jump:hover{color:var(--ink)}
main{container-type:size;min-height:0;display:grid;place-items:center;overflow:hidden;background:#041122}
#picture{position:relative;width:100%;height:100%;overflow:hidden;cursor:pointer}
#picture:is(.crop,.sheet,.contact),#mosaic{width:min(100cqw,177.77778cqh);height:min(100cqh,56.25cqw)}
#photo,#overview{display:block;width:100%;height:100%;object-fit:contain;user-select:none}
.crop #photo{width:400%;height:400%}
#preview,#cell{display:none}
.sheet #cell,#cursor{display:block;position:absolute;left:0;top:0;width:25%;height:25%;border:3px solid var(--gold);box-shadow:inset 0 0 0 1px var(--ink);pointer-events:none}
#picture:is(.sheet,.contact),#preview{cursor:zoom-in}
#stage.split{display:flex;flex-direction:column;justify-content:center;gap:3vh}
#stage.split :is(#picture,#preview){display:block;position:relative;width:min(100cqw,calc(88.88889cqh - 2.6667vh));height:min(56.25cqw,calc(50cqh - 1.5vh))}
#stage.split :is(#preview,#mosaic){width:min(93cqw,calc(88.88889cqh - 2.6667vh));height:min(52.3125cqw,calc(50cqh - 1.5vh))}
#mosaic{display:grid;grid-template:repeat(3,1fr) / repeat(3,1fr);gap:.2em}
#mosaic button{height:100%;min-height:0;position:relative;overflow:hidden;cursor:zoom-in;border-radius:0}
#mosaic img{position:absolute;width:100%;height:100%;object-fit:contain}
#mosaic span{position:absolute;bottom:.31em;left:.38em;font:700 clamp(10px,1.32cqw,24px) var(--race);padding:.17em .42em;background:#081729cf}
#mosaic button:is(.selected,:hover,:focus-visible):after{content:"";position:absolute;inset:0;border:3px solid var(--gold)}
#mosaic .selected span{color:var(--ink);background:var(--gold)}
footer{padding-top:1em;padding-bottom:max(1em,env(safe-area-inset-bottom));gap:1.25em;border-top:1px solid #fff2}
button,.tools a{border-radius:.28em;min-width:2.8em;height:2.8em}
.transport{gap:.2em}
.transport .glyph{width:1.56em;height:1.56em}
#play{background:var(--gold);color:var(--ink);border-radius:50%;width:3.16em;height:3.16em}
#play:hover{color:var(--ink);background:var(--paper)}
#play[aria-label=Play] .glyph:last-child,#play[aria-label=Pause] .glyph:first-child{display:none}
.details{display:grid;gap:.32em;min-width:11em;max-width:18em}
#caption{text-overflow:ellipsis;overflow:hidden;font:750 1.18em var(--race)}
#info{font-size:.88em;color:var(--muted);letter-spacing:.06em}
#clock,#total{font:700 1.14em var(--race)}
#clock{color:var(--gold)}
#total{color:var(--muted)}
#seek{flex:1;width:100%;min-width:3em;appearance:none;background:none;height:2.5em;margin:0;accent-color:var(--gold)}
#seek::-webkit-slider-runnable-track{border-radius:.25em;height:.36em;background:linear-gradient(90deg,var(--gold) var(--progress),#66809e var(--progress))}
#seek::-webkit-slider-thumb{appearance:none;border-radius:50%;background:var(--gold);width:1.05em;height:1.05em;margin-top:-.345em}
#seek::-moz-range-track{height:.36em;background:#66809e;border-radius:.25em}
#seek::-moz-range-progress{height:.36em;background:var(--gold)}
#seek::-moz-range-thumb{border:none;border-radius:50%;background:var(--gold);width:1.05em;height:1.05em}
.tools{gap:.42em}
.tools>*{border:1px solid #d2e9ff40;padding:0 .73em}
#grid[aria-pressed=true]{color:var(--ink);background:var(--gold)}
#rate{width:3.5em;font-weight:700}
#camera:enabled:after{content:"";width:.45em;height:.45em;border:2px solid currentColor;border-left:none;border-bottom:none;transform:rotate(45deg);margin-right:.2em}
@media(max-width:940px){
 footer{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;gap:.7em 1em}
 .details{grid-area:1/1/2/3;min-width:0;max-width:none}
 .tools{grid-area:1/3/2/5;justify-self:end}
 .transport{grid-area:2/1}
 #clock{grid-area:2/2}
 #seek{grid-area:2/3}
 #total{grid-area:2/4}
}
@media(max-width:740px){
 header{flex-wrap:wrap;gap:.6em;padding-bottom:.4em}
 nav{width:100%;order:3;gap:1.55em}
 .tools>*{padding:0 .5em}
 .tools{gap:.25em}
 #file span{display:none}
}
@media(max-width:540px){
 :root{--edge:13px}
 header{padding-top:1em;gap:1em}
 .brand{font-size:1.4em}
 .jump{font-size:.97em}
 footer{gap:.42em .8em;grid-template-columns:auto minmax(0,1fr) auto}
 .details{grid-column:1/4;display:flex;justify-content:space-between;gap:.5em}
 #info{letter-spacing:0}
 .tools{grid-area:3/2/4/4}
 .transport{grid-area:3/1}
 #clock{grid-area:2/1}
 #seek{grid-area:2/1/3/4;justify-self:center;width:calc(100% - 8em)}
 #total{grid-area:2/3}
 .transport{gap:0}
 #camera .glyph{display:none}
 #camera{gap:.48em}
 .tools>*,.transport>*{min-width:2.52em}
 #rate{width:3em}
}
@media(max-width:375px){
 footer{font-size:12px}
 nav{gap:1em;font-size:12px}
 .tools>*{padding:0 .36em}
}
@media(max-height:520px) and (min-width:541px){
 :root{--edge:14px}
 header{flex-wrap:nowrap;gap:1.3em;padding-block:.36em .48em}
 nav{order:0;gap:1.15em;width:auto}
 nav a{font-size:1em}
 .brand{font-size:1.23em}
 .jump{font-size:.9em}
 footer{display:flex;gap:.55em;font-size:.91em;padding-block:.51em}
 .details,#file span{display:none}
 .tools>*{padding-inline:.6em}
}
</style>
</head>
<body>
<header>${brand()}<nav id="tabs" aria-label="Collection"></nav>
<a class="jump" href="${game}">Play game ${icon('arrows')}</a></header>
<main id="stage">
<div id="picture"><img id="photo" draggable="false" alt=""><span id="cell"></span></div>
<div id="preview"><img id="overview" draggable="false" alt=""><span id="cursor"></span></div>
<div id="mosaic" hidden></div>
</main>
<footer>
<div class="transport">
<button id="prev" title="Previous · Left arrow" aria-label="Previous">${icon('skipBack')}</button>
<button id="play" title="Play or pause · Space" aria-label="Play">${icon('go')}${icon('pause')}</button>
<button id="next" title="Next · Right arrow" aria-label="Next">${icon('skipNext')}</button>
</div>
<div class="details"><span id="caption"></span><span id="info"></span></div>
<span id="clock"></span><input id="seek" type="range" min="0" aria-label="Position"><span id="total"></span>
<div class="tools">
<button id="camera" title="Cycle camera · C">${icon('camera')}<span id="angle"></span></button>
<button id="rate" title="Playback speed · V">1×</button>
<button id="grid" title="Full sheet · G" aria-label="Full sheet"><svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg></button>
<a id="file" target="_blank" rel="noopener" title="Open PNG" aria-label="Open PNG"><span>Open PNG</span><svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4H4v16h16v-8M14 3h7v7M21 3 10 14"/></svg></a>
</div>
</footer>
<script>(${viewer.toString()})(${data})</script>
</body>
</html>`
fs.writeFileSync(path.join(root,'index.html'),page)
console.log(path.join(root,'index.html'))
const count=(n,noun)=>n+' '+noun+(n===1?'':'s')
for(const g of groups){
  const detail=g.views?g.views.map(v=>v.camera+' '+count(v.frames,'frame')).join(', '):count(g.items.length,'photo')
  console.log(g.name+' · '+detail)
}
