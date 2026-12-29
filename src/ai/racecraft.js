import { surfaceGrip } from '../track/conditions.js';
import { safeSpeed } from '../physics/engine.js';
import { laneGap } from '../game/club.js';
import {samePhysicalLane} from '../track/routes49.js';
import {guideLane63} from '../track/fork63.js';
import {mod} from '../core/math.js';

// A line is an estimate of travel time on actual slots, not a speed bonus.
// Sample at decision time only; at most 18 metres in the driver's visible approach.
export function lineTravelTime(track,car,lane,start,span){
  const cfg=car.setup;let seconds=0;
  for(let distance=.4;distance<span;distance+=.8){
    const s=start+distance,p=track.pose(s,guideLane63(track,car,s,lane));
    const grip=car.maxGrip*surfaceGrip(track,s,lane,cfg)*(1-cfg.powerGripLoss*.55);
    const speed=Math.min(cfg.maxSpeed*.96,safeSpeed(p.curvature,grip,p.bank||0)*.97);
    seconds+=.8*p.metric/Math.max(.35,speed);
  }
  return seconds;
}

export function crossoverCost52(track,car,next){
  const start=car.distance+next.distance,length=next.gate.end-next.gate.start;
  const change={from:car.lane,to:next.to,start,length};let extra=0;
  // The actual curved switching rails can cost more than the following inside
  // lane saves. Evaluate them before committing, including wet grip.
  for(let d=.10;d<length;d+=.20){
    const s=start+d,a=track.pose(s,car.lane),b=track.pose(s,car.lane,change);
    const grip=car.maxGrip*surfaceGrip(track,s,null,car.setup)*(1-car.setup.powerGripLoss*.55);
    const time=p=>p.metric/Math.max(.35,Math.min(car.setup.maxSpeed*.96,safeSpeed(p.curvature,grip,p.bank||0)*.97));
    extra+=.20*(time(b)-time(a));
  }
  return Math.max(0,extra);
}

export function raceLaneClear(track,car,cars,next){
  const horizon=Math.min(1.6,(next.distance+(next.gate.end-next.gate.start)*.65)/Math.max(1,car.speed));
  for(const other of cars){
    if(other===car||other.finishedAt!=null)continue;
    if(other.state==='slotted'&&samePhysicalLane(track,{lane:next.to,distance:car.distance},other,car.distance+next.distance)){
      const gap=laneGap(track,car,other),future=gap+(other.speed-car.speed)*horizon;
      if(!(Math.min(gap,future)>.55||Math.max(gap,future)<-.55))return false;
    }
    if(other.state==='derailed'&&other.crash){
      const p=track.pose(car.distance+next.distance+(next.gate.end-next.gate.start)*.65,next.to),w=other.crash;
      if(Math.hypot(w.x-p.x,w.y-p.y)<.8&&Math.abs(w.z-p.z-.077)<.25)return false;
    }
  }
  return true;
}

/** Metres of road worth looking at, and what one step towards the short pair is
 * worth: from an outer slot the way to the other branch goes through the centre. */
export function branchView63(track,car,next,start,span){
  const d=track.detour63;if(!d||d.speed)return {span,pull:0};
  const to=mod(d.gate-start,track.length);if(to>30)return {span,pull:0};
  const centre=l=>l===1||l===2,long=l=>Math.floor(l/2)!==d.pair;
  return {span:Math.max(span,to+d.rejoin-d.start),pull:long(car.lane)&&long(next.to)?(centre(next.to)?.5:-.5):0};
}
export function preferRacingLine(track,car,cars,next,{blocked=false,gap=Infinity,skill=1,forgets=false}={}){
  if(!next||!raceLaneClear(track,car,cars,next))return false;
  // Avoid repeated weaving behind an accelerating car that is already pulling away.
  let traffic=false;
  if(gap<2.8)for(const other of cars){
    if(other!==car&&other.state==='slotted'&&samePhysicalLane(track,car,other)&&Math.abs(laneGap(track,car,other)-gap)<.03){
      traffic=other.speed<car.speed+.12;break;
    }
  }
  if(blocked||traffic)return true;
  const start=car.distance+next.distance+next.gate.end-next.gate.start;
  const {span,pull}=forgets?{span:10+8*skill,pull:0}:branchView63(track,car,next,start,10+8*skill);
  const stay=lineTravelTime(track,car,car.lane,start,span),change=lineTravelTime(track,car,next.to,start,span);
  // The crossover has a real path and risk. Only take a useful, visible gain.
  return stay-change+pull>crossoverCost52(track,car,next)+.04+(1-skill)*.08;
}
