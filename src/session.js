import {validDate} from './daily.js'
import {Ride} from './run.js'
import {COURSES} from './route.js'
import {readSave} from './storage.js'
import {adjust} from './ui/form.js'
import {createReplay,transport} from './replay.js'
import {editBinding} from './bindings.js'
import {clamp} from './math.js'
import {createPacer} from './pace.js'

export function model(params,coarse=false){
  const data=readSave(undefined,coarse?'balanced':'high')
  const {settings:s}=data
  const get=k=>params.get(k),yes=k=>get(k)==='1'
  for(const [key,list] of Object.entries({
    light:['day','dusk'],quality:['low','balanced','high'],camera:['helmet','chase'],ghost:['off','best','daily','rival1','rival2','rival3']
  })){
    const value=get(key==='camera'?'cam':key)
    if(list.includes(value))s[key]=value
  }
  if(params.has('lang'))s.locale=get('lang')==='zh'?'zh':'en'
  for(const k of ['guide','attack','sound','music','shake','touch','intro'])if(params.has(k))s[k]=yes(k)
  for(const k of ['volume','distortion','assist'])if(params.has(k)&&Number.isFinite(+get(k)))s[k]=clamp(+get(k))
  if(params.has('kit'))s.kit=clamp(Math.trunc(+get('kit'))||0,0,2)
  const line=clamp(Math.trunc(+get('line'))||0,0,COURSES.length-1)
  return {...data,date:validDate(get('date'))?get('date'):null,screen:'',coarse,device:coarse?'touch':'keyboard',
    get touch(){return s.touch||this.device==='touch'||this.coarse&&this.device!=='gamepad'},
    stack:[],line,pacer:createPacer(),pace:null,mode:'practice',section:0,ride:new Ride(line),
    cam:s.camera,film:null,tab:'field',orbit:-.82,spin:false,titleTime:0,hud:get('hud')!=='0',
    auto:yes('autopilot'),pilot:{fast:yes('fast')},frozen:yes('freeze'),
    testing:['date','view','autopilot','freeze','s','t','kit','ghost','touch','benchmark'].some(k=>params.has(k))}
}

export function session(m,{ui,race,sound,resize,redraw,reset,prepare}){
  const s=m.settings
  const persist=race.persist
  function open(name,keep=false){
    m.screen=name
    if(name==='ride')m.pace=m.pacer.attach(m)
    if(name==='replay'&&!m.film)m.film=createReplay(m.ride)
    if(name==='kits'){m.orbit=-.82;m.spin=true}
    if(name==='title'){m.cam='scene';m.titleTime=0}
    if(name==='select')m.cam='scene'
    if(name==='results'&&!keep)m.tab=m.board.result.partial?'splits':'field'
    ui.draw(keep)
    reset()
  }
  function enter(name){
    m.stack.push(m.screen)
    open(name)
  }
  function title(keep){
    m.stack=[]
    m.pace=m.board=m.film=m.warmup=null
    m.auto=false
    m.section=0
    m.mode='practice'
    open('title',keep)
  }
  function select(mode){
    if(mode!=='practice')m.section=0
    m.auto=false
    m.mode=mode
    m.stack=[]
    m.pace=m.board=m.film=m.warmup=null
    open('select')
  }
  function begin(teach=false){
    if(prepare?.(m.line,()=>begin(teach)))return
    m.auto=false
    m.stack=[]
    m.locked=0
    race.start(teach?'practice':m.mode,teach?0:m.section,{teach})
    open('ride')
  }
  function returnToResults(){
    m.cam=s.camera
    m.film=null
    open('results')
  }
  function back(){
    const {screen}=m
    if(screen==='ride')return open('pause')
    if(screen==='runout'||screen==='replay')return returnToResults()
    if(screen==='pause')return open('ride')
    if(screen==='withdraw')return open('pause','leave')
    if(screen==='results'||screen==='select')return title(m.mode==='practice'?'practice':'competition')
    if(screen==='title')return
    const parent=m.stack.pop()||'title'
    open(parent,parent==='title'&&screen==='controls'?'controls':false)
  }
  function restart(key){
    m.locked=0
    if(!race.restart(key)){
      m.locked=m.ride.b.time+1.44
      return
    }
    m.stack=[]
    open('ride')
  }
  function change(k,dir){
    if(!adjust(m,k,dir))return
    // Selecting a hill only changes the survey. Keep the current scene and
    // rider together until race.start creates a run on the selected hill.
    if(k==='course'){
      m.pace=null
      sound.play('select')
      return ui.draw(true)
    }
    if(k==='camera'&&m.cam!=='scene'){
      m.cam=s.camera
      m.cameraTime=m.ride.b.time+1.03
    }
    if(k==='quality')resize()
    if(k==='ghost'&&(m.screen==='ride'||m.stack.includes('pause')))m.pace=m.pacer.attach(m)
    if(k!=='section')persist()
    if(k!=='guide'||m.screen!=='ride')ui.draw(true)
    redraw()
  }
  function action(command,arg){
    if(!command)return
    const [key,part]=command.split('.')
    const value=arg??part
    const {screen}=m
    if(screen==='bindings'&&editBinding(m,key,value,{open,persist,ui,sound}))return
    if(key==='mute'){
      if(!s.volume){s.volume=.65;s.sound=false}
      return change('sound',1)
    }
    if(key==='language')return change('locale',1)
    if(key==='back')return back()
    if(screen==='replay'){
      transport(m,key,value)
      return redraw()
    }
    if(screen==='ride'){
      if(['retry','restart','next','previous'].includes(key))return restart(key)
      if(key==='pause')return open('pause')
      if(key==='skip'||key==='confirm')return race.introDone()
      if(key==='camera'||key==='guide')return change(key,1)
      return
    }
    if(screen==='runout'){
      if(key==='retry'||key==='restart')return restart(key)
      return returnToResults()
    }
    if(key==='pause')return back()
    if(key==='rotate')return redraw()
    if(key==='confirm')return action(ui.selected())
    if(['up','down','right','left'].includes(key))return ui.navigate(key)
    if(key==='more'||key==='less')return change(value,key==='more'?1:-1)
    if(key==='guide'||key==='camera')return change(key,1)
    if(['retry','restart','again'].includes(key)&&['pause','results'].includes(screen))return restart(key)
    if(key==='daily'&&screen==='select'){
      s.ghost=s.ghost==='daily'?'best':'daily'
      sound.play('select')
      persist()
      return ui.draw(true)
    }
    if(key==='pick'){
      if(screen!=='select'||m.mode!=='practice'||!COURSES[m.line].sections[+value])return
      m.section=+value
      return ui.draw('begin')
    }
    if(screen==='results'){
      if(key==='previous'||key==='next')return ui.navigate(key)
      if(key==='tab'){
        m.tab=value
        sound.play('select')
        return ui.draw(true)
      }
    }
    if(key==='kit'){
      s.kit=+value
      ui.draw(command)
      persist()
      return redraw()
    }
    if(!['retry','restart','next','previous'].includes(key))sound.play('select')
    switch(key){
      case 'practice':case 'select':return select('practice')
      case 'competition':return select('warmup')
      case 'learn':return begin(true)
      case 'begin':return begin()
      case 'drill':
        if(screen!=='results'||m.mode!=='practice')return
        m.section=+value
        return begin()
      case 'final':if(race.nextHeat())open('ride');return
      case 'title':return title()
      case 'controls':case 'credits':case 'kits':case 'settings':return enter(key)
      case 'bindings':
        m.changed=null
        m.mapDevice=m.device==='gamepad'?'pad':'keys'
        return enter(key)
      case 'resume':return open('ride')
      case 'leave':
        if(m.mode==='practice'){
          m.section=m.ride.section
          return select('practice')
        }
        return open('withdraw')
      case 'quit':return title('competition')
      case 'replay':return open('replay')
    }
  }
  return {action,open,enter,returnToResults,title,select}
}
