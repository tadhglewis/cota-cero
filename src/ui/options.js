import {tr,icon,button,band,nameOf,kitName,jersey,menuItem,navigation,lightName,lightLabel,lightIcon} from './base.js'
import {cameraChoice,choose,ghostChoice,primary,actionButton} from './form.js'
import {dailyName} from './target.js'
import {KITS} from '../bike/kit.js'
import {COURSES} from '../route.js'
import {clock} from '../series.js'
import {DEFAULT_MAP,label} from '../bindings.js'
import {modeName} from './hud.js'

const terms={
  pedal:['Pedal','踩踏'],left:['Steer left','向左轉'],right:['Steer right','向右轉'],
  front:['Front brake','前煞車'],rear:['Rear brake','後煞車'],pump:['Pump / release to hop','蓄力／放開跳躍'],
  leanBack:['Lean back','重心後移'],leanForward:['Tuck forward','重心前移'],
  tailwhip:['Tailwhip','甩尾'],nohand:['No-hander','放開雙手'],camera:['Camera','鏡頭'],
  guide:['Line guide','路線提示'],retry:['Retry section','重來本段'],restart:['Restart at hut','回到起點'],
  previous:['Previous gate','上一段'],next:['Next gate','下一段'],
  mute:['Mute','靜音'],pause:['Pause','暫停']
}
const devices={keys:['Keyboard','鍵盤'],pad:['Gamepad','手把'],mouse:['Mouse','滑鼠']}
const term=(m,k)=>tr(m,...terms[k])
const device=(m,d)=>tr(m,...devices[d])
const done=m=>primary('back',tr(m,'Done','完成'),'check')
function panel(m,title,inside,bar=done(m),cls=''){
  return `<section class="page info-page ${cls}">${band(m,title)}
    <div class="info-panel"><div data-scroll>${inside}</div>
    <div class="panel-actions">${bar}</div></div>
    <footer>${navigation(m)}</footer></section>`
}
export function pause(m){
  const b=m.ride.b,practice=m.mode==='practice'
  return `<section class="page pause-page">
    ${band(m,modeName(m),true)}
    <div class="paused">
      <small>${nameOf(m,COURSES[m.line].sections[m.ride.section])}　${clock(b.time)}</small>
      <h2>${tr(m,'Paused','暫停')}</h2>
      <nav class="menu">
        ${menuItem('resume',tr(m,'Resume','繼續'),'go')}
        ${practice?menuItem('retry',tr(m,'Retry section','重來本段'),'reset')+menuItem('restart',tr(m,'From the top','回到起點'),'top'):''}
        ${menuItem('controls',tr(m,'How to ride','操作教學'),'head')}
        ${menuItem('settings',tr(m,'Settings','設定'),'sliders')}
        ${menuItem('leave',practice?tr(m,'Course map','賽道地圖'):tr(m,'Withdraw','放棄比賽'),'map')}
      </nav>
    </div>
    <footer>${navigation(m)}</footer>
  </section>`
}
export function withdraw(m){
  return `<section class="page withdraw-page">${band(m,tr(m,'Race day','正式比賽'))}
    <div class="decision">
      <h2>${tr(m,'Withdraw?','放棄比賽？')}</h2>
      <p>${tr(m,'Leaving ends your entry. You’ll need a new warm-up before the next final.','離開即結束本次比賽。再次參加決賽前，必須重新完成熱身。')}</p>
      <div>${primary('resume',tr(m,'Keep riding','繼續比賽'),'go')}${actionButton('quit',tr(m,'Withdraw','放棄比賽'))}</div>
    </div><footer>${navigation(m)}</footer></section>`
}
export function kits(m){
  return `<section class="page kit-page">
    ${band(m,tr(m,'Rider kit','車手裝備'))}
    <div data-orbit></div>
    <div class="kit-options"><small>${tr(m,'Rider','車手')}　/　17</small>
      <h2>${kitName(m,m.settings.kit)}</h2>
      <div class="kit-picker">${KITS.map((k,i)=>button('kit.'+i,jersey(i),'','kit-preview '+(i===m.settings.kit?'chosen':''),'aria-label="'+kitName(m,i)+'" data-nav')).join('')}</div>
      <p>${icon('spin')}${m.touch?tr(m,'Drag to rotate','滑動旋轉'):tr(m,'Drag or use ← → to rotate','拖曳或使用 ← → 旋轉')}</p>
      ${done(m)}</div>
    <footer>${navigation(m)}</footer>
    </section>`
}
export function settings(m){
  const s=m.settings
  const percent=k=>Math.round(s[k]*100)+'%'
  const enabled=k=>s[k]?tr(m,'On','開啟'):tr(m,'Off','關閉')
  const quality=tr(m,...{low:['Low','低'],balanced:['Balanced','平衡'],high:['High','高']}[s.quality])
  const row=(k,en,zh,value=enabled(k))=>choose(m,k,tr(m,en,zh),value)
  return panel(m,tr(m,'Settings','設定'),
    `<div class="options">
      <article><h3>${tr(m,'On the bike','騎乘')}</h3>
      ${row('assist','Steering assist','轉向輔助',percent('assist'))}
      ${row('plan','Line & brake guide','路線及煞車提示',s.guide?
        s.attack?tr(m,'Attack','進攻路線'):tr(m,'Standard','標準路線'):tr(m,'Off','關閉'))}
      ${ghostChoice(m)}
      ${cameraChoice(m)}
      ${row('distortion','Lens distortion','廣角變形',percent('distortion'))}
      ${row('shake','Vibration','鏡頭震動')}
      </article>
      <article><h3>${tr(m,'Game','遊戲')}</h3>
      ${choose(m,'light',lightLabel(m),lightName(m),lightIcon(s.light))}
      ${row('locale','Language','語言',tr(m,'English','繁體中文'))}
      ${row('quality','Graphics','畫質',quality)}
      ${row('touch','Always show touch','總是顯示觸控鍵')}
      ${row('sound','Audio','音效')}
      ${row('volume','Volume','音量',percent('volume'))}
      ${row('music','Music','音樂')}
      </article>
    </div>`,actionButton('bindings',tr(m,'Customize controls','自訂操作'),'sliders')+done(m))
}
export function controls(m){
  const rows=['pedal','front','rear','pump','camera','guide','retry','restart','previous','next','nohand','tailwhip','mute']
  const k=(d,n)=>`<kbd>${label(m,d,n)}</kbd>`
  const row=(a,b,c)=>`<div><span>${a}</span><span>${b}</span><span>${c}</span></div>`
  const line=(title,text)=>`<h3>${title}</h3><p>${text}</p>`
  const tips=`<article class="tips">
    ${line(tr(m,'The racing line','最佳路線'),
      tr(m,'Follow the cyan arrows. Yellow warns of a turn. Brake on red, then let go as it clears. Tap the rear brake to slide. A smaller arrow shows the next turn. Ramp signs show takeoff speeds. Choose Attack in Settings for stair jumps, inside kerbs and the high wall line.','跟隨青色箭頭。黃色預告彎道，變紅時煞車，紅色消失後放開。輕點後煞車幫助甩尾。連續彎道中，小箭頭會預告下一彎。跳台符號會顯示建議的起跳速度。選擇進攻路線可查看飛越階梯、切入內彎與上牆的走線。'))}
    ${line(tr(m,'Stairs & jumps','階梯與跳台'),
      tr(m,'Lean back to skim the steps. Hold pump to load the suspension, then release just before a lip to jump. Keep your speed over the bus and the rooftops. Tricks are for the crowd.','重心後移可減少階梯震動。按住蓄力，接近跳台邊緣時放開起跳。跨越公車或屋頂前保持速度。空中特技能讓觀眾歡呼。'))}
    ${line(tr(m,'Touch & mouse','觸控與滑鼠'),
      tr(m,'Slide the left thumb to steer. Pedal and brake with the right. Use the camera button for a steadier view. With a mouse, hold the left button to pedal and drag to steer or shift weight. Right brakes, middle pumps.','左手滑動轉向，右手踩踏與煞車。點選鏡頭按鈕切換至較穩定的視角。使用滑鼠時，按住左鍵踩踏並拖曳轉向或移動重心，右鍵煞車，中鍵蓄力。'))}
    ${line(tr(m,'Racing the clock','挑戰時間'),
      tr(m,'Use the arrows by the hill name to change courses. Practice from any gate, or race one warm-up and a final. The clock runs through crashes. A full run can earn medals and save a ghost for that hill. Green splits mean ahead, red means behind. In practice, tap Sector at a split to try that stretch again. Your best sector time counts as soon as you cross its gate.','用山名旁的箭頭切換賽道。自由練習可由任一計時門出發，正式比賽包含一次熱身與一次決賽。摔車時時間照算。完成全程可贏得獎牌並記錄該賽道的個人最佳幽靈。綠色代表領先，紅色代表落後。練習時，通過計時門就會記錄單段最佳成績。點選「單段」即可重跑該段。'))}
    ${line(dailyName(m),
      tr(m,'Every full run counts in practice, warm-up and the final, day or dusk. Each hill gets a new time at midnight in Valparaíso. Select the target on the map screen to race its ghost.','練習、熱身和決賽只要跑完全程都算，不分白天或黃昏。各賽道的目標時間於瓦爾帕萊索當地午夜更新。點選賽道地圖上的每日目標就能挑戰該幽靈車手。'))}
  </article>`
  const table=`<article class="control-table">
    ${row(tr(m,'Action','動作'),device(m,'keys'),device(m,'pad'))}
    ${row(tr(m,'Steer','轉向'),k('keys','left')+' '+k('keys','right'),tr(m,'Left stick','左搖桿'))}
    ${row(tr(m,'Lean back / tuck','重心後移／前傾'),k('keys','leanBack')+' '+k('keys','leanForward'),tr(m,'Stick ↓ ↑','搖桿 ↓ ↑'))}
    ${rows.map(n=>row(term(m,n),k('keys',n),k('pad',n))).join('')}
    ${row(term(m,'pause'),'<kbd>Esc</kbd> '+k('keys','pause'),'<kbd>Menu</kbd>')}
  </article>`
  return panel(m,tr(m,'How to ride','操作教學'),`<div class="options">${m.touch?tips+table:table+tips}</div>`,
    actionButton('bindings',tr(m,'Customize','自訂操作'),'sliders')+(m.stack.includes('pause')?done(m):primary('learn',tr(m,'Bike check','試車'),'ride')))
}

export function bindings(m){
  const d=m.mapDevice||'keys',wait=m.capture
  const tabs=Object.keys(DEFAULT_MAP).map(id=>button('device.'+id,device(m,id),'',d===id?'current':'')).join('')
  const entries=Object.keys(DEFAULT_MAP[d]).map(k=>{
    const changing=wait?.name===k
    const cls=changing?'pending':m.changed?.includes(k)?'altered':''
    const text=changing?'…':label(m,d,k)
    return `<button class="${cls}" data-action="assign.${k}" data-nav><span>${term(m,k)}</span><kbd>${text}</kbd></button>`
  }).join('')
  const help=d==='mouse'?tr(m,'Select an action to cycle through buttons. Hold a button and drag to steer.','點選動作可輪流切換按鍵。按住按鍵並拖曳滑鼠即可轉向。'):
    d==='pad'?tr(m,'Select a control, then press a button. Menu pauses. The left stick steers.','選擇動作再按下按鈕。Menu 暫停，左搖桿轉向。'):
    tr(m,'Select an action, then press a key. Conflicting controls swap. Arrow keys stay available.','選擇動作後按下按鍵。重複的按鍵會互換，方向鍵保留原有功能。')
  const prompt=wait?`<div class="listen"><h3>${term(m,wait.name)}</h3>
    <p>${wait.invalid?tr(m,'Reserved key. Try another.','這是保留鍵，請改用其他按鍵。'):d==='pad'?tr(m,'Press a button','按下手把按鈕'):tr(m,'Press a key','請按鍵')}</p>
    ${button('cancel',tr(m,'Cancel','取消'),'close','action-button')}</div>`:''
  return panel(m,tr(m,'Controls','自訂操作'),
    `<div class="devices">${tabs}</div><p class="map-hint">${help}</p>
    <div class="mapping">${entries}</div>${prompt}`,
    actionButton('defaults',tr(m,'Restore defaults','恢復預設'),'reset')+primary('back',tr(m,'Done','完成'),'check'),'binding-page')
}
export function credits(m){
  return panel(m,tr(m,'Credits','製作名單'),`
    <div class="credits">
      <h2>Cota Cero</h2>
      <p>${tr(m,'Ride from the ridge of Cerro Cárcel to the fountain in Plaza Aníbal Pinto, or down the stairs of Cerro Alegre to Plaza Sotomayor.','從卡塞爾山山脊衝到安尼巴爾平托廣場的噴泉，或沿阿萊格雷山的階梯直下索托馬約爾廣場。')}</p>
      <h3>${tr(m,'Courses','賽道')}</h3>
      <p>${tr(m,'The streets and stairs follow the surveyed hills. Houses, gaps and riding features reconstruct parts of each descent. The event, riders, teams and signs are fictional.','街道及階梯依據實際地形資料繪製。房屋與賽道設施為重建，賽事、車手、車隊與廣告均為虛構。')}</p>
      <h3>${tr(m,'Map & terrain','地圖與地形')}</h3>
      <p>${tr(m,'Street and building data','街道與建物資料')} © OpenStreetMap contributors, Open Database License (ODbL).<br>
      openstreetmap.org/copyright<br>
      ${tr(m,'Elevation from Mapzen/AWS Terrain Tiles (SRTM and other public sources).','高程來自 Mapzen/AWS Terrain Tiles（SRTM 與其他公開來源）。')}</p>
      <h3>${tr(m,'Production','製作')}</h3>
      <p>${tr(m,'Built in three.js and WebGL 2. All murals, lettering, city models and sounds are generated in code.','以 three.js 及 WebGL 2 製作。壁畫、標誌字體、城市模型及音效皆由程式生成。')}</p>
    </div>`)
}
