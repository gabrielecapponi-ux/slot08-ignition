// One family for the whole game: a tinted solid body with a crisp two-point
// outline and forty-five-degree cuts, drawn like the decals on a race car.
// Each entry is [body, line]; the body is optional.
const paths = {
  wheel: ['M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm0 5a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Z','M12 2.500a9.500 9.500 0 1 0 .01 0M12 9.500a2.500 2.500 0 1 0 .01 0M3 10.500l6.500 1M21 10.500l-6.500 1M12 14.500v6.500'],
  play: ['M6 3.500 20 12 6 20.500Z','M6 3.500 20 12 6 20.500Z'],
  spark: ['M12 2l2.300 6.200L20.500 10.500l-6.200 2.300L12 19l-2.300-6.200L3.500 10.500l6.200-2.300Z','M12 2l2.300 6.200 6.200 2.300-6.200 2.300L12 19l-2.300-6.200-6.200-2.300 6.200-2.300ZM19 17v4M17 19h4'],
  brake: ['M11 3a9 9 0 1 0 9 9h-5a4 4 0 1 1-4-4Z','M11 3a9 9 0 1 0 9 9h-5a4 4 0 1 1-4-4ZM15 2.500l6 1.500-1.500 5.500-5-2Z'],
  trophy: ['M7 3h10v6.500a5 5 0 0 1-10 0Z','M7 3h10v6.500a5 5 0 0 1-10 0ZM7 5H3v1.500A3.500 3.500 0 0 0 6.500 10M17 5h4v1.500A3.500 3.500 0 0 1 17.500 10M12 14.500V18M7.500 21l1.500-3h6l1.500 3Z'],
  audio: ['M3 9h4l5.500-5v16L7 15H3Z','M3 9h4l5.500-5v16L7 15H3ZM16 9a4.200 4.200 0 0 1 0 6M18.500 5.500a9 9 0 0 1 0 13'],
  reset: ['','M4.500 9.500a8 8 0 1 1-.4 4.500M4 3.500v6h6'],
  fullscreen: ['M8 8h8v8H8Z','M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'],
  garage: ['M3 9.500 12 3.500l9 6V21H3Z','M3 21V9.500l9-6 9 6V21M7 21v-8h10v8M7 17h10'],
  chevron: ['','M8.500 4.500 16 12l-7.500 7.500'],
  back: ['','M20 12H4M10.500 5.500 4 12l6.500 6.500'],
  forward: ['','M4 12h16M13.500 5.500 20 12l-6.500 6.500'],
  paint: ['M4 4h13v6H4Z','M4 4h13v6H4ZM17 7h3.500v6H11v3M9 16h4v5.500H9Z'],
  motor: ['M7 7.500h9l3 3v7l-3 2.500H9l-2-2.500Z','M7 7.500h9l3 3v7L16 20H9l-2-2.500ZM7 11H3v5h4M19 13h2.500M9 4h6M12 4v3.500M11 11.500h4M11 15.500h4'],
  arcade: ['M6 8h12l3.500 11h-5L14 16h-4l-2.500 3h-5Z','M6 8h12l3.500 11h-5L14 16h-4l-2.500 3h-5ZM8.500 10.500v3.500M6.750 12.250h3.500M15 11h.1M17 13.500h.1M12 8V4.500h3'],
  chrono: ['M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z','M12 6a8 8 0 1 0 .01 0M9 2h6M12 2v4M12 14l3.500-3.500M19 5.500 20.500 7'],
  duel: ['M2.500 5h8l3 7-3 7h-8l3-7Z','M2.500 5h8l3 7-3 7h-8l3-7ZM15 5l3 7-3 7M19 5l3 7-3 7'],
  pause: ['M6 4h4.500v16H6ZM13.500 4H18v16h-4.500Z','M6 4h4.500v16H6ZM13.500 4H18v16h-4.500Z'],
  optics: ['M8 3.500h4v5H8ZM14 9.500h4v5h-4ZM5 15.500h4v5H5Z','M3 6h5M12 6h9M8 3.500h4v5H8ZM3 12h11M18 12h3M14 9.500h4v5h-4ZM3 18h2M9 18h12M5 15.500h4v5H5Z'],
  camera: ['M2.500 7H7l2-3h6l2 3h4.500v13h-19Z','M2.500 7H7l2-3h6l2 3h4.500v13h-19ZM12 9.500a3.750 3.750 0 1 0 .01 0'],
  lanes: ['M3 21 6 3h12l3 18Z','M3 21 6 3M21 21 18 3M8 18.500c0-5 7-5 7-10.500M11.500 10.500 15 7l3 4'],
  magnet: ['M4 3h5.500v9a2.500 2.500 0 0 0 5 0V3H20v9a8 8 0 0 1-16 0Z','M4 3h5.500v9a2.500 2.500 0 0 0 5 0V3H20v9a8 8 0 0 1-16 0ZM4 7.500h5.500M14.500 7.500H20'],
  contacts: ['M4 3h5.500v8H4ZM14.500 3H20v8h-5.500Z','M4 3h5.500v8H4ZM14.500 3H20v8h-5.500ZM5 11l-1.500 9M7 11v10M9 11l1 9M15 11l-1 9M17 11v10M19 11l1.500 9'],
  gears: ['M10 5.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11Z','M10 5.500a5.500 5.500 0 1 0 .01 0M10 9a2 2 0 1 0 .01 0M10 2.500v3M10 16.500v3M1.500 11h3M4 5l2.100 2.100M16 5l-2.100 2.100M4 17l2.100-2.100M18.500 14.500a3 3 0 1 0 .01 0M18.500 12.500v2M18.500 20.500v2M22.500 17.500h-1'],
  floor: ['M8 2.500h8l2.500 5v9L16 21.500H8L5.500 16.500v-9Z','M8 2.500h8l2.500 5v9l-2.500 5H8l-2.500-5v-9ZM9.500 13v5.500M12 13v5.500M14.500 13v5.500M9 7h6M2.500 6v4M2.500 14v4M21.500 6v4M21.500 14v4'],
  tyre: ['M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm0 5a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Z','M12 2.500a9.500 9.500 0 1 0 .01 0M12 7.500a4.500 4.500 0 1 0 .01 0M12 12h.01M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400'],
  wing: ['M3 5h18v4.500H3Z','M3 5h18v4.500H3ZM3 3v9M21 3v9M8 9.500 9.500 17M16 9.500 14.500 17M4 20l3-3h10l3 3Z'],
  hood: ['M5 20 7 5h10l2 15Z','M5 20 7 5h10l2 15ZM10 5l-1 15M14 5l1 15M10.500 10h3M10.200 13.500h3.600'],
  aero: ['M2.500 16.500 9 13l4-5h5l3.500 4v4.500Z','M2.500 16.500 9 13l4-5h5l3.500 4v4.500ZM2.500 20.500h12M2.500 4.500h8M4.500 8.500h4'],
  lights: ['M10.500 5a7 7 0 0 1 0 14H7A9 9 0 0 1 7 5Z','M10.500 5a7 7 0 0 1 0 14H7A9 9 0 0 1 7 5ZM20.500 5l-2.500.8M22 12h-3M20.500 19l-2.500-.8'],
  exhaust: ['M2.500 12.500 12 9l2 6-9.500 3.500Z','M2.500 12.500 12 9l2 6-9.500 3.500ZM12 9l2-1.500 2.800 7L14 15M18.500 5c2-1 0-2 1.500-3M20 10c1.500-.6.500-2 2-2.600M20.500 14.500h1.500'],
  glass: ['M2.500 17.500 8 7h8.500l5 10.500Z','M2.500 17.500 8 7h8.500l5 10.500ZM10.500 7 9 17.500M6.500 14.500l2-4M14 14l-1.500-3.500'],
  loop: ['M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z','M2 20.500h7.500A8.800 8.800 0 1 1 14.500 20.500H22M12 8a4 4 0 1 0 .01 0'],
  star: ['M12 2.500l2.900 6.300 6.600.8-4.900 4.500 1.300 6.900L12 17.600 6.100 21l1.300-6.900L2.500 9.600l6.600-.8Z','M12 2.500l2.900 6.300 6.600.8-4.900 4.500 1.300 6.900L12 17.600 6.100 21l1.300-6.900L2.500 9.600l6.600-.8Z'],
  flag: ['M5 3.500h15l-2.500 5 2.500 5H5Z','M5 22V3.500h15l-2.500 5 2.500 5H5M10 3.500v10M15 3.500v10M5 8.500h12.500'],
  plus: ['','M12 4v16M4 12h16'],
  minus: ['','M4 12h16'],
  drone: ['M9 9.500h6v5H9Z','M9 9.500h6v5H9ZM9 9.500 6 6.500M15 9.500l3-3M9 14.500l-3 3M15 14.500l3 3M2.500 6.500h7M14.500 6.500h7M2.500 17.500h7M14.500 17.500h7'],
  rail: ['M9 3h6l5 18H4Z','M9 3 4 21M15 3l5 18M12 3v3M12 10v3M12 17v4'],
  iso: ['M12 3l9 5-9 5-9-5Z','M12 3l9 5v8l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v8'],
  top: ['M4 4h16v16H4Z','M4 4h16v16H4ZM8.500 8h7v8h-7Z'],
  close: ['','M5.500 5.500l13 13M18.500 5.500l-13 13'],
};
const ink=(body,line)=>(body?`<path d="${body}" fill="currentColor" fill-rule="evenodd" fill-opacity=".30" stroke="none"/>`:'')+`<path d="${line}"/>`;
export const icon=name=>{const [body,line]=paths[name]??paths.wheel;return `<svg class="slot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="3" aria-hidden="true">${ink(body,line)}</svg>`;};
export const ICON_NAMES=Object.freeze(Object.keys(paths));

/** The nine powers share the same ink, so a power never looks borrowed. */
const POWER={
  turbo:['M13.500 2 4 13.500h6L8.500 22 20 9.500h-6.500Z','M13.500 2 4 13.500h6L8.500 22 20 9.500h-6.500Z'],
  turbolungo:['M10 2 3 13h5l-1.500 9L16 9.500h-5.500Z','M10 2 3 13h5l-1.500 9L16 9.500h-5.500ZM17 4l4.500 5.500L17 15'],
  scudo:['M12 2 4 5v6.500c0 5 3.400 8.500 8 10.500 4.600-2 8-5.500 8-10.500V5Z','M12 2 4 5v6.500c0 5 3.400 8.500 8 10.500 4.600-2 8-5.500 8-10.500V5ZM8.500 11.500l2.500 2.500 4.500-5'],
  onda:['M12 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z','M12 15a3 3 0 1 0 .01 0M6 13.500a8 8 0 0 1 12 0M2.500 9a13 13 0 0 1 19 0'],
  magnete:['M4 3h5.500v9a2.500 2.500 0 0 0 5 0V3H20v9a8 8 0 0 1-16 0Z','M4 3h5.500v9a2.500 2.500 0 0 0 5 0V3H20v9a8 8 0 0 1-16 0ZM4 7.500h5.500M14.500 7.500H20'],
  riserva:['M6.500 5.500h11V21.500h-11Z','M6.500 5.500h11V21.500h-11ZM10 2.500h4v3M9.500 13.500h5M12 11v5'],
  meccanico:['M14 5.500a4.500 4.500 0 0 0 5 5L10 20a3.200 3.200 0 0 1-4.500-4.500Z','M17.500 3 14 6.500l.7 2.800 2.800.7L21 6.500a5 5 0 0 1-6.500 5.500L8 20.500a3 3 0 0 1-4.500-4.500L12 9.500A5 5 0 0 1 17.500 3Z'],
  fantasma:['M5 21V11a7 7 0 0 1 14 0v10l-3.500-2.500L12 21l-3.500-2.500Z','M5 21V11a7 7 0 0 1 14 0v10l-3.500-2.500L12 21l-3.500-2.500ZM9.500 11v1M14.500 11v1'],
  scintilla:['M12 2l2.700 7.300L22 12l-7.300 2.700L12 22l-2.700-7.300L2 12l7.300-2.700Z','M12 2l2.700 7.300L22 12l-7.300 2.700L12 22l-2.700-7.300L2 12l7.300-2.700Z'],
};
export const powerIcon=id=>{const [body,line]=POWER[id]??POWER.turbo;return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="3" aria-hidden="true">${ink(body,line)}</svg>`;};

/** Three stars, earned ones solid; screen readers hear the count once. */
export const starRow=(n,of=3)=>`<span class="stars58" role="img" aria-label="${n} ${n===1?'stella':'stelle'} su ${of}">${Array.from({length:of},(_,i)=>`<i${i<n?' class="won"':''}>${icon('star')}</i>`).join('')}</span>`;

/** Static controls written in index.html get their drawing here. */
const DRESS={'#help-close':['close',true],'#audio-close':['close',true],'#view-drone':['drone'],'#view-rail':['rail'],'#view-iso':['iso'],'#view-top':['top'],
 '[data-gas-step="0.05"]':['plus',true],'[data-gas-step="-0.05"]':['minus',true]};
export function dressIcons(root=document){
 for(const [selector,[name,only]] of Object.entries(DRESS))for(const node of root.querySelectorAll(selector)){
  if(node.querySelector('.slot-icon'))continue;
  if(only)node.innerHTML=icon(name);else node.insertAdjacentHTML('afterbegin',icon(name));
 }
}
