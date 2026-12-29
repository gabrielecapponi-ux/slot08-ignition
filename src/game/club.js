export { MEETINGS } from './tour.js';
import {stuntRange} from '../track/stunt-zones53.js';
import {samePhysicalLane} from '../track/routes49.js';
import {pitTraffic} from './pit-stop49.js';
export function meetingGoal(event) {
  return ['','Vinci la gara','Arriva fra i primi due','Completa tre giri'][event.rank];
}

// Signed shortest gap on the circuit also detects a car one lap behind.
export function laneGap(track, car, other) {
  const length = track.length;
  return ((other.distance-car.distance+length/2)%length+length)%length-length/2;
}

export function trafficAhead(track, car, cars) {
  let gap=Infinity;
  for (const other of cars) {
    if (other===car || !pitTraffic(other) || other.finishedAt!=null) continue;
    if (!samePhysicalLane(track,car,other)) continue;
    if(other.state==='pit'){const p=track.pose(other.distance,car.lane);if(Math.hypot(p.x-other.pose.x,p.y-other.pose.y)>.20)continue;}
    const distance=laneGap(track,car,other);
    if (distance>0) gap=Math.min(gap,distance);
  }
  return gap;
}

export function passingLaneClear(track,car,cars) {
  const ahead=track.nextSwitchDistance(car.distance),gate=track.switchAt(car.distance)??track.switchAt(car.distance+ahead+.001);
  const target=gate?(track.switchTarget?.(gate,car.lane)??1-car.lane):1-car.lane;
  if(target===car.lane)return false;
  return cars.every(other=>{
    if (other===car || other.state!=='slotted' || other.finishedAt!=null) return true;
    if(!samePhysicalLane(track,{lane:target,distance:car.distance},other,car.distance+ahead))return true;
    const gap=laneGap(track,car,other);
    const projected=gap+(other.speed-car.speed)*.55;
    return Math.min(gap,projected)>.43 || Math.max(gap,projected)<-.43;
  });
}

// Move an X towards the braking approach, keeping the whole module on visible straight track.
export function positionClubSwitches(track) {
  for (const gate of track.switches) {
    const length=gate.end-gate.start;
    let best=gate.start;
    const section=track.sample(gate.start).section;
    const module=track.segments?.[section];
    const limit=module?.type==='line'?module.start+module.length:track.length;
    for(let s=gate.start;s<limit-length-.8;s+=.25){
      if(Math.abs(track.sample(s+length+.8).curvature)>.001) break;
      const pit=track.pitLane,route=track.routes49;
      const roll=track.base?.rollZone,jump=track.jump,stunts=track.base?.stunts53??[];
      if(stunts.every(z=>{const [a,b]=stuntRange(z);return s+length<a-1||s>b+1;})&&(!roll||s+length<roll.start-1||s>roll.end+1)&&(!pit||s+length<pit.reservedStart||s>pit.reservedEnd)&&(!route||s+length<route.start||s>(route.tail63??route.end))&&(!jump||s+length<jump.start-Math.max(3,(jump.approach??0)+1)||s>jump.start+jump.length+Math.max(3,(jump.landingLength??0)+1))&&!track.tunnels.some(t=>s<t.end+.35 && s+length>t.start-.35)&&(!track.fork||s+length<track.fork.start||s>track.fork.end)) best=s;
    }
    const offset=best-gate.start;
    gate.start+=offset;gate.activationEnd+=offset;gate.end+=offset;
  }
}
