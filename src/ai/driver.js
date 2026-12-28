import {getNextLaneGate} from '../track/lane-gate.js';
import {samePhysicalLane} from '../track/routes49.js';
import {pitTraffic} from '../game/pit-stop49.js';
import {preferRacingLine} from './racecraft.js';
import { trafficAhead, passingLaneClear, laneGap } from '../game/club.js';
import { planSpeed } from './line-planner.js';
import { PHYSICS } from '../core/config.js';
import { clamp } from '../core/math.js';
import {obstacleAdvice51} from '../game/obstacles51.js';
import {mergeSpeed51} from './merge51.js';

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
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
  }
  input(car, dt = PHYSICS.fixedStep, cars = []) {
    if (car.state !== 'slotted') { this.throttle = 0; this.thinkIn = this.reaction; this.errorTime = 0; return { throttle: 0, switchLane: false }; }
    const corner = Math.abs(car.pose?.curvature || 0) > .13;
    if(this.nerve<1){
      // Someone filling the mirrors: composure drains in about two seconds.
      const chased=cars.some(c=>c!==car&&c.state==='slotted'&&c.finishedAt==null&&car.distance-c.distance>.1&&car.distance-c.distance<1.3);
      this.pressure=clamp(this.pressure+(chased?dt/2:-dt),0,1);
    }
    const slip=this.errorRate*(1+3*this.pressure*(1-this.nerve));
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
      this.thinkIn = this.reaction * (.8 + this.random() * .4);
      if(this.racecraft&&car.instability>this.hold)this.errorTime=0;
      // A trained rival drives nearer the same physical limit; this changes only
      // its requested speed, never grip, power, drag or the engine integration.
      const pace = this.pace + this.racecraft*.024 + (this.errorTime > 0 ? this.errorBoost : 0);
      let target = planSpeed(this.track, car, pace,this.racecraft?(this.reaction*.5+PHYSICS.throttleFall)*this.racecraft:0);
      target=Math.min(target,mergeSpeed51(this.track,car,cars));
      const obstacle=obstacleAdvice51(this.track,car);if(obstacle)target=Math.min(target,obstacle.target);
      // A rival brakes through its throttle input; there is no speed clamp on a human car.
      const gap=trafficAhead(this.track,car,cars);
      if(gap<Math.max(1.4,car.speed*this.reaction+2) && this.errorTime<=0){
        const leader=cars.find(c=>c!==car&&pitTraffic(c)&&samePhysicalLane(this.track,car,c)&&Math.abs(laneGap(this.track,car,c)-gap)<.02);
        if(leader){
          const brake=(car.setup.engineBrake+car.setup.rollingResistance*(car.setup.tyreRollingResistance??1))/car.setup.mass;
          // Close enough to threaten, far enough that the driver being followed
          // still sees his own car: the camera rides in this very space.
          const room=leader.ai===false&&car.ai?1.25:.38;
          const stopGap=Math.max(0,gap-room-.04-Math.max(0,car.speed-leader.speed)*this.reaction);
          target=Math.min(target,Math.sqrt(Math.max(0,leader.speed**2+2*brake*stopGap)));
          if(gap<room+1.02)target=Math.min(target,Math.max(0,leader.speed+(gap-room)*2.0));
        }
      }
      let blocked=false;
      if(this.tactical){
        const p=car.pose;
        for(const other of cars){
          const wreck=other.crash;if(!wreck||other.state!=='derailed'||Math.abs(wreck.z-p.z-.077)>.20)continue;
          const dx=wreck.x-p.x,dy=wreck.y-p.y,forward=dx*p.tx+dy*p.ty;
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
          switchLane=this.racecraft?preferRacingLine(this.track,car,cars,next,{blocked,gap,skill:this.racecraft}):
            (blocked||gap<2.8) && passingLaneClear(this.track,car,cars);
          if(switchLane)this.lastGate=gateKey;
        }
      }
    }
    return { throttle: this.throttle, switchLane };
  }
}
