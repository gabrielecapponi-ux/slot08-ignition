import {effectiveParts,hardwareName} from '../game/workshop.js';
import {UPGRADE_STAGES51} from '../game/upgrade-stages51.js';
import {TYRES51} from '../game/tyres51.js';
const rows={wing:0,wheels:1,hood:2,aero:3,lights:4,exhaust:5};
const hardware=['motor','grip','brake','brush','gearing','diffuser'];
// CPU-rendered previews of the exact source GLB, usable even if no canvas
// context is available. These are references, never substitute installed models.
export function previewReference(car,key){
 const level=car.upgrades?.[key]??0,stage=UPGRADE_STAGES51.indexOf(level);
 if(key==='tyres'||hardware.includes(key)&&stage>=0){
  const x=key==='tyres'?car.appearance?.tyres||0:stage,y=key==='tyres'?6:hardware.indexOf(key);
  return {url:new URL('../../assets/workshop51/catalogue.webp?v=51.0.0',import.meta.url).href,size:'700% 700%',position:`${x*100/6}% ${y*100/6}%`,cell:{x,y,columns:7,rows:7,aspect:4/3},label:key==='tyres'?TYRES51[x].name:hardwareName(key,level)};
 }
 if(hardware.includes(key)){
  const level=Math.max(0,Math.min(30,car.upgrades?.[key]??0));
  return {url:new URL('../../assets/garage49/'+key+'.webp?v=49.0.0',import.meta.url).href,size:'800% 400%',position:`${(level%8)*100/7}% ${Math.floor(level/8)*100/3}%`,cell:{x:level%8,y:Math.floor(level/8),columns:8,rows:4,aspect:4/3},label:hardwareName(key,level)+' · Lv. '+level};
 }
 const variant=effectiveParts(car)[key];
 if(rows[key]!==undefined&&variant)return {url:new URL('../../assets/workshop49/catalogue.webp',import.meta.url).href,size:'1100% 700%',position:`${variant*10}% ${rows[key]*100/6}%`,cell:{x:variant,y:rows[key],columns:11,rows:7,aspect:4/3},label:'Ricambio '+variant};
 const id=Math.max(0,Math.min(8,car.chassis??0));
 return {url:new URL('../../assets/fleet-catalog.webp?v=50.0.0',import.meta.url).href,size:'300% 300%',position:`${(id%3)*50}% ${Math.floor(id/3)*50}%`,cell:{x:id%3,y:Math.floor(id/3),columns:3,rows:3,aspect:2},label:'Auto '+(id+1)+(key==='car'?'':' · configurazione di serie')};
}
export function applyPreviewReference(element,reference){
 if(!element?.style)return;
 element.style.backgroundImage=`url("${reference.url}")`;element.style.backgroundSize=reference.size;element.style.backgroundPosition=reference.position;
}

export function referenceViewport(reference){
 const {x,y,columns,rows,aspect}=reference.cell;
 // The inner SVG clips to one exact cell. The outer viewport fits that cell
 // without stretching it when captions/retry controls reduce the available bay.
 return `<svg viewBox="0 0 ${aspect} 1" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" aria-hidden="true"><svg width="${aspect}" height="1" viewBox="${x*aspect} ${y} ${aspect} 1" overflow="hidden"><image href="${reference.url}" width="${columns*aspect}" height="${rows}"/></svg></svg>`;
}
