import {random} from '../math.js'
import {KITS} from '../bike/kit.js'

// Letterforms cut for the race poster. Counters leave the city visible.
const cut={
  C:[80,'M0 19Q0 0 20 0H61Q80 0 80 19V41H49V25L46 22H34L31 25V75L34 78H46L49 75V57H80V81Q80 100 61 100H20Q0 100 0 81Z'],
  O:[81,'M0 18Q0 0 20 0H61Q81 0 81 18V82Q81 100 61 100H20Q0 100 0 82ZM31 25V75L34 78H47L50 75V25L47 22H34Z'],
  T:[76,'M0 0H76V24H54V100H22V24H0Z'],
  A:[86,'M17 0H69L86 100H54L52 83H32L30 100H0ZM35 62H50L45 21H40Z'],
  E:[67,'M0 0H67V22H30V39H61V60H30V78H67V100H0Z'],
  R:[80,'M0 0H61Q80 0 80 18V43Q80 56 66 60Q79 62 79 74V100H48V72L44 68H31V100H0ZM31 22V46H44L49 41V25L46 22Z']
}
function row(text,y){
  let u=0,s=''
  for(const k of text){
    const [w,d]=cut[k]
    if(k==='A')u-=5
    s+=`<path transform="translate(${u})" d="${d}"/>`
    u+=w+6
  }
  return `<g transform="translate(0 ${y}) scale(${322/(u-6)} 1)">${s}</g>`
}
function poster(){
  const rng=random(731)
  let weather=''
  for(let k=0;k<824;k++){
    const x=rng()*380|0,y=rng()*250|0,w=(.36+rng()**7*5).toFixed(1)
    weather+='M'+x+' '+y+'l'+w+' -1 -1 1.3z'
  }
  const letters=row('COTA',0)+row('CERO',110)
  return `<svg class="wordmark" viewBox="0 0 390 247" aria-label="Cota Cero" role="img">
    <defs>
      <mask id="wear" maskUnits="userSpaceOnUse" x="-40" y="-20" width="460" height="310"><rect x="-40" y="-20" width="460" height="310" fill="white"/><path fill="black" opacity=".75" d="${weather}"/></mask>
      <g id="stencil" transform="translate(56 23) skewY(-4) skewX(-14)" fill-rule="evenodd">${letters}</g>
    </defs>
    <g mask="url(#wear)">
      <use href="#stencil" x="-5" y="12" fill="#081831" stroke="#081831" stroke-width="6" stroke-linejoin="round"/>
      <use href="#stencil" x="-3" y="7" fill="#ff4c30"/>
      <use href="#stencil" fill="#fff9ea"/>
    </g>
  </svg>`
}
export const titleArt=poster()
export const crest=`<svg viewBox="0 0 110 100" class="crest" aria-hidden="true">
  <g transform="translate(55 50) skewX(-8)" stroke="currentColor" stroke-width="13" fill="none">
    <path d="M34 26a43 43 0 1 1 0-52"/>
    <path d="M18 14a23 23 0 1 1 0-28"/>
    <path d="M5 -6h17v8h14v8h13" stroke-width="10"/>
  </g></svg>`
export const flag=`<svg viewBox="0 0 90 60" class="flag" aria-hidden="true"><path fill="#fff" d="M0 0h90v60H0z"/>
<path fill="#ff4031" d="M0 30h90v30H0z"/><path fill="#1456a3" d="M0 0h30v30H0z"/>
<path fill="#fff" d="m15 5 2.35 7.1h7.5l-6.08 4.4 2.36 7.08L15 19.16l-6.13 4.42 2.36-7.08-6.08-4.4h7.5z"/></svg>`

const paths={
  arrows:'M4 5l7 7-7 7M12 5l7 7-7 7',
  globe:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M2 12h20m-10-10q-9 10 0 20 9-10 0-20Z',
  podium:'M2 21V10h7v11m0-11V5h6v16m0-7h7v7H2Z',
  top:'M4 4h16M6 14l6-6 6 6M12 8v14',
  more:'M4 7h16M4 12h16M4 17h16',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  ghost:'M5 21V10a7 7 0 0 1 14 0v11l-3.5-3-3.5 3-3.5-3-3.5 3ZM10 10v2m4-2v2',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  spin:'M4 16c-3-2-2-5 2-6 4-1.6 10-1.6 14 .4 4 2 1 6-4 7M6 13l-2 4 5 1M12 4v9',
  head:'M4 19V11a8 8 0 0 1 16 0v4H9L6 19H4ZM10 19h10v-4M13 11h7M16 7l6-1',
  volume:'M4 9h4l5-4v14l-5-4H4zM16.5 9a5 5 0 0 1 0 6m2.8-9a9 9 0 0 1 0 12',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  settings:'M6 5h12l4 7-4 7H6l-4-7 4-7ZM12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  sliders:'M3 5h5m4 0h9M8 3v4h4V3H8ZM3 12h11m4 0h3m-7-2v4h4v-4ZM3 19h3m4 0h11M6 17v4h4v-4Z',
  back:'M20 12H4m7-7-7 7 7 7',
  next:'M8 4l8 8-8 8',
  prev:'M16 4l-8 8 8 8',
  flag:'M5 21V4l5-1 6 2 5-1v10l-5 1-6-2-5 1M10 3v10m6-8v10',
  mountains:'M1 19l8-14 5 9 3-5 6 10H1ZM6 11l3 1 2-2',
  ride:'M1 17a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM15 17a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM5 17l4-9 4 9H5l11-8 3 8m-3-8-2-4h4M6 8h5',
  learn:'M3 7l9-4 9 4-9 4-9-4ZM6 9v7l6 3 6-3V9M21 7v8',
  medal:'M5 3l4 7m10-7-4 7m-5-7 3 5M12 9a6 6 0 1 1 0 12 6 6 0 1 1 0-12ZM10 15l1.5 1.5 2.5-3',
  clock:'M12 5a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 3v5l3 2M10 2h4m5 4 1-1',
  pause:'M8 5v14m8-14v14',
  replay:'M3 4v6h6M3 10a9 9 0 1 1 2 8M11 9v6l5-3Z',
  camera:'M4 7h3l2-3h6l2 3h3v12H4ZM12 10a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  close:'M5 5l14 14M19 5 5 19',
  go:'M6 4l14 8-14 8V4Z',
  skipBack:'M5 5v14M19 5 9 12l10 7Z',
  skipNext:'M19 5v14M5 5l10 7-10 7Z',
  speed:'M2 17v-4a10 10 0 0 1 20 0v4M6 18h12M11 14l5-6M5 12h1m12 0h1M9 7l-1-1',
  star:'m12 2 3.1 6.4 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1z',
  hide:'M2 2l20 20M10 5c5-1 9 2 12 7l-3 4M6 7l-4 5q5 9 15 6M9 10q-2 6 5 5',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16',
  sun:'M12 6a6 6 0 1 1 0 12 6 6 0 1 1 0-12ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
  sunset:'M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 2v3M3 6l2.5 2.5M21 6l-2.5 2.5M1 12h2M21 12h2',
  wind:'M1 8h12a2.5 2.5 0 1 0-2-4m-9 8h17a3 3 0 1 0-2-5M4 16h10a2.5 2.5 0 1 1-2 4',
  check:'M4 13l5 5L20 6',
  pin:'M12 22q-8-8-8-12a8 8 0 1 1 16 0q0 4-8 12ZM12 7a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  jump:'M2 18h4l6-8v8m4-7 5-5M15 6h6v6',
  drop:'M2 6h8v12h11M17 3v11m-4-4 4 4 4-4',
  gap:'M1 17l6-6v7m10 0v-7l6 6M5 7q7-6 14 0',
  chute:'M3 5l16 14m-7 0h7v-7M3 12l9 8',
  berm:'M6 21v-6a7 7 0 0 1 7-7h7m-5-5 5 5-5 5',
  ridge:'M2 19l5-9 3 4 5-10 7 15Z',
  rollers:'M2 15q4-9 7 0q4-9 7 0q3-9 6 0'
}
export function icon(name){
  return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${name==='pause'?4:2}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]||paths.flag}"/></svg>`
}
export function brand(){
  return `<span class="brand">${crest}<b>Cota Cero</b></span>`
}


export function jersey(id){
  const [main,bib,ink]=KITS[id].colors
  return `<svg class="jersey" viewBox="0 0 64 56" aria-hidden="true">
    <path fill="${main}" d="M23 2H41L53 7 63 27 51 33 47 26 48 54H16L17 26 13 33 1 27 11 7Z"/>
    <path fill="${bib}" d="M16 14H48L46 42H18ZM4 20 14 26 11 31 2 26ZM60 20 50 26 53 31 62 26Z"/>
    <path fill="#242128" d="M23 2H41L38 6 32 8 26 6Z"/>
    <path fill="${ink}" d="M24 19H30L27 35H22L24 24H21ZM32 19H44L43 23 34 35H28L38 23H31ZM16 50H48V54H16Z"/>
    <path fill="#15151b" opacity=".27" d="M17 9 17 29 13 33 10 31ZM47 9 47 29 51 33 54 31Z"/>
  </svg>`
}
