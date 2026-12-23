import {clamp,mod} from '../core/math.js';
import {samePhysicalLane} from '../track/routes49.js';

export const SLIPSTREAM=Object.freeze({reach:2.6,relief:.5});
/** Air pulled along by the car ahead. The same rule for the player and every
 * rival: close up in the same slot, gain speed, then use the next crossover.
 * The tow fades over about a second, long enough to complete the pass. */
export function updateSlipstream(track,car,cars,dt){
 let target=0;
 if(car.state==='slotted'&&!car.airborne&&car.speed>1.6)for(const other of cars){
  if(other===car||other.state!=='slotted'||other.finishedAt!=null||other.eliminatedAt!=null||other.speed<1.4)continue;
  const gap=mod(other.distance-car.distance,track.length);
  if(gap<.24||gap>SLIPSTREAM.reach||Math.abs((other.pose?.z??0)-(car.pose?.z??0))>.4||!samePhysicalLane(track,car,other))continue;
  target=Math.max(target,clamp((SLIPSTREAM.reach-gap)/(SLIPSTREAM.reach-.6),0,1));
 }
 const draft=car.draft??0;
 car.draft=clamp(draft+(target-draft)*(1-Math.exp(-dt/(target>draft?.22:.75))),0,1);
 if(car.draft<.002)car.draft=0;
 return car.draft;
}
