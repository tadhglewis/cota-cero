import {styles} from './skin.js'
import {formStyles} from './form.js'
import {targetStyles} from './target.js'
import {title} from './base.js'
import {select,selectStyles,fitCourseName} from './select.js'
import {survey} from './survey.js'
import {settings,controls,credits,pause,kits,bindings,withdraw} from './options.js'
import {optionStyles} from './optionStyles.js'
import {hud,instrumentPanel} from './hud.js'
import {hudStyles} from './hudStyle.js'
import {results,finish} from './finish.js'
import {finishStyles} from './finishStyle.js'
import {replay,filmHud,filmStyles} from './film.js'

const pages={title,kits,select,settings,controls,credits,pause,bindings,withdraw,ride:hud,runout:finish,results,replay}
export function createUI(m,action){
  const css=document.createElement('style')
  css.textContent=styles+formStyles+selectStyles+optionStyles+hudStyles+finishStyles+filmStyles+targetStyles
  document.head.append(css)
  const root=document.createElement('div')
  root.id='interface'
  document.body.append(root)
  let items=[],active=0,panel=null,orbit
  const all=selector=>Array.from(root.querySelectorAll(selector))
  function focus(index,scroll=true){
    if(!items.length)return
    active=(index+items.length)%items.length
    for(const [i,el] of items.entries())el.classList.toggle('active',i===active)
    if(m.screen==='select'){
      const hint=root.querySelector('[data-adjust]')
      const choice=items[active].closest('[data-choice]')
      if(hint)hint.textContent=choice?.querySelector('label')?.textContent||choice?.getAttribute('aria-label')||hint.dataset.adjust
    }
    if(scroll)items[active].closest('.choice')?.scrollIntoView({block:'nearest'})
    if(scroll)items[active].scrollIntoView({block:'nearest',inline:'nearest'})
  }
  root.addEventListener('pointerdown',e=>{
    const el=e.target
    if(el.id==='transport'){
      m.film.seeking=true
      el.setPointerCapture(e.pointerId)
    }
    if(el.matches('[data-orbit]')){
      el.setPointerCapture(e.pointerId)
      orbit={x:e.clientX,angle:m.orbit,id:e.pointerId}
    }
  })
  root.addEventListener('pointermove',e=>{
    if(e.pointerId!==orbit?.id||m.screen!=='kits')return
    m.orbit=orbit.angle+(e.clientX-orbit.x)*7/innerWidth
    m.spin=false
    action('rotate')
  })
  root.addEventListener('lostpointercapture',e=>{
    if(m.film&&e.target.id==='transport')m.film.seeking=false
    orbit=null
  })
  root.addEventListener('input',e=>{
    if(e.target.id==='transport')action('scrub',e.target.value)
  })
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]')
    if(el&&!el.disabled){
      el.blur?.()
      action(el.dataset.action)
    }
  })
  // Tab can reach header shortcuts outside the pad's menu order, e.g.
  // Back, just before Day / Dusk. Confirm the focused button there.
  root.addEventListener('keydown',e=>{
    if(m.capture||e.defaultPrevented||!e.target.matches('.top button[data-action]'))return
    if(e.key==='ArrowDown'||e.key==='ArrowUp')e.target.blur()
    else if(!items.includes(e.target)&&(e.key==='Enter'||e.key===' '))e.stopPropagation()
  })
  root.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||m.capture)return
    const item=e.target.closest('[data-nav]')||e.target.closest('.choice')?.querySelector('[data-nav]')
    const i=items.indexOf(item)
    if(i>=0&&active!==i)focus(i,false)
  })
  root.addEventListener('focusin',e=>{
    const i=items.indexOf(e.target)
    if(i>=0)focus(i)
  })
  const selected=()=>items[active]?.dataset.action
  function draw(keep=false){
    const {screen}=m
    const prev=typeof keep==='string'?keep:keep?selected():null
    const scroll=keep?all('[data-scroll]').map(n=>n.scrollTop):[]
    const prevKey=keep?document.activeElement?.dataset.action:null
    panel=null
    if(m.film)m.film.seeking=false
    document.documentElement.lang=m.settings.locale==='zh'?'zh-Hant':'en'
    root.dataset.screen=screen
    root.dataset.light=m.settings.light||'day'
    const show=m.hud||!['ride','runout','replay'].includes(screen)
    root.innerHTML=show?pages[screen](m):''
    if(screen==='select'){
      fitCourseName(root)
      survey(root.querySelector('#survey'),m,i=>action('pick.'+i))
    }
    if(screen==='results'&&!keep)root.querySelector('.personal')?.scrollIntoView({block:'nearest'})
    if(m.capture)for(const el of all('.info-panel>:not([data-scroll]),[data-scroll]>:not(.listen),header'))el.inert=true
    items=all('[data-nav],.tools button').filter(n=>n.offsetWidth&&!n.disabled)
    // Start with a main menu action rather than a toolbar icon.
    const initial={title:'practice',kits:'kit.'+m.settings.kit,pause:'resume',withdraw:'resume'}
    const primary=initial[screen]||root.querySelector('.primary')?.dataset.action||root.querySelector('[data-nav]')?.dataset.action
    if(screen==='settings'||screen==='bindings')items=all('[data-nav]')
    const target=prev||(['settings','bindings'].includes(screen)?null:primary)
    focus(Math.max(0,items.findIndex(b=>b.dataset.action===target)),false)
    all('[data-scroll]').forEach((n,i)=>{if(scroll[i])n.scrollTop=scroll[i]})
    if(prevKey)items.find(b=>b.dataset.action===prevKey)?.focus({preventScroll:true})
    if(show&&screen==='ride')panel=instrumentPanel(root,m)
    if(show&&screen==='replay')panel=filmHud(root,m)
  }
  function navigate(name){
    const cycle=name==='next'||name==='previous'
    const dir=name==='up'||name==='left'||name==='previous'?-1:1
    if(name==='right'||name==='left'||cycle){
      if(m.screen==='bindings')return false
      const k=items[active]?.closest('[data-choice]')?.dataset.choice
      if(k)return action((dir>0?'more.':'less.')+k)
      if(m.screen==='kits'){
        m.orbit+=dir*.36
        m.spin=false
        return action('rotate')
      }
      if(m.screen==='select'){
        const option=root.querySelector('.course-title')?'course':'section'
        return action((dir>0?'more.':'less.')+option)
      }
      if(m.screen==='results'){
        const both=root.querySelector('.report-tabs')?.offsetWidth&&!m.board.result.partial
        if(!cycle&&!both&&!selected()?.startsWith('tab.'))return focus(active+dir)
        const tabs=both?['field','splits','sectors']:['splits','sectors']
        const here=Math.max(0,tabs.indexOf(m.tab))
        return action('tab.'+tabs[(here+dir+tabs.length)%tabs.length])
      }
    }
    if(m.screen==='controls'||m.screen==='credits'||m.screen==='results'){
      if(name==='up'||name==='down'){
        const el=m.screen==='results'?all('[data-scroll]').find(e=>e.offsetWidth&&e.scrollHeight>e.clientHeight):root.querySelector('[data-scroll]')
        if(el){
          const old=el.scrollTop
          el.scrollTop+=dir*el.clientHeight*.45
          if(old!==el.scrollTop)return true
        }
      }
    }
    focus(active+dir)
    return true
  }
  return {root,draw,selected,navigate,tick:b=>panel?.(b)}
}
