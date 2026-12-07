import { clamp, mod } from '../core/math.js';

import { WEATHER } from './weather.js';
import {environmentRules,surfaceSiteClear,surfaceExposed} from './environment-rules.js';

const TYPES={
 rubber:{label:'TRAIETTORIA GOMMATA',short:'Gomma depositata',grip:1.13,color:'#3f4044'},
 grit:{label:'GRANIGLIA IN CORSIA',short:'Graniglia',grip:.76,color:'#b6ab96'},
 leaves:{label:'FOGLIE SULLA PISTA',short:'Foglie',grip:.79,color:'#a77b38'},
 dust:{label:'POLVERE IN CURVA',short:'Polvere',grip:.82,color:'#c7aa7b'},
 damp:{label:'TRATTO UMIDO',short:'Umidità',grip:.76,color:'#709ca5'},
 water:{label:'ACQUA IN CORSIA',short:'Acqua',grip:.76,color:'#6e858b'},
 oil:{label:'PERDITA DI OLIO',short:'Olio',grip:.42,color:'#48515c'},
 ice:{label:'GHIACCIO SUL BINARIO',short:'Ghiaccio',grip:.46,color:'#b7d2dc'}
};
/** Visible, fixed surface hazards: never spawn underneath a car. */
export function courseConditions(track){
 const rules=environmentRules(track);
 if(!rules.loose)return [];
 const type=rules.leaves?'leaves':['coast','harbor','night','seaside'].includes(track.theme)?'grit':'dust';
 const zones=[];
 for(const fraction of track.index>5?[.42,.73]:[.46]){
  let best=null;
  for(let s=track.length*fraction;s<Math.min(track.length*.92,track.length*(fraction+.25));s+=.25){
   const p=track.sample(s),length=1.8;
   if(Math.abs(p.curvature)<.10||p.z>.16||!surfaceSiteClear(track,s,length)||track.switches.some(g=>s>g.start-2&&s<g.end+2))continue;
   if(!best||Math.abs(p.curvature)>best.curve)best={start:s,length,curve:Math.abs(p.curvature)};
  }
  const surface=track.variant>=0&&track.variant%3!==0?(track.variant%3===1?'rubber':'grit'):type;
  if(best&&!zones.some(z=>Math.abs(z.start-best.start)<4))zones.push({...TYPES[surface],...best,type:surface,lane:(track.index+zones.length)%(track.laneCount??2)});
 }
 return zones;
}
// The warning label, rendered material and friction describe the same substance.
// Ice belongs to freezing weather; a dry desert never spawns an unexplained ice patch.
export function raceSurfaceTypes(track){
 const rules=environmentRules(track);
 if(!rules.loose)return [];
 if(!rules.atmosphere)return ['dust','grit'];
 if(track.weather==='snow')return ['ice','ice','grit'];
 const woodland=rules.leaves;
 if(track.weather==='rain')return ['water','water',woodland?'leaves':'oil'];
 return ['grit','oil',woodland?'leaves':'dust'];
}
// One temporary spill is active at a time. Only select clear road ahead of the pack.
export function rollRaceSurface(track,cars,player,random){
 const types=raceSurfaceTypes(track);if(!types.length)return null;
 const length=1.2+random()*1.9;
 const lane=random()<.62?player.lane:Math.floor(random()*track.laneCount);
 for(let attempt=0;attempt<16;attempt++){
   const ahead=2.8+player.speed*(.8+random()*1.5)+random()*4;
   const start=mod(player.distance+ahead,track.length);
   if(start+length>=track.length||!surfaceSiteClear(track,start,length))continue;
   const p=track.sample(start);
   if(p.loopMetric||p.stuntRoll||p.fork?.offset||track.jump&&Math.abs(start-track.jump.start)<4)continue;
   if(track.conditions.some(z=>start<z.start+z.length+.4&&start+length+.4>z.start))continue;
   if(cars.some(car=>{
     const progress=mod(car.distance-start,track.length);
     return progress<length+.6||track.length-progress<Math.max(.8,car.speed*.60);
   }))continue;
   const type=types[Math.floor(random()*types.length)];
   let source=null;
   if(type==='water'){
    if(track.weather!=='rain'||!surfaceExposed(track,start,length,lane))continue;
    if(Math.abs(p.grade||0)>.12)continue;
    if(track.rainWater&&(track.rainWater.wetnessAt(start+length/2,lane)<.35||track.rainWater.depthAt(start+length/2,lane)<.08))continue;
    source={kind:'rain'};
   }else if(type==='ice'){
    if(track.weather!=='snow'||!surfaceExposed(track,start,length,lane))continue;
    source={kind:'freeze'};
   }else if(type==='oil'){
    // A spill belongs behind a passing vehicle, not an unexplained pool ahead.
    const leaving=cars.find(car=>car.state==='slotted'&&car.speed>.8&&car.lane===lane&&mod(car.distance-start-length,track.length)<4);
    if(!leaving)continue;
    source={kind:'vehicle',id:leaving.id,name:leaving.name};
   }
   const live=type==='grit'?{label:'GHIAIA SPARSA',short:'Ghiaia',color:'#b9ac92',grip:.53}:
     type==='leaves'?{label:track.weather==='rain'?'FOGLIE BAGNATE':'FOGLIE SULLA PISTA',short:'Foglie',color:'#a76d32',grip:.55}:
     type==='dust'?{label:'POLVERE SUL BINARIO',short:'Polvere',color:'#b49a74',grip:.58}:
     type==='water'?{...TYPES.water,label:'POZZANGHERA IN CORSIA',short:'Acqua',grip:.60}:TYPES[type];
   const lunar=track.theme==='orbital'&&(type==='dust'||type==='grit');
   return {...live,...(lunar?{label:type==='dust'?'REGOLITE SULLA PISTA':'FRAMMENTI DI ROCCIA',short:type==='dust'?'Regolite':'Roccia',color:'#9b9690'}:{}),...(source?.kind==='vehicle'?{label:'OLIO PERSO DA '+(source.name??source.id).toUpperCase()}:{}),type,lane,start,length,source,temporary:true};
 }
 return null;
}
export function surfaceAt(track,distance,lane){
 for(const zone of track.conditions??[]){
  const d=mod(distance-zone.start,track.length);
  if((lane==null||zone.lane===lane)&&d<=zone.length){
   const blend=clamp(Math.min(d,zone.length-d)/.3,0,1);
   return {...zone,grip:1-(1-zone.grip)*blend};
  }
 }
 return null;
}
export function surfaceGrip(track,distance,lane,setup){
 const surface=surfaceAt(track,distance,lane);
 const climate=WEATHER[track.weather]?.grip??1;
 const ambient=track.rainWater
   ? (track.weather==='rain'?1:climate)*track.rainWater.gripAt(distance,lane)
   : track.weather==='rain'&&track.tunnelAt?.(distance)?1:climate;
 const rubber=setup?.tyreGrip;
 const ice=surface?.type==='ice'||track.weather==='snow';
 const wet=surface?.type==='water'||surface?.type==='damp'?1:track.rainWater?track.rainWater.wetnessAt(distance,lane):track.weather==='rain'&&!track.tunnelAt?.(distance)?1:0;
 const compound=ice?(rubber?.ice??1):(rubber?.dry??1)*(1-wet)+(rubber?.wet??1)*wet;
 return compound*ambient*(surface?1-(1-surface.grip)*(setup?.surfaceSensitivity??1):1);
}
export function upcomingSurface(track,car){
 let nearest=null;
 for(const zone of track.conditions??[]){
  const inside=mod(car.distance-zone.start,track.length)<=zone.length;
  const distance=inside?0:mod(zone.start-car.distance,track.length);
  if(distance<Math.max(4,car.speed*2.3)&&(!nearest||distance<nearest.distance))nearest={...zone,distance,inside,affected:car.change!=null||car.lane===zone.lane};
 }
 return nearest;
}
