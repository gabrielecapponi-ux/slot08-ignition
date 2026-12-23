// One list for every acrobatic section. Classic tracks have at most one stunt;
// the absurd collection chains several of them on the same circuit.
export function stuntZones(track){
 const base=track.base;
 if(base?.stunts53)return base.stunts53;
 return [track.jump??base?.loopZone??base?.rollZone].filter(Boolean);
}
export const stuntRange=z=>[z.start-(z.approach??0),(z.end??z.start+z.length)+(z.landingLength??0)];
/** The loop or barrel roll the camera has to follow at this station, if any. */
export function cameraStunt(track,s){
 const base=track.base;
 if(!base?.stunts53)return base?.loopZone??base?.rollZone;
 let best,near=Infinity;
 for(const z of base.stunts53){
  if(z.kind!=='loop'&&z.kind!=='roll')continue;
  const gap=Math.max(z.start-s,s-z.end,0);
  if(gap<near){near=gap;best=z;}
 }
 return near<5?best:undefined;
}
