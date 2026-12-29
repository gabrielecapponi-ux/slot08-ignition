import {mod} from '../core/math.js';
import {laneGap} from '../game/club.js';

// Visible zipper priority: the nearest nose leads; an exact tie uses lane order.
// This only advises throttle, with the same braking force as every other car.
export function mergeSpeed51(track,car,cars){
 const r=track.routes49;if(!r)return Infinity;
 const s=mod(car.distance,track.length),decel=(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass;
 if(s>(r.gate63??r.end-r.ramp)||r.start-s>Math.max(3,car.speed*car.speed/(2*decel)+1))return Infinity;
 let target=Infinity;
 for(const other of cars){
  if(other===car||other.state!=='slotted'||other.finishedAt!=null||other.lane===car.lane||r.lanes!==1&&Math.floor(other.lane/2)!==Math.floor(car.lane/2))continue;
  const gap=laneGap(track,car,other);
  // A strict order, never a tolerance: with "almost level" three cars could
  // each give way to the next one and wait at the funnel for ever.
  if(gap<0||gap>1.6||gap===0&&other.lane>car.lane)continue;
  target=Math.min(target,Math.max(0,other.speed+(gap-.47)*2.2));
 }
 return target;
}
