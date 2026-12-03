import { clamp, mod } from '../core/math.js';

import { WEATHER } from './weather.js';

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
 const type=['forest','alpine'].includes(track.theme)?'leaves':['coast','harbor','night'].includes(track.theme)?'water':'dust';
 const zones=[];
 for(const fraction of track.index>5?[.42,.73]:[.46]){
  let best=null;
  for(let s=track.length*fraction;s<Math.min(track.length*.92,track.length*(fraction+.25));s+=.25){
   const p=track.sample(s),length=1.8;
   if(Math.abs(p.curvature)<.10||p.z>.16||track.tunnelAt?.(s,2)||track.switches.some(g=>s>g.start-2&&s<g.end+2))continue;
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
 if(track.weather==='snow')return ['ice','ice','grit'];
 const woodland=['forest','alpine'].includes(track.theme);
 if(track.weather==='rain')return ['water','water',woodland?'leaves':'oil'];
 return ['grit','oil',woodland?'leaves':'dust'];
}
// One temporary spill is active at a time. Only select clear road ahead of the pack.
export function rollRaceSurface(track,cars,player,random){
 const length=1.2+random()*1.9;
 const lane=random()<.62?player.lane:Math.floor(random()*track.laneCount);
 for(let attempt=0;attempt<16;attempt++){
   const ahead=2.8+player.speed*(.8+random()*1.5)+random()*4;
   const start=mod(player.distance+ahead,track.length);
   if(start+length>=track.length||track.tunnelAt?.(start+length/2,length/2))continue;
   const p=track.sample(start);
   if(p.loopMetric||p.stuntRoll||p.fork?.offset||track.jump&&Math.abs(start-track.jump.start)<4)continue;
   if(track.conditions.some(z=>start<z.start+z.length+.4&&start+length+.4>z.start))continue;
   if(cars.some(car=>{
     const progress=mod(car.distance-start,track.length);
     return progress<length+.6||track.length-progress<Math.max(.8,car.speed*.60);
   }))continue;
   const types=raceSurfaceTypes(track),type=types[Math.floor(random()*types.length)];
   const live=type==='grit'?{label:'GHIAIA SPARSA',short:'Ghiaia',color:'#b9ac92',grip:.53}:
     type==='leaves'?{label:track.weather==='rain'?'FOGLIE BAGNATE':'FOGLIE SULLA PISTA',short:'Foglie',color:'#a76d32',grip:.55}:
     type==='dust'?{label:'POLVERE SUL BINARIO',short:'Polvere',color:'#b49a74',grip:.58}:
     type==='water'?{...TYPES.water,label:'POZZANGHERA IN CORSIA',short:'Acqua',grip:.60}:TYPES[type];
   return {...live,type,lane,start,length,temporary:true};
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
 return ambient*(surface?1-(1-surface.grip)*(setup?.surfaceSensitivity??1):1);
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
