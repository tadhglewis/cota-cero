import {terrain,ways,buildings} from '../data/district.js'
import {COURSES,point} from '../route.js'
import {rim} from '../coast/shore.js'
import {clamp,random} from '../math.js'

const ink='#0b1c35',paper='#fff9ea',sun='#ffda34',red='#ff4c30',sea='#2cd5bb'
const {cos,sin,PI}=Math
const sans='Bahnschrift, "Segoe UI", "Microsoft JhengHei", sans-serif'

function circle(g,x,y,r,fill,line,w=1){
  g.beginPath()
  g.arc(x,y,r,0,PI*2)
  if(fill){g.fillStyle=fill;g.fill()}
  if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke()}
}
function paint(g,path,fill,line,w=1){
  const p=typeof path==='string'?new Path2D(path):path
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke(p)}
}
function polygon(a){
  const p=new Path2D()
  for(const [x,y] of a)p.lineTo(x,y)
  p.closePath()
  return p
}
function label(g,text,x,y,font,color,align='center',halo=0,base=paper){
  g.font=font
  g.textAlign=align
  g.textBaseline='middle'
  if(halo){g.strokeStyle=base;g.lineWidth=halo;g.strokeText(text,x,y)}
  g.fillStyle=color
  g.fillText(text,x,y)
}
function plate(w,h){
  const a=document.createElement('canvas')
  a.width=w;a.height=h
  return a
}

// Generate the relief and 10 m contours once for the entire survey.
// Interpolate crossings along the edges of each 10 m terrain cell. The
// average at the centre resolves the two branches of a saddle.
let land
function topography(){
  const {rows,cols,heights:v,step,x0,z0}=terrain
  const raster=plate(cols,rows),context=raster.getContext('2d')
  const shade=context.createImageData(cols,rows),data=shade.data
  const fine=new Path2D(),index=new Path2D()
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const up=Math.max(0,j-1),down=Math.min(rows-1,j+1)
    const left=Math.max(0,i-1),right=Math.min(cols-1,i+1)
    const x=(v[j][right]-v[j][left])/(2*step),z=(v[down][i]-v[up][i])/(2*step)
    const light=clamp(.74*x+.62*z,-.54,.42),h=v[j][i]
    const warmth=clamp((h-48)/168)
    const p=(i+j*cols)*4
    data[p]=242+light*81+8*warmth
    data[p+1]=235+light*77-14*warmth
    data[p+2]=204+light*61-31*warmth
    data[p+3]=255
    if(i===cols-1||j===rows-1)continue
    const a=[h,v[j][i+1],v[j+1][i+1],v[j+1][i]]
    const lo=Math.floor(Math.min(...a)/10)*10,hi=Math.max(...a)
    for(let k=lo+10;k<=hi;k+=10){
      const pts=[]
      for(let m=0;m<4;m++){
        const b=a[m],c=a[(m+1)%4]
        if((b<k)===(c<k))continue
        const t=(k-b)/(c-b)
        const X=m===0?t:m===1?1:m===2?1-t:0
        const Z=m===0?0:m===1?t:m===2?1:1-t
        pts.push([x0+(i+X)*step,z0+(j+Z)*step])
      }
      if(pts.length===4&&((a[0]<k)!==(a.reduce((n,h)=>n+h,0)<k*4)))pts.push(pts.shift())
      const path=k%50?fine:index
      for(let m=0;m<pts.length;m+=2){
        path.moveTo(...pts[m])
        path.lineTo(...pts[m+1])
      }
    }
  }
  context.putImageData(shade,0,0)
  const lots=Array.from({length:6},()=>new Path2D())
  for(const block of buildings)lots[Number(block.id)%lots.length].addPath(polygon(block.pts))
  const roads=Array.from({length:6},()=>new Path2D())
  for(const {kind,pts} of ways){
    const index=kind==='funicular'?5:kind==='steps'?4:
      kind==='primary'||kind==='secondary'||kind==='tertiary'?3:
      kind==='residential'||kind==='living_street'?2:kind==='service'?1:0
    const p=roads[index]
    pts.forEach(([x,,z],j)=>j?p.lineTo(x,z):p.moveTo(x,z))
  }
  return {raster,fine,index,lots,roads}
}

function streets(g,t){
  const {raster,fine,index,lots,roads}=land
  const {x0,z0,step,cols,rows}=terrain
  const w=cols*step,h=rows*step
  g.save()
  g.translate(t.sx,t.sy)
  g.rotate(t.angle)
  g.scale(t.k,t.k)
  g.translate(-t.start.x,-t.start.z)
  g.drawImage(raster,x0-step/2,z0-step/2,w,h)
  paint(g,fine,null,'#b07c4e86',1.25)
  paint(g,index,null,'#8b5434a1',2.12)
  g.setLineDash([3.5,6.5])
  const graph=new Path2D()
  for(let x=-1000;x<840;x+=200){graph.moveTo(x,-770);graph.lineTo(x,770)}
  for(let z=-600;z<774;z+=200){graph.moveTo(-1020,z);graph.lineTo(840,z)}
  paint(g,graph,null,'#93744966',1.28)
  g.setLineDash([])
  // Fade the survey into the paper. Include roads that continue
  // beyond the elevation grid so the sheet has no cut seams.
  const edge=(x,y,u,v)=>{
    const fade=g.createLinearGradient(x,y,u,v)
    fade.addColorStop(0,'#f8eac9')
    fade.addColorStop(1,'#f8eac900')
    g.fillStyle=fade;g.fillRect(x0-1200,z0-1000,w+2400,h+2000)
  }
  // The ex-prison yard. Follow the new outdoor theatre and the three
  // lines of trees in the park by the Bismarck ramp.
  paint(g,polygon([[10,181],[47,234],[125,233],[173,150],[177,110],[84,132]]),'#9cba87','#7c9e73',1.5)
  paint(g,'M82 164L143 171L163 139M133 224L143 171M115 160L109 226',null,'#e8ddba',4)
  paint(g,'M98 143L128 146L126 169L95 166Z','#ddc18d',paper,2)
  for(const [x,z,u,v,n] of [[82,126,11,.4,7],[84,181,9,1,7],[102,207,9.5,1,5]]){
    for(let j=0;j<n;j++){
      circle(g,x+j*u,z+j*v,4.4,'#588465')
      circle(g,x+j*u-1,z+j*v-1.7,3,'#86ae69')
    }
  }
  const tiles=['#cb9279','#d3a574','#c39771','#b7aa8f','#91a8a0','#d7a996']
  g.save()
  g.translate(2.2,2.7)
  for(const p of lots)paint(g,p,'#713f2f49')
  g.restore()
  for(const [i,p] of lots.entries())paint(g,p,tiles[i]+'b8','#84554845',.9)
  for(let i=0;i<4;i++)paint(g,roads[i],null,'#7b614b96',[2.2,4,7.7,11.8][i])
  for(let i=0;i<4;i++)paint(g,roads[i],null,paper,[1.35,2.5,5.6,9.3][i])
  paint(g,roads[4],null,'#b3825d',3.25)
  g.setLineDash([1.4,2.2]);paint(g,roads[4],null,paper,4.3);g.setLineDash([])
  g.lineCap='butt'
  paint(g,roads[5],null,'#315567',4.1)
  paint(g,roads[5],null,paper,1.82)
  g.setLineDash([1.6,3.8]);paint(g,roads[5],null,'#315567',7);g.setLineDash([])
  edge(x0+3,0,x0+108,0);edge(x0+w-7,0,x0+w-107,0)
  edge(0,z0+3,0,z0+106);edge(0,z0+h-7,0,z0+h-67)
  g.restore()
}

// A rotation, translation and uniform scale. The start and finish set
// the diagonal of the plate, preserving the real shapes of the streets.
function framing(w,h,line){
  const small=w<510||h<310
  const start=point(line,0),end=point(line,COURSES[line].finish)
  let sx=w*(small?.09:.104),sy=h*(h<180?.75:h<205?.785:.83)
  const dx=end.x-start.x,dz=end.z-start.z
  let u=w*(small?.674:.624),v=-h*(h<205?.519:small?.586:.556)
  if(line===1){
    // At the south bend of Templeman, a quarter of the route's span
    // projects below the diagonal. Leave the lower margin for the key.
    const fy=h*(h<205?.238:.217),bottom=h*(h<205?.711:.741)
    const bend=point(line,331),bx=bend.x-start.x,bz=bend.z-start.z
    const a=(dx*bx+dz*bz)/(dx*dx+dz*dz),b=(dx*bz-dz*bx)/(dx*dx+dz*dz)
    u=Math.min(w*(small?.651:.624),(bottom-fy*a-h*.56*(1-a))/b)
    sy=Math.min(h*.754,(bottom-fy*a-u*b)/(1-a))
    sx=w*(small?.752:.733)-u
    v=fy-sy
  }
  const k=Math.hypot(u,v)/Math.hypot(dx,dz)
  const angle=Math.atan2(v,u)-Math.atan2(dz,dx)
  const c=cos(angle)*k,s=sin(angle)*k
  function plot(x,z){
    return [sx+(x-start.x)*c-(z-start.z)*s,sy+(x-start.x)*s+(z-start.z)*c]
  }
  function at(d){
    const p=point(line,d)
    return plot(p.x,p.z)
  }
  const r=Math.max(h<185?10.3:11.25,Math.min(w/49,h/30))
  const unit=Math.min(w/820,h/560)
  return {w,h,line,small,r,sx,sy,start,k,angle,plot,at,unit}
}


function harbour(g,t){
  const {w,h,unit,plot}=t
  const edge=rim.map(p=>plot(...p))
  const water=polygon([...edge,[w*4,-h*5],[-w*3,-h*5]])
  g.save()
  paint(g,water,t.dusk?'#262351':'#174967','#21435a',unit*10)
  paint(g,water,null,paper,unit*7)
  g.clip(water)
  // Progressively lighter, narrow bands of water beside the quay.
  const bands=t.dusk?
    [[196,'#3c4272'],[131,'#525589'],[80,'#846792'],[46,'#c9798a'],[18,'#ffb582'],[4,'#35284b']]:
    [[196,'#195d78'],[131,'#217590'],[80,'#2893a2'],[46,'#47b6b5'],[18,'#70d2c1'],[4,'#164357']]
  for(const [d,col] of bands)
    paint(g,water,null,col,d*unit)
  const rng=random(8743)
  g.lineCap='round'
  for(let i=0;i<640;i++){
    const x=w*(.45+.56*rng()),y=h*.46*rng(),s=unit*(2.3+rng()**2*11)
    g.strokeStyle=i%5?(t.dusk?'#ffc38f88':'#a2ebde7d'):'#102b4a77'
    g.lineWidth=unit*(.4+rng()*1.8)
    g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y-unit*.46);g.stroke()
  }
  g.restore()
}

function compass(g,t){
  const {w,h,unit,angle,k}=t
  const s=unit*1.04
  const x=w*.868,y=h*.795
  g.save()
  g.translate(x,y);g.scale(s,s)
  circle(g,0,0,38,'#fff8e5da',ink,1.4)
  circle(g,0,0,30,null,ink,.9)
  g.rotate(angle)
  for(let i=0;i<32;i++){
    g.rotate(PI/16)
    paint(g,i%2?'M0 31v6':'M0 34v3',null,ink,i%2?2:1.5)
  }
  for(let i=0;i<8;i++){
    const d=i===0?45:i===4?34:i%2?25:29
    const r=i%2?4:7
    paint(g,polygon([[-r,0],[0,-d],[r,0]]),paper,ink,1)
    paint(g,polygon([[-r,0],[0,-d],[0,0]]),i?ink:red)
    g.rotate(PI/4)
  }
  circle(g,0,0,5,ink,paper,1.7)
  label(g,'N',0,-54,'900 19px '+sans,ink,'center',3.5)
  g.restore()
  const metres=200*k>w*.233?100:200,length=metres*k
  const end=h*.932
  g.save()
  g.translate(x,end)
  g.strokeStyle=ink;g.fillStyle=paper;g.lineWidth=1.6*unit
  g.fillRect(-length/2,0,length,5*unit)
  g.strokeRect(-length/2,0,length,5*unit)
  g.fillStyle=ink
  for(const j of [-2,0])g.fillRect(j*length*.25,0,length*.25,5*unit)
  const size=Math.max(9,13*unit)
  label(g,metres+' m',0,-size*.83,'700 '+size+'px '+sans,ink,'center',size*.28)
  g.restore()
}

function route(g,t,c){
  const {at,line,unit}=t
  const p=new Path2D()
  for(let s=0;s<c.finish;s+=1.7)p.lineTo(...at(s))
  p.lineTo(...at(c.finish))
  t.track=[]
  for(let s=0;s<c.finish;s+=10)t.track.push(at(s))
  const w=Math.max(4.4,9.4*unit)
  g.save()
  g.translate(-.1*w,.32*w)
  paint(g,p,null,'#301d2555',w*1.9)
  g.restore()
  paint(g,p,null,paper,w*1.92)
  paint(g,p,null,ink,w*1.6)
  paint(g,p,null,red,w)
  if(!t.small){
    const marks=line===1?[77,85,241,249,625,633,760,768,933,941]:[67,82,809,824,971,986,1134,1149,1387,1402]
    for(const s of marks){
      const [x,y]=at(s)
      const a=point(line,s).angle+t.angle
      g.save()
      g.translate(x,y)
      g.rotate(a)
      g.scale(w,w)
      paint(g,'M-.31 -.2L0 -.47L.31 -.2V.19L0 -.03L-.31 .19Z',paper)
      g.restore()
    }
  }
}

function finish(g,t,c){
  const [x,y]=t.at(c.finish),s=t.r/18
  g.save()
  g.translate(x,y);g.scale(s,s)
  circle(g,0,0,7,ink,paper,3)
  g.transform(1,0,.03,1,0,0)
  const cells=new Path2D()
  const bottom=(x,r)=>-41+r*6.4-2.7*sin(x*.18)
  function patch(x,y,w,h){
    const p=new Path2D()
    for(let i=x;i<=x+w;i+=1)p.lineTo(i,bottom(i,y))
    for(let i=x+w;i>=x;i-=1)p.lineTo(i,bottom(i,y+h))
    p.closePath()
    return p
  }
  for(let j=0;j<4;j++)for(let i=0;i<6;i++)if((i+j)%2===0)cells.addPath(patch(i*7,j,7,1))
  paint(g,'M0 0V-45',null,paper,8)
  paint(g,patch(0,0,42,4),ink,paper,5)
  paint(g,patch(0,0,42,4),paper,ink,2.5)
  paint(g,cells,ink)
  paint(g,'M0 0V-45',null,ink,4)
  circle(g,0,-45,2.6,ink)
  g.restore()
}

// Push adjacent controls apart only when the map is small. Retain
// each true pin position for its connecting stroke and elevation.
function pins(t,c){
  const {w,h,at,r}=t
  // Alternate sides of the crowded upper streets. Leave their actual
  // corners visible at the other end of the leader.
  const compact=h<300
  const azimuth=t.line===1?
    compact?[null,-92,-107,-101,73,-77,-11,-167]:[null,-87,122,-175,108,-92,-13,-167]:
    [null,-126,72,-118,68,-111,51,-16,161,-102,51]
  const reach=t.line===1&&compact?[0,1.75,2.2,2.87,1.93,1.9,1.9,1.9]:[]
  const a=c.sections.map(({s},i)=>{
    const [x,y]=at(s)
    const d=azimuth[i],a=d*PI/180
    const k=d==null?0:r*(reach[i]??(t.line===1?1.9:1.75))
    return {x:x+k*cos(a),y:y+k*sin(a),s,i,ox:x,oy:y}
  })
  const [x,y]=at(c.finish)
  a.push({x,y,fixed:true})
  const gap=Math.max(28,2.36*r)
  for(let count=0;count<36;count++){
    for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){
      const p=a[i],q=a[j]
      const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y)
      if(d>=gap)continue
      const dx=x*(gap-d)/d,dy=y*(gap-d)/d
      if(!p.fixed){p.x-=dx*.5;p.y-=dy*.5}
      q.x+=dx*(p.fixed?1:.5);q.y+=dy*(p.fixed?1:.5)
    }
    for(const p of a)if(!p.fixed){
      p.x=clamp(p.x,r*1.4,w-r*1.4)
      p.y=clamp(p.y,r*1.4,h-r*1.4)
    }
  }
  a.pop()
  return a
}

function marker(g,p,t,active){
  const {r}=t
  const scale=r/18*(active?1.16:1)
  const dx=p.ox-p.x,dy=p.oy-p.y,len=Math.hypot(dx,dy)
  if(len>r*1.2){
    const u=dy*r*.38/len,v=-dx*r*.38/len
    const tail=polygon([[p.x-u,p.y-v],[p.ox,p.oy],[p.x+u,p.y+v]])
    paint(g,tail,ink,paper,r*.29)
    paint(g,tail,ink,ink,r*.13)
    circle(g,p.ox,p.oy,Math.max(r*.141,1.7),active?sun:paper,ink,r*.074)
  }
  g.save()
  g.translate(p.x,p.y)
  g.scale(scale,scale)
  const color=active?sun:paper
  circle(g,-.75,2.39,18.8,ink,paper,3.2)
  circle(g,0,0,17.7,color,ink,3.25)
  number(g,p.i+1)
  g.restore()
}


// Seek a short pointer on a clear side of the marker. Keep names away
// from the course and the stamp even if the translated label is longer.
function openSpace(t,p,a,b){
  const {w,h,r,line}=t
  if(w<525||h<330||w>2.32*h)return
  const {x,y}=p
  const [fx,fy]=t.at(COURSES[line].finish)
  const e=Math.max(8,w*.024),gap=1.63*r
  const options=[]
  for(const side of [-1,1]){
    for(let i=-4;i<=4;i++)for(let j=0;j<4;j++){
      const X=clamp(x+i*a*.21,a+e,w-a-e),extra=j*.68*r
      const Y=y+side*(b+gap+extra)
      options.push({X,Y,side,vertical:true,score:extra+Math.abs(X-x)*.26})
    }
    for(let i=-3;i<=3;i++){
      const X=x+side*(a+gap),Y=y+i*.51*b
      options.push({X,Y,side,score:Math.abs(Y-y)+.46*r})
    }
  }
  const acceptable=({X,Y})=>{
    if(X-a<e-.1||X+a>w-e+.1||Y-b<e||Y+b>h-e)return false
    if(X+a>fx-r*.5&&X-a<fx+2.65*r&&Y+b>fy-2.95*r&&Y-b<fy+r*.49)return false
    if(X+a>w*.793&&Y+b>h*.674)return false
    if(X-a<w*.434&&Y-b<h*(X-a>w*.27?.426:.465))return false
    if(X+a>w*.843&&Y-b<h*.162)return false
    for(const q of t.marks){
      if(q===p)continue
      const dx=Math.max(0,Math.abs(X-q.x)-a),dy=Math.max(0,Math.abs(Y-q.y)-b)
      if(Math.hypot(dx,dy)<1.46*r)return false
    }
    for(const [u,v] of t.track)if(Math.abs(X-u)<a+r*.53&&Math.abs(Y-v)<b+r*.53)return false
    return true
  }
  return options.sort((a,b)=>a.score-b.score).find(acceptable)
}

function tag(g,t,marks,d,zh){
  const {w,h,r,line}=t
  const p=marks[d],{x,y}=p
  const gate=COURSES[line].sections[d]
  const name=zh?gate.zh:gate.name
  const metres=Math.round(point(line,gate.s).y)+' m'
  const size=Math.max(h<202?11:w<396?12:13,r*.96)
  const font='700 '+size+'px '+sans
  g.font=font
  const m=g.measureText(metres).width
  const n=Math.min(g.measureText(name).width,Math.max(1,w*.603-m-size*4.36))
  const b=size*(h<202?.96:1.11)
  const pos=openSpace(t,p,(n+m+size*2.66)/2,b)
  const badge=pos?0:size*1.7
  const a=(n+m+size*2.66+badge)/2
  const {X,Y,vertical,side}=pos||{X:.471*w,Y:Math.min(h-b-5,.908*h)}
  lettering(g,t,{X,Y,a,b})
  g.save()
  g.translate(X,Y)
  const q=size*.26
  const ribbon=polygon([[-a+q,-b],[a+q,-b],[a-q,b],[-a-q,b]])
  paint(g,ribbon,paper,paper,q*1.15)
  if(pos){
    const px=vertical?clamp(x-X,-a+3*q,a-3*q):-side*(a-q)
    const py=vertical?-side*(b-q):0
    const dx=vertical?size*.73:0,dy=vertical?0:size*.73
    const pointer=polygon([[px-dx,py-dy],[x-X,y-Y],[px+dx,py+dy]])
    paint(g,pointer,ink,paper,q*1.15)
  }
  paint(g,ribbon,ink)
  if(!pos){
    const x=-a+badge+size*.38
    paint(g,polygon([[-a+q,-b],[x+q,-b],[x-q,b],[-a-q,b]]),sun)
    label(g,d+1,(-a+x)/2,.055*size,'italic 900 '+size+'px '+sans,ink)
  }
  const nx=-a+size*.9+badge
  g.save()
  g.translate(nx+n/2,0)
  g.scale(Math.min(1,n/g.measureText(name).width),1)
  label(g,name,0,.07*size,font,paper)
  g.restore()
  label(g,metres,a-size*.92,.07*size,font,sun,'right')
  const u=a-size*1.36-m
  paint(g,'M'+(u-q*.6)+' '+(.57*size)+'l'+(q*1.2)+' '+(-1.14*size),null,red,.106*size)
  g.restore()
}

const charts=[]
function chart(w,h,line,ratio,dusk){
  const cache=charts[line]
  if(cache?.w===w&&cache.h===h&&cache.ratio===ratio&&cache.dusk===dusk)return cache
  if(!land)land=topography()
  const c=COURSES[line],t=framing(w,h,line)
  t.dusk=dusk
  const art=plate(Math.round(w*ratio),Math.round(h*ratio))
  const g=art.getContext('2d')
  g.scale(ratio,ratio)
  g.lineCap=g.lineJoin='round'
  g.fillStyle='#f8eac9';g.fillRect(0,0,w,h)
  streets(g,t)
  if(dusk){
    const wash=g.createLinearGradient(0,0,w,h)
    wash.addColorStop(0,'#ff8a4240')
    wash.addColorStop(1,'#622b6f43')
    g.fillStyle=wash;g.fillRect(0,0,w,h)
  }
  harbour(g,t)
  steamer(g,t)
  vignette(g,t)
  compass(g,t)
  route(g,t,c)
  finish(g,t,c)
  patina(g,t)
  const marks=pins(t,c)
  return charts[line]={...t,marks,ratio,art}
}

export function survey(element,m,pick){
  const line=m.line||0,c=COURSES[line]
  const w=element.clientWidth,h=element.clientHeight
  if(!w||!h)return
  const ratio=Math.min(3,Math.sqrt(4.2e6/(w*h)),Math.max(devicePixelRatio,Math.min(2,1000/w)))
  const t=chart(w,h,line,ratio,m.settings.light==='dusk')
  const {art,r,marks}=t
  const map=plate(art.width,art.height)
  const g=map.getContext('2d')
  const zh=m.settings.locale==='zh'
  map.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  map.setAttribute('role','img')
  map.setAttribute('aria-label',zh?'瓦爾帕萊索賽道圖 · '+c.zh:'Valparaíso course map · '+c.name)
  element.replaceChildren(map)
  const active=m.mode==='practice'?marks[m.section]?.i??0:0
  let shown=-1
  const render=i=>{
    if(shown===i)return
    shown=i
    g.setTransform(1,0,0,1,0,0)
    g.drawImage(art,0,0)
    g.scale(ratio,ratio)
    g.lineCap=g.lineJoin='round'
    tag(g,t,marks,i,zh)
    for(const p of marks)if(p.i!==i)marker(g,p,t,false)
    marker(g,marks[i],t,true)
  }
  render(active)
  if(m.mode!=='practice')return
  // Enlarged hit areas may overlap on small screens. Let the nearest
  // printed number win, independent of the DOM order.
  const nearest=e=>{
    const rect=map.getBoundingClientRect()
    const x=w*(e.clientX-rect.left)/rect.width,y=h*(e.clientY-rect.top)/rect.height
    let best=Infinity,index=active
    for(const p of marks){
      const d=(p.x-x)**2+(p.y-y)**2
      if(d<best){best=d;index=p.i}
    }
    return index
  }
  const buttons=[]
  for(const p of marks){
    const gate=c.sections[p.i]
    const a=document.createElement('button')
    const size=Math.max(42,r*2.38)
    a.type='button'
    a.setAttribute('aria-label',(p.i+1)+' · '+(zh?gate.zh:gate.name))
    a.setAttribute('aria-pressed',p.i===active)
    a.style.cssText='position:absolute;display:block;background:none;border:0;padding:0;border-radius:50%;cursor:pointer;touch-action:manipulation;pointer-events:auto;'+
      'left:'+(p.x-size/2)+'px;top:'+(p.y-size/2)+'px;width:'+size+'px;height:'+size+'px'
    a.onclick=e=>pick(e.detail?nearest(e):p.i)
    a.onpointermove=e=>{if(e.pointerType==='mouse')render(nearest(e))}
    a.onpointerleave=e=>{if(e.pointerType==='mouse')render(active)}
    a.onfocus=()=>{if(a.matches(':focus-visible'))render(p.i)}
    a.onblur=()=>render(active)
    // Native Tab focus can also reach each gate. Keep arrows local to
    // the map in that case, so Enter selects the highlighted pin.
    a.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault()
        if(!e.repeat)pick(p.i)
      }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        const n=buttons.length
        buttons[(p.i+n+(e.key==='ArrowRight'?1:-1))%n].focus({preventScroll:true})
      }
    }
    buttons.push(a)
    element.appendChild(a)
  }
}


// The two hill stamps share the same flags and skyline. All coordinates
// are in print units, independent of the survey or the screen.
function palm(g,x,y,s){
  g.save()
  g.translate(x,y)
  g.scale(s,s)
  paint(g,'M-4 0Q1 -36 -8 -71Q6 -33 2 0Z',ink,ink,1)
  g.translate(-7,-66)
  for(const side of [-1,1])for(let j=0;j<4;j++){
    g.save()
    g.scale(side,1)
    g.rotate(.72-.56*j)
    g.scale(1-j*.083,1)
    paint(g,'M0 0Q17 -18 33 5L26 0L28 4L20 -2L22 2L14 -3L16 0L8 -2Z',ink,ink,.9)
    if(j%2)paint(g,'M4 -1Q12 -8 22 -4L14 -4Z',sea)
    g.restore()
  }
  g.restore()
}

function house(g,dusk,x,y,w,h,d,color,rows,bay=false){
  g.save()
  g.transform(1,.071,0,1,x,y)
  const face=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const street=polygon([[0,0],[w,0],[w,h],[0,h]])
  const side=polygon([[w,0],[w+d,-d*.74],[w+d,h-d*.74],[w,h]])
  paint(g,side,dusk?'#323358':'#215168',ink,1.9)
  paint(g,street,color,ink,1.9)
  if(dusk)paint(g,street,'#38194354')
  for(let i=2;i<w;i+=2.7)face(i,1,.76,h-1,'#69242635')
  for(let i=2;i<d;i+=2.5)face(w+i,-i*.74+.8,.81,h-2,'#0a1d35a6')
  paint(g,'M0 0H'+w+'V4L0 2Z',ink)
  const n=w>43?3:2
  const span=(w-8)/n
  const v=(h-4)/rows
  for(let j=0;j<rows;j++){
    const y=4+j*v
    for(let i=0;i<n;i++){
      const X=4+(i+.15)*span
      const a=span*.67,H=v*.62
      const lit=dusk&&(x+i*3+j)%5!==0,trim=lit?ink:paper
      face(X-.7,y+3.1,a+1.4,H+2.6,trim)
      face(X+.7,y+4.4,a-1.4,H,lit?'#ffca4c':ink)
      face(X+1.2,y+5.4,a-3,H*.17,lit?paper:'#548093')
      face(X-.1,y+4.2+H*.27,a,H*.071,trim)
      if(i===1)face(X+.5*a,y+7,.85,H-2.5,trim)
      if(i===0&&j===rows-1&&bay)face(X,y+4,a,v-4,ink)
    }
    face(-.5,y+v-1.47,w+1,1.44,ink)
    if(bay&&j===0){
      for(let i=-3;i<w+1;i+=3.3)face(i,y+v-7.8,1.4,8.9,ink)
      face(-4,y+v-8.7,w+7.5,1.67,ink)
      face(-5,y+v-1.4,w+10,3.5,ink)
      face(-4,y+v-1,w+8,.9,paper)
    }
    face(w+d*.29,y+2-d*.22,d*.41,v*.49,ink)
  }
  const roof=polygon([[-3,-1],[w+2,-1],[w+d+3,-d*.75-1],[d-1,-d*.75-1]])
  paint(g,roof,color===red?'#e9c887':'#da402a',ink,2.6)
  for(let i=0;i<w;i+=4)paint(g,polygon([[i,-2],[i+d,-d*.75-1],[i+d+1,-d*.75-1]]),ink)
  face(-2,-.77,w+4,1.11,paper)
  g.restore()
}

function vignette(g,t){
  const s=Math.min(.39*t.w/303,.388*t.h/213)
  g.save()
  g.translate(t.w*.054,t.h*.051)
  g.scale(s,s)
  const path=(d,c,k=ink,w=2)=>paint(g,d,c,k,w)
  // Cream margin, a setting disk and little halftone sunbeams.
  path('M3 181V152L29 130L63 122L66 93L113 75L128 50L192 24L243 43L260 93L280 109L291 147L248 181L35 202Z',paper,paper,8)
  if(t.dusk){
    // The evening edition has a striped low sun over the waterfront.
    const sky=g.createLinearGradient(0,14,0,91)
    sky.addColorStop(0,'#433d79');sky.addColorStop(.5,'#df5768');sky.addColorStop(1,'#ff9941')
    circle(g,99,92,77,sky,paper,7)
    circle(g,74,79,30,'#ffea99')
    for(let i=0;i<5;i++){
      g.fillStyle='#ff7941'
      g.fillRect(40,66+6*i,67,1.35+i*.4)
    }
    for(const [x,y,z] of [[90,29,3.4],[119,34,2.7],[58,45,1.5]]){
      paint(g,polygon([[x-z,y],[x-.24*z,y-.24*z],[x,y-z*1.52],[x+.24*z,y-.24*z],[x+z,y],[x+.24*z,y+.24*z],[x,y+z*1.52],[x-.24*z,y+.24*z]]),paper)
    }
  }else{
    circle(g,99,92,77,'#ffcb34',paper,7)
    for(let j=-10;j<=10;j++){
      const w=Math.sqrt(74*74-(j*7)**2)
      for(let i=-w;i<w;i+=4.5)circle(g,99+i,92+j*7,.73,'#df522766')
    }
  }
  // Sky over the harbour through the cables and over steep tin roofs.
  path('M14 86L42 78L68 85L84 94L122 94L45 159L4 158Z',paper,paper,4)
  path('M12 107L49 93L94 104L65 136L7 151Z',t.dusk?'#494076':'#3696ae',null)
  path('M19 111H44M29 117H57M13 124H20M26 124H45',null,paper,2)
  path('M53 112L101 88L151 69L188 51L265 77L271 138L231 181H8Z',ink)
  // Chilean flag on the high roof.
  path('M192 47V-2',null,ink,2.6)
  path('M192 0C206 -4 212 7 225 2V23C212 28 206 17 192 21Z',paper,ink,1.4)
  path('M192 11C206 7 212 18 225 13V23C212 28 206 17 192 21Z',red,null)
  path('M192 0Q198 -1.4 204 .1V11.1L192 11Z','#155695',null)
  path('M198 1L199 3.5L202 4L200 5.8L200.5 8.5L198 7L195.5 8.5L196 6L194 4L197 3.5Z',paper,null)
  if(t.line===1)paintedStairs(g,path,t.dusk)
  else cableCar(g,path,t.dusk)
  palm(g,285,152,.99)
  // A leaning pole, drop lines and three gulls.
  path('M30 164L24 70L26 70L35 162Z',ink)
  path('M15 75L36 72M17 82L38 79',null,ink,2.7)
  path('M18 74Q83 100 166 44M35 72Q92 89 166 42M34 79Q79 92 125 68',null,ink,1.32)
  for(const [x,y,u] of [[53,29,1],[88,47,.78],[105,10,.66]]){
    g.save();g.translate(x,y);g.scale(u,u)
    path('M-14 -6Q-5 -6 0 -1Q7 -10 19 -9Q11 -6 2 3L-1 3Q-5 -2 -14 -6Z',ink,null)
    g.restore()
  }
  g.transform(1,-.095,-.19,1,143,181)
  masthead(g)
  g.restore()
}

function paintedStairs(g,path,dusk){
  house(g,dusk,210,58,32,39,12,sea,2)
  house(g,dusk,166,42,42,54,14,sun,2)
  house(g,dusk,113,60,48,43,12,paper,2)
  house(g,dusk,62,73,38,68,13,red,2,true)
  house(g,dusk,217,93,48,56,16,paper,2,true)
  house(g,dusk,165,86,45,67,10,sea,2,true)
  path('M39 162L112 97L143 98L128 171Z','#1c4d69',ink,3)
  // The tread tops catch a sliver of sun over the stripes of the risers.
  const palette=['#167da0',sea,sun,'#ff9625',red,'#b53750']
  const step=i=>{
    const a=(i/13)**1.32
    return [132-105*a,163-46*a,97+80*a]
  }
  for(let i=0;i<13;i++){
    const [x,y,v]=step(i),[X,Y,V]=step(i+1)
    paint(g,polygon([[x,v],[y,v],[Y,V],[X,V]]),palette[i%6],ink,1)
    paint(g,polygon([[x,v],[y,v],[Y,v+.31*(V-v)],[X,v+.31*(V-v)]]),paper)
    paint(g,polygon([[x,v],[x+.18*(y-x),v],[X+.18*(Y-X),V],[X,V]]),'#071a383f')
  }
  path('M43 157L130 94M119 174L165 96',null,ink,3.2)
  path('M49 152L132 90M123 172L167 94',null,paper,1.3)
  path('M117 174L168 94V152Z','#935534')
  // A line of pots sheltered below a balcony.
  const blooms=random(182)
  for(const [x,y,s] of [[57,151,1.18],[84,130,.81],[105,114,.44],[148,150,.84]]){
    g.save()
    g.translate(x,y);g.scale(s,s)
    path('M-12 -16H12L8 2H-7Z',red,ink,2)
    path('M-13 -14H13',null,paper,1.8)
    for(let i=0;i<25;i++){
      const u=(blooms()-.5)*27,v=-18-blooms()*17
      circle(g,u,v,3.4+blooms()*2,i%5?'#198967':sea,ink,1.1)
      if(i%3===0)circle(g,u-1,v-3,3.2,i%2?'#ff4270':sun)
    }
    g.restore()
  }
}

function cableCar(g,path,dusk){
  house(g,dusk,210,58,32,39,12,paper,2)
  house(g,dusk,166,42,42,54,14,red,2)
  house(g,dusk,125,71,39,43,11,sea,2)
  house(g,dusk,218,98,49,56,16,sea,2,true)
  house(g,dusk,167,94,42,66,12,sun,2,true)
  // Timber supports carry the two inclined tracks above a painted wall.
  path('M29 179L165 72L154 162Z','#245069',ink,4)
  for(let i=0;i<5;i++){
    const x=35+i*26
    g.save();g.translate(x,166-i*20)
    path('M0 0V47L26 -20V29Z',null,paper,2.5)
    path('M1 4V45M24 -12V29',null,ink,3.4)
    g.restore()
  }
  path('M14 177L154 64L176 75L43 191Z',ink,ink,4)
  path('M17 175L154 64M40 184L176 75',null,paper,2.7)
  for(let i=0;i<22;i++){
    const x=16+i*6.4,y=178-i*5.2
    paint(g,polygon([[x,y],[x+3,y-2],[x+25,y+8],[x+23,y+10]]),'#cd9f62')
  }
  // Ascensor cabin. The long windows follow the stepped interior.
  g.save()
  g.translate(56,130)
  path('M0 -36L42 -30L42 7L-1 2Z',red,ink,3.7)
  path('M42 -30L76 -55V-20L42 7Z','#ae3128',ink,3.7)
  path('M-3 -36L28 -62L79 -56L43 -29Z',paper,ink,3.4)
  path('M1 -30L40 -25L40 -5L1 -10Z',paper,null)
  for(let i=0;i<3;i++){
    const x=4+12*i,y=-27+i*1.6
    paint(g,polygon([[x,y],[x+9,y+1.2],[x+9,y+15],[x,y+14]]),ink)
    paint(g,polygon([[x,y],[x+5,y+1],[x,y+11]]),'#4397a5')
    const v=46+10*i,u=-28-i*7.6
    paint(g,polygon([[v,u],[v+7,u-5.5],[v+7,u+10],[v,u+16]]),ink,paper,1)
  }
  path('M0 2L42 8L44 14L-1 8Z',ink)
  circle(g,20,-3,2.3,sun)
  g.restore()
  house(g,dusk,116,130,47,44,10,red,1)
}


function steamer(g,t){
  const u=Math.min(t.w/880,t.h/604)*(t.small?.76:1)
  g.save()
  g.translate(t.w*(t.small?.934:.92),t.h*(t.small?.055:.081))
  g.scale(u,u)
  g.rotate(.16)
  const draw=(d,c,k=ink,w=1.6)=>paint(g,d,c,k,w)
  draw('M-39 -14L-17 -15L-14 -9L30 -8L45 -12L33 4L-34 4Z',ink,paper,3)
  draw('M-35 -2L36 -2L33 3H-33Z',red,null)
  draw('M-36 -15V-22H-14V-18H-23V-15Z',paper)
  draw('M-32 -23V-29H-26V-23Z',red)
  draw('M-9 -9V-20M14 -10V-20M-11 -19H-4M12 -19H20',null,paper,1.5)
  for(let i=0;i<5;i++){
    const x=-13+i*8
    g.fillStyle=i%2?red:sun;g.fillRect(x,-15,7,6)
  }
  draw('M-43 6H14M27 6H39M-30 11H-17M-3 11H28M-12 16H4',null,'#8adfd5',2)
  g.restore()
}

function lettering(g,t,box){
  const {w,h,unit,plot,small}=t
  if(w<373||h<194)return
  const k=Math.max(.6,unit)
  const hill=(p,text,angle)=>{
    const [x,y]=plot(...p)
    const size=16*k
    const font='italic 700 '+size+'px Georgia, serif'
    g.font=font
    const a=g.measureText(text).width/2
    if(x<a+w*.04||x>w*.96-a||y<h*.04+size||y>h*.96-size)return
    if(x-a<w*.434&&y<h*.439)return
    if(x+a>w*.784&&y+size>h*.673)return
    if(x+a>w*.844&&y-size<h*.163)return
    if(Math.abs(x-box.X)<box.a+a+7&&Math.abs(y-box.Y)<box.b+size*1.7)return
    for(const m of t.marks)if(Math.abs(x-m.x)<a+t.r*1.5&&Math.abs(y-m.y)<t.r*1.5+size)return
    for(const [u,v] of t.track)if(Math.abs(x-u)<a+size*.53&&Math.abs(y-v)<size*1.71)return
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    const col='#243d53'
    g.globalAlpha=.86
    g.letterSpacing=(2.1*k)+'px'
    label(g,'CERRO',0,-size*.72,'800 '+size*.6+'px '+sans,col,'center',4.1*k)
    g.letterSpacing='.2px'
    label(g,text,0,size*.22,font,col,'center',4.5*k)
    g.restore()
  }
  if(!small)hill(t.line===1?[-61,-111]:[-50,-133],'Alegre',-.22)
  hill([176,-306],'Concepción',.12)
  hill([647,120],'Bellavista',-.22)
  if(!small)hill([69,536],'Cárcel',.1)
}

let fibre
function patina(g,t){
  if(!fibre){
    fibre=plate(257,239)
    const c=fibre.getContext('2d')
    const pixels=c.createImageData(fibre.width,fibre.height)
    const rng=random(64790)
    for(let p=0;p<pixels.data.length;p+=4){
      const v=rng(),paper=v>.48
      pixels.data[p]=paper?255:100
      pixels.data[p+1]=paper?248:58
      pixels.data[p+2]=paper?240:20
      pixels.data[p+3]=Math.abs(v-.48)*39
    }
    c.putImageData(pixels,0,0)
    for(let i=0;i<142;i++){
      const x=rng()*257,y=rng()*239
      c.fillStyle=rng()<.5?'#66260f22':'#fffef77a'
      c.fillRect(x,y,.33+rng()*1.92,.41+rng())
    }
  }
  g.fillStyle=g.createPattern(fibre,'repeat')
  g.fillRect(0,0,t.w,t.h)
}


function masthead(g){
  const letters={
    V:[25,'M0 0H10L13 28L16 0H25L20 40H5Z'],
    A:[26,'M5 0H21L26 40H16L15.5 33H10.5L10 40H0ZM11 25H15L13 8Z'],
    L:[19,'M0 0H10V31H19V40H0Z'],
    P:[25,'M0 0H19L25 6V20L20 25H10V40H0ZM10 7V17H15V7Z'],
    R:[26,'M0 0H20L25 5V17L20 21L25 24V36L26 40H16L15 36V25H10V40H0ZM10 7V17H15V7Z'],
    Í:[10,'M0 0H10V40H0ZM0 -2L5 -11H16L8 -2Z'],
    S:[25,'M0 5L5 0H20L25 5V14H15V7H10V14L25 24V35L20 40H5L0 35V26H10V33H15V27L0 17Z'],
    O:[26,'M0 5L5 0H21L26 5V35L21 40H5L0 35ZM10 7V33H16V7Z']
  }
  const p=new Path2D()
  let x=0
  for(const char of 'VALPARAÍSO'){
    const [w,d]=letters[char]
    p.addPath(new Path2D(d),new DOMMatrix().translate(x,0))
    x+=w+2.1
    if(char==='P')x-=2.55
    if(char==='V')x-=3.2
  }
  g.scale(276/(x-2.1),1)
  g.translate(-(x-2.1)/2,-19)
  g.save()
  g.translate(-1.2,4)
  g.strokeStyle=paper
  g.lineWidth=10
  g.stroke(p)
  g.fillStyle=red
  g.fill(p,'evenodd')
  g.lineWidth=2
  g.strokeStyle=red
  g.stroke(p)
  g.restore()
  g.strokeStyle=paper
  g.lineWidth=3.4
  g.stroke(p)
  g.fillStyle=ink
  g.fill(p,'evenodd')
}

// Condensed numerals retain identical bowls and widths on mobile.
const numerals=[
  'M0 2L2 0H9L11 2V16L9 18H2L0 16ZM4 3.5V14.5H7V3.5Z',
  'M0 2L4 0H8V18H3V5.6H0Z',
  'M0 2L2 0H9L11 2V8L4 14.2H11V18H0V12L7 6V3.5H4V7H0Z',
  'M0 2L2 0H9L11 2V7L9 9L11 10V16L9 18H2L0 16V12H4V14.5H7V10.5H4V7.5H7V3.5H4V6H0Z',
  'M4 0H10V11H12V14H10V18H6V14H0V10ZM6 4L3 11H6Z',
  'M0 0H11V3.5H4V7L6 6H9L11 8V16L9 18H2L0 16V12H4V14.5H7V9.5H4V11H0Z',
  'M0 2L2 0H9L11 2V5H7V3.5H4V7L6 6H9L11 8V16L9 18H2L0 16ZM4 9.5V14.5H7V9.5Z',
  'M0 0H11V4L6 18H1L7 4H0Z',
  'M0 2L2 0H9L11 2V7L9 9L11 10.5V16L9 18H2L0 16V10.5L2 9L0 7ZM4 3V7H7V3ZM4 10.5V15H7V10.5Z',
  'M0 2L2 0H9L11 2V16L9 18H2L0 16V13H4V14.5H7V11L5 12H2L0 10ZM4 3.5V8.5H7V3.5Z'
]
let numbers
function number(g,n){
  if(!numbers)numbers=numerals.map(d=>new Path2D(d))
  const parts=String(n).split('')
  const width=d=>d==='1'?8:d==='4'?12:11
  const total=parts.reduce((w,d)=>w+width(d)+2,-2)
  g.fillStyle=ink
  g.transform(1,0,-.092,1,0,0)
  if(total>12)g.scale(18/total,.95)
  g.translate(-total/2,-9)
  for(const d of parts){
    g.fill(numbers[d],'evenodd')
    g.translate(width(d)+2,0)
  }
}
