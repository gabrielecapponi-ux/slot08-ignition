import {mod} from '../core/math.js';

/** Walls to break through. One lane is blocked, the others stay free: the driver
 * reads it from far away and chooses. Pushed by a turbo the wall is a gift, at
 * cruising speed it costs momentum. Same rule for every car, seeded like cells. */
export const SMASH61=Object.freeze({every:13,most:6,back:11,front:.145,drag:.74,bonus:.16,small:.05,points:15,cols:4,rows:4,piece:.044});
/** Straight, level, dry road away from switches, jumps, tunnels and the pits. */
export function wallSite61(track,s){
 const pit=track.pitLane,jump=track.jump,L=track.length;
 if(s<5||s>L-2.5||pit&&s>pit.entry-2&&s<pit.exit+2||jump&&s>jump.start-4&&s<jump.start+jump.length+5)return false;
 // A wall on a single guide, or in the mouth of a fork, would leave no free lane.
 const route=track.routes49;if(route&&s>route.start-2.5&&s<(route.tail63??route.end)+1.5)return false;
 if((track.switches??[]).some(g=>s>g.start-1.2&&s<g.end+1.2))return false;
 for(let d=-3;d<=1;d+=.5){const p=track.sample(mod(s+d,L));if(p.loopMetric||p.stuntRoll||p.airGap||p.fork?.offset>.001||Math.abs(p.bank||0)>.22||Math.abs(p.curvature||0)>.16||Math.abs(p.grade||0)>.2)return false;}
 return true;
}
export class Smash61{
 constructor(track,{enabled=false,seed=1,onEvent=()=>{}}={}){
  Object.assign(this,{track,enabled,onEvent,walls:[],broken:0});if(!enabled)return;
  let state=Math.imul((seed^0x61c0de)>>>0,2654435761)>>>0;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  const L=track.length,groups=Math.min(SMASH61.most,Math.max(1,Math.round(L/SMASH61.every)));let last=-1;
  for(let g=0;g<groups;g++)for(let tries=0;tries<14;tries++){
   const s=(g+random())*L/groups;let lane=Math.floor(random()*track.laneCount);if(lane===last)lane=(lane+1)%track.laneCount;
   if(!wallSite61(track,s)||this.walls.some(w=>Math.abs(w.s-s)<4))continue;
   this.walls.push({id:this.walls.length,s,lane,back:0,hit:null});last=lane;break;
  }
 }
 /** Called right after the car has moved from `before`. */
 cross(car,before,elapsed,energy=null){
  if(!this.walls.length||car.state!=='slotted'||car.airborne||car.finishedAt!=null||!(car.distance>before))return null;
  const L=this.track.length,from=mod(before+SMASH61.front,L),travel=car.distance-before;
  for(const wall of this.walls){
   if(wall.back>elapsed||mod(wall.s-from,L)>travel)continue;
   // During a lane change the car is on both slots for a moment.
   if(car.lane!==wall.lane&&car.change?.to!==wall.lane)continue;
   if(car.ghost>0)return null;
   const pushed=car.boost>0||car.turbo>0||car.shield>0,speed=car.speed;
   if(!pushed)car.speed*=SMASH61.drag;
   energy?.gain(car,pushed?SMASH61.bonus:SMASH61.small);
   wall.back=elapsed+SMASH61.back;wall.hit={by:car.id,speed,angle:car.pose.angle??0,at:elapsed,serial:(wall.hit?.serial??0)+1};
   if(!car.ai)this.broken++;
   const event={type:'smash',car,wall,speed,pushed};this.onEvent(event);return event;
  }
  return null;
 }
 /** Nobody sees a wall being rebuilt under his wheels. */
 hold(elapsed,cars){
  for(const wall of this.walls)if(wall.back&&wall.back-elapsed<.6&&wall.back>elapsed&&cars.some(c=>{const gap=mod(wall.s-c.distance,this.track.length);return gap<5||gap>this.track.length-1.5;}))wall.back=elapsed+.6;
 }
}
