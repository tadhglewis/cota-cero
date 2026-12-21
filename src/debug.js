import {DT,pilot} from './dynamics.js'
import {COURSES,bounds,height} from './route.js'
import {splitsFor} from './series.js'
import {clamp} from './math.js'
import {optics} from './camera.js'
import {clockAt} from './pace.js'
import {Ride} from './run.js'
import {transport} from './replay.js'

const views=['helmet','chase','scene','drone','track','director']
export function createDebug(m,{race,ui,scene,session,sound,probe,draw,reset,resize,visible}){
  const {open}=session
  function seek(t=0,line=m.line,cam=m.settings.camera,s=0,section=0){
    if(COURSES[line])m.line=+line
    const b=race.start('practice',section,{direct:true})
    m.cam=views.includes(cam)&&cam!=='director'?cam:'helmet'
    const until=Math.min(300,Number(t)||0)
    s=clamp(Number(s)||0,0,COURSES[b.line].finish)
    for(let i=0;i<DT**-1*300&&!b.finished&&(b.time<until||b.s<s);i++)m.ride.advance(pilot(b,m.pilot))
    m.split=splitsFor(m.ride.result(),m.previous).at(-1)
    if(m.screen!=='ride')open('ride')
    else {ui.draw();reset()}
    return b.s
  }
  function photo({light,s=0,t=0,line=m.line,cam='helmet',shot,section=0,mode='practice',view,crash,side=1,elapsed,runout=0}={}){
    if(COURSES[line])m.line=+line
    if(['day','dusk'].includes(light))m.settings.light=light
    const c=COURSES[m.line]
    if(cam==='director'){
      if(m.screen!=='replay'||!m.film||m.ride.line!==m.line)show('replay',{t,section})
      if(s)t=clockAt(m.ride.frames,s)
      transport(m,'scrub',t)
      draw(0)
      return scene.canvas
    }
    if(view==='air'&&!s)s=c.jumps.find(j=>j.kind==='bus')?.s+5||c.jumps.find(j=>!j.side).s+3
    if(view==='crash'&&!s)s=280
    if(view==='scrape'&&!s)s=104
    seek(t,line,cam,s,section)
    const b=m.ride.b
    m.mode=mode
    m.shot=shot
    if(view==='scrape'||view==='crash'&&side){
      const lane=bounds(b.line,b.s)
      b.side=side
      b.x=side===1?lane.right-.4:lane.left+.4
      b.y=height(b.line,b.s,b.x)
      const dt=elapsed??(view==='crash'?.52:.054)
      b.scrape=view==='crash'?0:Math.exp(-dt*7)
      b.contact={s:b.s-(view==='scrape'?dt*b.speed:0),speed:b.speed,x:b.x,y:b.y,side,hard:view==='crash',time:b.time-dt,pitch:b.pitch}
    }
    if(crash||view==='crash'){
      b.crash=typeof crash==='string'?crash:'wall'
      b.crashTime=elapsed??.52
      b.side=side
    }
    if(runout)m.runout=runout
    draw(0)
    return scene.canvas
  }
  function show(view,opts={}){
    const {s=0,t=0,cam=m.settings.camera,section=0,mode='practice'}=opts
    if(COURSES[opts.line])m.line=+opts.line
    const course=COURSES[m.line]
    m.stack=[]
    m.section=clamp(Math.floor(section||0),0,course.sections.length-1)
    m.mode=mode
    switch(view){
      case 'title':m.cam='scene';open('title');m.titleTime=t;break
      case 'race':m.mode='warmup';m.section=0;open('select');break
      case 'select':case 'map':open('select');break
      case 'settings':case 'controls':case 'bindings':case 'credits':case 'kits':
        m.cam='scene';m.stack=['title'];open(view);m.titleTime=t;break
      case 'runout':case 'results':case 'replay':{
        const b=race.start(mode,section,{direct:true})
        m.cam=cam
        const best=new Ride(m.line)
        best.simulate(260,{pace:.94})
        m.previous={time:best.b.time,splits:best.b.splits,sectors:best.b.splits.map((t,i)=>t-(best.b.splits[i-1]||0))}
        for(let i=0;i<260/DT&&!b.finished;i++)race.tick(pilot(b,m.pilot))
        m.runout=view==='runout'?t||.76:2
        open(view)
        if(view==='replay'){
          m.film.time=clamp(t,0,m.film.duration)
          if(opts.manual&&!['director','scene'].includes(cam))m.film.view=cam
        }
        break
      }
      case 'countdown':case 'intro':case 'ready':
        race.start(mode,section,{teach:view==='intro'})
        if(view!=='intro'){
          race.introDone()
          m.count=Math.round(clamp(3-t,.01,3)/DT)
          m.ride.b.countdown=m.count*DT
          m.phase='lights'
        }else m.phase='intro'
        m.cam=cam;open('ride');break
      case 'pause':case 'withdraw':
        seek(t,m.line,cam,s||215,section)
        m.mode=mode;open(view);break
      default:photo({...opts,view});return
    }
    draw(0)
  }
  function init(params){
    for(const k of Object.keys(optics))if(params.has(k))optics[k]=+params.get(k)
    const get=k=>params.get(k)
    const requested=get('view')||(m.auto||['s','t','cam','section'].some(k=>params.has(k))?'ride':'title')
    const cam=views.includes(get('cam'))?get('cam'):m.settings.camera
    const mode=['warmup','race'].includes(get('mode'))?get('mode'):'practice'
    show(requested,{cam,mode,elapsed:params.has('elapsed')?+get('elapsed'):undefined,side:params.has('side')?+get('side'):1,manual:params.has('cam'),section:+get('section'),s:+get('s'),t:+get('t')})
    if(requested==='results'&&['splits','sectors'].includes(get('tab')))session.action('tab.'+get('tab'))
  }
  return {init,show,seek,photo,action:session.action,audio:sound.debug,
    optics(v){if(v){Object.assign(optics,v);draw(0)}return {...optics}},
    state:visible,model:()=>m,freeze(v=true){m.frozen=v;reset()},auto(v=true){m.auto=v;m.clean=false},
    cam(v){m.cam=v;draw(0)},info:()=>scene.renderer.info.render,memory:scene.memory,
    benchmark(){seek();m.frozen=false;m.auto=true;sound.unlock();sound.debug();probe.start()},report:probe.report,
    quality(q){m.settings.quality=q;resize();draw(0)},
    step(n=1,u){
      m.clean=false
      for(let i=0;i<n&&!m.ride.b.finished;i++)race.tick(u||pilot(m.ride.b,m.pilot))
      if(m.phase==='runout')open('runout')
      draw(0)
      return m.ride.b.s
    },
    scrub(t){transport(m,'scrub',t);draw(0)}
  }
}
