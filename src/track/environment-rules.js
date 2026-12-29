import {createRainExposure} from './rain-water.js';
// Physical setting, shared by weather, track debris and tyre effects. The
// underwater circuit is inside a dry observation dome; orbital is exposed vacuum.
const outdoor=Object.freeze({climate:'temperate',enclosure:'outdoor',atmosphere:true,precipitation:true,leaves:false,loose:true});
const woodland=Object.freeze({...outdoor,leaves:true});
const rules=Object.freeze({
 forest:woodland,garden:woodland,alpine:Object.freeze({...woodland,climate:'alpine'}),
 canyon:Object.freeze({...outdoor,climate:'arid'}),desert:Object.freeze({...outdoor,climate:'arid'}),
 arcade:Object.freeze({...outdoor,climate:'indoor',enclosure:'room',precipitation:false,loose:false}),
 playroom:Object.freeze({...outdoor,climate:'indoor',enclosure:'room',precipitation:false,loose:false}),
 underwater:Object.freeze({...outdoor,climate:'indoor',enclosure:'dome',precipitation:false,loose:false}),
 orbital:Object.freeze({...outdoor,climate:'vacuum',enclosure:'vacuum',atmosphere:false,precipitation:false})
});
export const environmentRules=track=>rules[typeof track==='string'?track:track?.theme]??outdoor;
export function surfaceWeatherAllowed(track,key){return environmentRules(track).precipitation||key==='dry';}
// Check the whole footprint: no deposit on the inverted deck, launch gap, roof,
// switch mechanism or suspended fork. Banked upright road remains usable.
export function surfaceSiteClear(track,start,length){
 if(track.tunnelAt?.(start+length/2,length/2))return false;
 if(track.routes49&&start<(track.routes49.tail63??track.routes49.end)+.35&&start+length>track.routes49.start-.35)return false;
 if(track.switches?.some(g=>start<g.end+.35&&start+length>g.start-.35))return false;
 for(const distance of [start,start+length/2,start+length]){
  const p=track.sample?.(distance);if(!p)continue;
  if(p.tunnel||p.loopMetric||Math.abs(p.stuntRoll||0)>.05||p.fork?.offset)return false;
  if(track.jump&&distance>=track.jump.start-(track.jump.approach??0)-1&&distance<=track.jump.start+track.jump.length+(track.jump.landingLength??0)+1)return false;
 }
 return true;
}

const exposureCache=new WeakMap();
export function surfaceExposed(track,start,length,lane=0){
 if(!environmentRules(track).precipitation)return false;
 if(!track.sample)return true;
 let exposed=track.rainWater?.isExposed??exposureCache.get(track);
 if(!exposed){exposed=createRainExposure(track);exposureCache.set(track,exposed);}
 for(const distance of [start,start+length/2,start+length]){
  const p=track.pose?.(distance,lane)??track.sample(distance);
  if(!exposed(distance,p.x,p.y,p.z))return false;
 }
 return true;
}
