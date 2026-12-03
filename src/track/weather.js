import {environmentRules,surfaceSiteClear,surfaceExposed} from './environment-rules.js';
export const WEATHER = {
  dry:{label:'Asciutto',grip:1},
  rain:{label:'Pioggia',grip:.78},
  heat:{label:'Asfalto rovente',grip:1.13},
  snow:{label:'Neve a tratti',grip:1,patch:{label:'NEVE COMPATTA',short:'Neve',color:'#e3eef5',grip:.65}},
  sand:{label:'Sabbia a tratti',grip:1,patch:{label:'LINGUA DI SABBIA',short:'Sabbia',color:'#d6ad73',grip:.72}}
};
// The same course always receives the same plausible automatic climate.
// Outdoor user choices remain available. A room, dry dome or vacuum has no
// atmospheric precipitation, regardless of the previous world's selection.
const CLIMATE_WEATHER={
  alpine:['dry','rain','snow','dry','snow'],
  arid:['dry','heat','sand','dry','rain'],
  temperate:['dry','rain','heat','dry','dry']
};
export function setWeather(track,choice){
  const rules=environmentRules(track),climate=rules.climate;
  const sequence=CLIMATE_WEATHER[climate]??['dry'];
  const index=track.variant>=0?track.variant:track.index;
  const key=!rules.precipitation?'dry':Object.hasOwn(WEATHER,choice)?choice:sequence[((index%sequence.length)+sequence.length)%sequence.length];
  track.weather=key;
  // Reapplying weather cannot retain snow from another forecast or unexplained
  // wet patches from a dry coast. Course grip and rendered substance stay aligned.
  track.conditions=(track.conditions??[]).filter(zone=>{
   if(['snow','sand'].includes(zone.type))return false;
   if(zone.type==='leaves'&&(!rules.leaves||key==='snow'))return false;
   if(zone.type==='ice'&&key!=='snow')return false;
   if(['water','damp'].includes(zone.type)&&key!=='rain')return false;
   if(!rules.loose&&zone.type!=='rubber')return false;
   return surfaceSiteClear(track,zone.start,zone.length);
  });
  const patch=WEATHER[key].patch;
  if(!patch)return;
  for(const [i,fraction] of [.29,.68].entries()){
    const length=Math.min(4.5,track.length*.07);
    for(let start=track.length*fraction;start<track.length*.94;start+=.5){
      if(!surfaceSiteClear(track,start,length)||!surfaceExposed(track,start,length,(index+i)%track.laneCount)||track.conditions.some(z=>start<z.start+z.length+.3&&start+length+.3>z.start))continue;
      track.conditions.push({...patch,type:key,start,length,lane:(index+i)%track.laneCount});
      break;
    }
  }
}
