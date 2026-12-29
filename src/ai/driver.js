import {getNextLaneGate} from '../track/lane-gate.js';
import {samePhysicalLane} from '../track/routes49.js';
import {pitTraffic} from '../game/pit-stop49.js';
import {preferRacingLine,raceLaneClear} from './racecraft.js';
import { trafficAhead, passingLaneClear, laneGap } from '../game/club.js';
import { planSpeed } from './line-planner.js';
import { PHYSICS } from '../core/config.js';
import {obstacleAdvice51} from '../game/obstacles51.js';
import {mergeSpeed51} from './merge51.js';
import {clamp,mod} from '../core/math.js';
import {pairOf} from '../game/detour63.js';

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
}

/** Metres to a wreck lying on this car's own slot, round the bend too: with the
 * field close together, the second car must not find it with his bonnet. */
export function wreckAhead63(track,car,cars){
  let nearest=Infinity;const reach=1+car.speed*1.05;
  for(const other of cars){
    const w=other.crash;if(!w||other===car||other.state!=='derailed')continue;
    const gap=mod(other.distance-car.distance+.6,track.length)-.6;if(gap>reach||gap<-.6)continue;
    for(let d=Math.max(.2,gap-.4);d<Math.min(reach,gap+1.8);d+=.3){
      const p=track.pose(car.distance+d,car.lane),dx=w.x-p.x,dy=w.y-p.y,along=dx*p.tx+dy*p.ty;
      if(Math.abs(along)<=.16&&Math.abs(dx*p.ty-dy*p.tx)<.17&&Math.abs(w.z-p.z-.077)<.2){nearest=Math.min(nearest,d);break;}
    }
  }
  return nearest;
}
/** Metres to the first toy block standing on this car's slot. */
export function blockAhead63(track,car){
  let nearest=Infinity;const reach=.8+car.speed*1.1;
  for(const b of track.blocks63??[]){
    if(b.hit||Math.hypot(b.x-car.pose.x,b.y-car.pose.y)>reach+.5)continue;
    for(let d=.2;d<reach;d+=.25){
      const p=track.pose(car.distance+d,car.lane),dx=b.x-p.x,dy=b.y-p.y;
      if(Math.abs(dx*p.tx+dy*p.ty)<=.13&&Math.abs(dx*p.ty-dy*p.tx)<.08+b.size&&b.floor-p.z<.4){nearest=Math.min(nearest,d);break;}
    }
  }
  return nearest;
}

/** Rivals only produce the same throttle/lane inputs as the human.
 * No teleporting, rank-dependent speed, extra grip, or scripted crashes.
 * Reactions and mistaken corner estimates are seeded for reproducible races. */
export class AIDriver {
  constructor(track, pace = .88, { reaction = 0, errorRate = 0, seed = 8, tactical = false, racecraft = 0, nerve = 1 } = {}) {
    this.track = track; this.pace = pace; this.reaction = reaction; this.errorRate = errorRate;
    this.random = seededRandom(seed); this.tactical = tactical;this.racecraft=clamp(racecraft,0,1);this.nerve=clamp(nerve,0,1);this.pressure=0;this.hold=.35;
    this.throttle = 0; this.thinkIn = 0; this.errorTime = 0; this.errorBoost = 0;
    this.inCorner = false; this.lastGate = -1;
    // Points and branches use their own dice, so a course without them drives as before.
    this.random63=seededRandom((seed^0x63d1)>>>0);this.points63=-1;this.aim63=.95;this.forgets63=false;
    // Written by the race director: choices only, never what the car can do.
    this.direct63=null;this.grudge63=null;
  }
  /** Speed to carry towards the points. Everyone may misjudge the sign. */
  pointsSpeed63(car,response){
    const d=this.track.detour63;if(!d)return Infinity;
    const ahead=mod(d.gate-car.distance,this.track.length);if(ahead>34)return Infinity;
    const key=Math.round((car.distance+ahead)*10);
    if(Math.abs(key-this.points63)>4){
      this.points63=key;const miss=this.errorRate>0?clamp(.05+this.errorRate*.8*(this.direct63?.error??1)+(this.racecraft?0:.10)+this.pressure*(1-this.nerve)*.12,.03,.30):0;
      const wrong=this.random63()<miss,shade=this.random63();
      this.aim63=wrong?1.05+shade*.12:this.errorRate>0?.89+shade*.075:.93;this.forgets63=wrong;
    }
    if(!d.speed||ahead>12)return Infinity;
    const brake=(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass,goal=d.limit*this.aim63;
    return Math.sqrt(goal*goal+2*brake*.72*Math.max(0,ahead-.12-car.speed*response));
  }
  /** One look per shower of blocks: seen or missed, as with a corner. */
  seesBlocks63(){
    const shower=this.track.blocks63[0]?.shower;
    if(shower!==this.shower63){this.shower63=shower;this.sees63=this.random63()>.28+this.errorRate*1.5;}
    return this.sees63;
  }
  /** Give up the slot a chaser is about to use, or the tow he is sitting in. One
   * move per crossover, and only through an open door. */
  covers63(car,cars,next){
    const how=this.grudge63,will=(this.direct63?.defend??0)+(how?.scambio||how?.curva?.45:0);
    for(const other of cars){
      if(other===car||other.state!=='slotted'||other.finishedAt!=null)continue;
      const behind=car.distance-other.distance;if(behind<.6||behind>2.6)continue;
      if(other.ai)continue;
      if(how?.scia&&(other.draft??0)>.35&&samePhysicalLane(this.track,car,other))return true;
      if((other.change?.to??other.lane)===next.to&&other.speed>car.speed-.1&&will>.3&&this.random63()<will)return true;
    }
    return false;
  }
  /** Already on the short side with the fork coming: no overtaking is worth the long way. */
  keepsBranch63(car,next){
    const d=this.track.detour63;if(!d||d.speed||this.forgets63||pairOf(car.lane)!==d.pair||pairOf(next.to)===d.pair)return false;
    return mod(d.gate-car.distance,this.track.length)<16;
  }
  input(car, dt = PHYSICS.fixedStep, cars = []) {
    if (car.state !== 'slotted') { this.fresh63 = 1; this.throttle = 0; this.thinkIn = this.reaction; this.errorTime = 0; return { throttle: 0, switchLane: false }; }
    // Just put back on the road he cannot be hit for a second: use it to clear a
    // wreck lying right there, instead of waiting beside it until the shield ends.
    this.fresh63=Math.max(0,(this.fresh63??0)-dt);
    const corner = Math.abs(car.pose?.curvature || 0) > .13;
    if(this.nerve<1){
      // Someone filling the mirrors: composure drains in about two seconds.
      const chased=cars.some(c=>c!==car&&c.state==='slotted'&&c.finishedAt==null&&car.distance-c.distance>.1&&car.distance-c.distance<1.3);
      this.pressure=clamp(this.pressure+(chased?dt/2:-dt),0,1);
    }
    const plan=this.direct63;
    const slip=this.errorRate*(plan?.error??1)*(1+3*this.pressure*(1-this.nerve));
    if (corner && !this.inCorner && this.random() < slip) {
      // An optimistic estimate lasts until the driver recognises the slide.
      this.errorTime = .35 + this.random() * .55;
      this.errorBoost = .14 + this.random() * .20;
      // A nervous driver lifts later, and now and then too late.
      this.hold=this.nerve<1?.35+(1-this.nerve)*.65*this.random():.35;
    }
    this.inCorner = corner; this.errorTime = Math.max(0, this.errorTime - dt);
    this.thinkIn -= dt;
    let switchLane = false;
    if (this.thinkIn <= 0) {
      this.thinkIn = this.reaction * (plan?.reaction??1) * (.8 + this.random() * .4);
      if(this.racecraft&&car.instability>this.hold)this.errorTime=0;
      // A trained rival drives nearer the same physical limit; this changes only
      // its requested speed, never grip, power, drag or the engine integration.
      const late=this.grudge63?.curva&&this.pressure>.4?.012:0; // passed in a bend last time: brakes later when chased
      const pace = this.pace + (plan?.trim??0) + late + this.racecraft*.024 + (this.errorTime > 0 ? this.errorBoost : 0);
      let target = planSpeed(this.track, car, pace,this.racecraft?(this.reaction*.5+PHYSICS.throttleFall)*this.racecraft:0);
      if(plan?.cruise<1)target=Math.min(target,car.setup.maxSpeed*plan.cruise);
      target=Math.min(target,mergeSpeed51(this.track,car,cars),this.pointsSpeed63(car,this.reaction*1.1+PHYSICS.throttleFall));
      const obstacle=obstacleAdvice51(this.track,car);if(obstacle)target=Math.min(target,obstacle.target);
      // A rival brakes through its throttle input; there is no speed clamp on a human car.
      const gap=trafficAhead(this.track,car,cars);
      if(gap<Math.max(1.4,car.speed*this.reaction+2) && this.errorTime<=0){
        const leader=cars.find(c=>c!==car&&pitTraffic(c)&&samePhysicalLane(this.track,car,c)&&Math.abs(laneGap(this.track,car,c)-gap)<.02);
        if(leader){
          const brake=(car.setup.engineBrake+car.setup.rollingResistance*(car.setup.tyreRollingResistance??1))/car.setup.mass;
          // Close enough to threaten, far enough that the driver being followed
          // still sees his own car: the camera rides in this very space.
          // On a single guide nobody can step aside, so everyone leaves himself a way to stop.
          const room=leader.ai===false&&car.ai?1.25:.38+car.speed*(car.pose?.route?.lanes===1?.13:.06);
          const stopGap=Math.max(0,gap-room-.04-Math.max(0,car.speed-leader.speed)*this.reaction);
          target=Math.min(target,Math.sqrt(Math.max(0,leader.speed**2+2*brake*stopGap)));
          if(gap<room+1.02)target=Math.min(target,Math.max(0,leader.speed+(gap-room)*2.0));
        }
      }
      let blocked=false;
      if(this.tactical){
        const seen=wreckAhead63(this.track,car,cars);
        if(seen<Infinity&&!(this.fresh63>0&&seen<1.3)){blocked=true;target=Math.min(target,Math.sqrt(2*(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass*.8*Math.max(0,seen-.42-car.speed*this.reaction)));}
        // Most people see the blocks and nudge them aside slowly; some do not.
        if(this.track.blocks63?.length&&this.seesBlocks63()){const seen=blockAhead63(this.track,car);if(seen<Infinity){blocked=true;const v=2.05;target=Math.min(target,Math.sqrt(v*v+2*(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass*.75*Math.max(0,seen-.3-car.speed*this.reaction)));}}
        const p=car.pose;
        for(const other of cars){
          const wreck=other.crash;if(!wreck||other.state!=='derailed'||Math.abs(wreck.z-p.z-.077)>.20)continue;
          const dx=wreck.x-p.x,dy=wreck.y-p.y,forward=dx*p.tx+dy*p.ty;
          if(this.fresh63>0&&forward<1.3)continue;
          if(forward<=0||forward>Math.min(2.8,.48+car.speed*.58)||Math.abs(dx*p.ty-dy*p.tx)>.16)continue;
          blocked=true;
          const decel=(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass;
          target=Math.min(target,Math.sqrt(2*decel*Math.max(0,forward-.34)));
        }
      }
      car.targetSpeed = target;
      if(this.racecraft){
        const cfg=car.setup;
        const v=car.speed,brake=cfg.engineBrake*Math.min(1,v/.65);
        const motor=cfg.motorForce*(1+.80*Math.max(0,1-v/1.8)**2)*Math.max(0,1-v/cfg.maxSpeed);
        const load=cfg.rollingResistance*(cfg.tyreRollingResistance??1)+cfg.aerodynamicDrag*v*v+cfg.skidDrag*car.skid+cfg.mass*PHYSICS.gravity*Math.sin(car.pose.pitch||0);
        // Hold the real load with the trigger instead of alternating full gas/brake.
        // Feedback still clips to the same 0..1 input as a human controller.
        const cruise=(load+brake)/(motor+brake);
        this.throttle=clamp(cruise+(target-v)*4,0,1);
      }else this.throttle = car.speed < target - .06 ? 1 : car.speed > target + .03 ? 0 : clamp(.48 + (target - car.speed) * 4, 0, 1);
      // Recovery is a throttle decision, never an override of the physics.
      if (car.instability > (this.racecraft ? Math.max(.70,this.errorTime>0?this.hold:0) : .92)) this.throttle = 0;
      if (this.tactical && !car.change && !car.switchQueued) {
        const next=getNextLaneGate(this.track,car),ahead=next?.distance??Infinity;
        const gateKey = Math.round((car.distance + ahead) * 10);
        if (ahead < (this.racecraft?3.2:1.8) && gateKey !== this.lastGate) {
          const stay=this.racecraft&&!blocked&&this.keepsBranch63(car,next);
          switchLane=this.racecraft?!stay&&(preferRacingLine(this.track,car,cars,next,{blocked,gap,skill:this.racecraft,forgets:this.forgets63})||this.covers63(car,cars,next)&&raceLaneClear(this.track,car,cars,next)):
            (blocked||gap<2.8) && passingLaneClear(this.track,car,cars);
          if(switchLane)this.lastGate=gateKey;
        }
      }
    }
    return { throttle: this.throttle, switchLane };
  }
}
