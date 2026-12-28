import { surfaceGrip } from '../track/conditions.js';
import { collideBarriers } from './barriers.js';
import { createLandscape } from '../track/landscape.js';
import { PHYSICS } from '../core/config.js';
import { clamp } from '../core/math.js';
import { updateGrip, bodyPose } from './grip.js';
import {SLIPSTREAM} from './slipstream53.js';
import {turboForce,boostSpeed} from './turbo53.js';
import {absorbHit} from '../game/powers53.js';
import {launchJump51,advanceJump51} from './jump-flight51.js';

const SURFACE_FILMS=new Set(['damp','ice','water','oil']);

/** Slowest speed (m/s) that keeps a car pressed on the top of a loop, and the restart distance before it. */
export const LOOP_HOLD=1.15,LOOP_RUN_UP=2;
/** The powered guide of a loop. It drags a car up while its driver asks for
 * power, forgets a short lift of the finger, and lets go of who gives up. */
export const LOOP_GUIDE61=Object.freeze({speed:2.1,pull:9,memory:.9,half:.45,hang:.4,stalled:.4,runUp:2.2});

export const lateralDemand = (speed, curvature, mass = PHYSICS.mass) => mass * speed * speed * Math.abs(curvature);
export const safeSpeed = (curvature, force = PHYSICS.gripForce, bank = 0) => Math.abs(curvature) < 1e-9
  ? Infinity : Math.sqrt(Math.max(0,force + PHYSICS.mass * PHYSICS.gravity * Math.sin(bank)*Math.sign(curvature)) / (PHYSICS.mass * Math.abs(curvature) * Math.cos(bank)));

/** Pure simulation service: no DOM, renderer, clock or persistence dependency. */
export class PhysicsEngine {
  constructor(track) { this.track = track; }
  /** The magnets let go. Restart with room to build speed. */
  fall61(car,pose){
    const zone=this.track.base?.stunts53?.find(z=>z.kind==='loop'&&pose.s>=z.start&&pose.s<=z.end)??this.track.base?.loopZone;
    this.derail(car,pose);car.crash.vz=0;car.crash.fell=true;car.loopFalls=(car.loopFalls??0)+1;
    if(zone)car.distance-=pose.s-zone.start+LOOP_RUN_UP;
    return 'derail';
  }

  changeLane(car) {
    if (car.state !== 'slotted' || car.airborne || car.change || !this.track.switchAt(car.distance)) return false;
    const gate = this.track.switchAt(car.distance);
    const target=this.track.switchTarget?.(gate,car.lane)??1-car.lane;
    if(target===car.lane)return false;
    const local = this.track.sample(car.distance).s;
    car.change = { from: car.lane, to: target, start: car.distance, length: gate.end - local };
    return true;
  }

  derail(car, pose) {
    if(car.state==='derailed'||car.finishedAt!==null||car.eliminatedAt!=null)return;
    const body = bodyPose(pose, car.driftAngle),slip=Math.min(.8,Math.abs(car.driftAngle||0));
    const flight=car.airborne;car.airborne=null;
    car.state = 'derailed'; car.recoverIn = PHYSICS.recoverySeconds*(car.passives?.includes('meccanico')?.55:1); car.crashes++;
    car.crash = { x: body.x, y: body.y, z: pose.z + 0.077, vx: pose.tx * car.speed,
      vy: pose.ty * car.speed, launchAngle:body.angle, roll:0, rollSpeed:(2+car.speed*(1.4+slip*2.8))*(car.driftAngle<0?-1:1), vz: Math.min(1.38,.22+car.speed*.16+slip*.30), angle: body.angle,
      spin: -Math.sign(pose.curvature || 1) * car.speed * (.60+slip*2.3), bridge: pose.bridge };
    if(flight){car.crash.vx=flight.vx;car.crash.vy=flight.vy;car.crash.vz=flight.vz-PHYSICS.gravity*flight.elapsed;}
    // Keep centreline distance fixed: a crash cannot advance checkpoint/lap progress.
    // A crash in a switch returns to its original lane at the SAME position.
    car.change = null; car.switchQueued = false; car.speed = 0; car.throttle = 0; car.skid = 0;
  }

  step(car, throttle, dt) {
    if (car.finishedAt !== null) return null;
    if (car.state === 'derailed') {
      const c = car.crash, previous={x:car.crash.x,y:car.crash.y,z:car.crash.z};
      const fade = Math.exp(-PHYSICS.slideFriction * dt);
      const travel=(1-fade)/PHYSICS.slideFriction;
      c.x += c.vx * travel; c.y += c.vy * travel;
      c.vx *= fade; c.vy *= fade;
      const rollFade=Math.exp(-.54*dt);
      c.roll=(c.roll||0)+(c.rollSpeed||0)*(1-rollFade)/.54;c.rollSpeed=(c.rollSpeed||0)*rollFade;c.angle += c.spin * travel; c.spin *= fade;
      // The mesh origin is at tyre level. A rolled car rests on a sill or its roof.
      const hullDepth=.086*Math.abs(Math.sin(c.roll))+.122*Math.max(0,-Math.cos(c.roll));
      let floor=0,floorMaterial='earth';
      if(this.track.bounds && this.track.sample){
        this.field??=createLandscape(this.track);
        collideBarriers(c,previous,this.field.nearby(c.x,c.y),this.track.extraWidth??0);
        floor=this.field.height(c.x,c.y);
        for(const p of this.field.nearby(c.x,c.y)){
          if(p.airGap||Math.cos(p.stuntRoll||0)<.8)continue;
          const spread=(p.fork?.offset||0)/2;
          if(Math.abs(p.x-c.x)>.49+spread+(this.track.extraWidth??0)||Math.abs(p.y-c.y)>.49+spread+(this.track.extraWidth??0))continue;
          const offset=(c.x-p.x)*p.nx+(c.y-p.y)*p.ny;
          const deck=p.z+.077-offset*Math.sin(p.bank||0);
          const along=(c.x-p.x)*p.tx+(c.y-p.y)*p.ty;
          if(Math.abs(along)<.24 && Math.abs(offset)+.065>=spread && Math.abs(offset)<((.38+(this.track.extraWidth??0))*(p.route?.roadScale??1)*(p.landingWidth??1)+spread)*Math.cos(p.bank||0)+.06 && deck<=previous.z+.05){
            const roadFloor=deck+.065*Math.abs(Math.sin(p.bank||0));
            if(roadFloor>=floor){floor=roadFloor;floorMaterial='road';}
          }
        }
      }
      c.z+=c.vz*dt-.5*PHYSICS.gravity*dt*dt;c.vz-=PHYSICS.gravity*dt;
      if(c.z<=floor+hullDepth){
        const impact=-c.vz;
        c.z=floor+hullDepth;
        if(impact>.28){
          c.contacts=(c.contacts||0)+1;
          c.lastContact={serial:c.contacts,x:c.x,y:c.y,z:floor,floorZ:floor,speed:impact,material:floorMaterial,
            part:Math.abs(Math.sin(c.roll||0))>.55?'underbody':Math.cos(c.roll||0)<-.25?'body':'rubber'};
        }
        c.vz=impact>.28?impact*.46:0;
        c.rollSpeed*=Math.exp(-3*dt);
        if(impact<.28 && Math.abs(c.rollSpeed)<2.6){
          const rest=Math.round(c.roll/Math.PI)*Math.PI;
          c.rollSpeed+=(rest-c.roll)*32*dt;
        }
      }
      car.recoverIn = Math.max(0, car.recoverIn - dt);
      if (car.recoverIn <= 1e-8) {
        car.state = 'slotted'; car.crash = null; car.recoverIn = 0; car.gripRatio = 0; car.instability = 0; car.driftAngle = 0; car.previousDrift = 0;
        car.pose = this.track.pose(car.distance, car.lane); car.previousPose = car.pose;
        return 'respawn';
      }
      return null;
    }
    if(car.state!=='slotted')return null;
    if(car.airborne)return advanceJump51(car,this.track,dt,this);
    const cfg = car.setup || PHYSICS;
    const requested=clamp(throttle,0,1),response=requested>car.throttle?cfg.throttleRise:cfg.throttleFall;
    car.throttle+=(requested-car.throttle)*(1-Math.exp(-dt/response));
    const v = car.speed;
    // Extra geared stall torque falls away below cruising speed; it also applies on level track.
    const lowSpeedTorque = 1 + .80 * Math.max(0, 1 - v / 1.8) ** 2;
    const before = this.track.pose(car.distance, car.lane, car.change);
    const straight = clamp(1 - Math.abs(before.curvature || 0) / .18, 0, 1);
    const fullPower = clamp((car.throttle - .65) / .35, 0, 1);
    const drive = (1 + .35 * straight * fullPower) * cfg.motorForce * lowSpeedTorque * car.throttle * Math.max(0, 1 - v / (cfg.maxSpeed*boostSpeed(car))) * turboForce(car);
    const fastLift=clamp((v-4.4)/1.8,0,1)*(1-car.throttle);
    const spill=this.track.activeSurface;
    const fouled=spill&&(car.lane===spill.lane||car.change?.to===spill.lane)
      &&before.s>=spill.start&&before.s<=spill.start+spill.length;
    // Thin films change tyre adhesion. Only loose material adds ploughing drag.
    const debrisDrag=fouled&&!SURFACE_FILMS.has(spill.type)?cfg.mass*v*.45:0;
    const resistance = debrisDrag + cfg.rollingResistance*(cfg.tyreRollingResistance??1) + cfg.aerodynamicDrag * v * v * (1-SLIPSTREAM.relief*(car.draft??0))
      + cfg.engineBrake * (1+.48*fastLift) * (1 - car.throttle) * Math.min(1,v/.65) + cfg.skidDrag * car.skid;
    // The stunt modules have a powered magnetic guide for the vertical climb.
    const inLoop=!!before.loopMetric||Math.abs(before.stuntRoll||0)>.02||(before.pitch||0)>.16; // Corkscrews and hard climbs have the same guide.
    const ramp=this.track.jump,runUp=!!ramp?.minSpeed&&before.s<ramp.start&&before.s>ramp.start-LOOP_GUIDE61.runUp;
    car.loopGas=inLoop||runUp?Math.max(car.throttle,(car.loopGas??0)-dt/LOOP_GUIDE61.memory):0;
    const guide=inLoop||runUp?clamp(car.loopGas/LOOP_GUIDE61.half,0,1):0;
    const liftAssist=inLoop && before.pitch>0 ? .78*Math.max(car.throttle,guide) : 0;
    const pull=!runUp && inLoop && guide>.2 && (Math.cos(before.loopPitch??before.pitch??0)<.99||before.stuntRoll) ? Math.max(0,LOOP_GUIDE61.speed*guide-v)*LOOP_GUIDE61.pull
      : runUp && guide>.6 ? Math.max(0,ramp.minSpeed*1.12-v)*LOOP_GUIDE61.pull : 0; // Launch wheels before a jump.
    const gravity = (1-liftAssist)*PHYSICS.gravity*Math.sin(before.pitch || 0);
    car.speed = Math.max(0, v + ((drive - resistance) / cfg.mass-gravity+pull)*dt);
    car.distance += ((v + car.speed) * 0.5 * dt) / before.metric;
    if (car.change && car.distance >= car.change.start + car.change.length) {
      car.lane = car.change.to; car.change = null;
    }
    const jump=this.track.jump;
    if(jump?.ballistic&&before.s<jump.start&&this.track.sample(car.distance).s>=jump.start){
      const start=car.distance-this.track.sample(car.distance).s+jump.start;
      const fraction=clamp((start-(car.distance-((v+car.speed)*.5*dt)/before.metric))/Math.max(1e-9,((v+car.speed)*.5*dt)/before.metric),0,1);
      launchJump51(car,this.track,start,v+(car.speed-v)*fraction);
      return advanceJump51(car,this.track,dt*(1-fraction),this);
    }
    if(jump && before.s<jump.start && this.track.sample(car.distance).s>=jump.start && car.speed<jump.minSpeed){
      // A missed ramp carries the existing vertical velocity; it cannot kick the car upward.
      const vz=car.speed*Math.sin(before.pitch||0);
      this.derail(car,before);car.crash.vz=vz;car.crash.shortJump=true;car.distance-=5;return 'derail';
    }
    const pose = this.track.pose(car.distance, car.lane, car.change);
    // Nobody hangs on a wall: without power the car drops and tries again.
    car.loopStall=pose.loopMetric&&car.speed<LOOP_GUIDE61.stalled&&Math.cos(pose.loopPitch)<.7&&guide<.2?(car.loopStall??0)+dt:0;
    if(car.loopStall>LOOP_GUIDE61.hang){car.loopStall=0;return this.fall61(car,pose);}
    if(pose.loopMetric&&Math.cos(pose.loopPitch)<-.55&&car.speed<LOOP_HOLD&&(car.loopFalls??0)<2&&absorbHit(car))car.speed=LOOP_HOLD*1.6; // The shield carries the car over the crown.
    // Two falls in a row are a lesson; a third would be a wall, so the magnets hold.
    else if(pose.loopMetric&&Math.cos(pose.loopPitch)<-.55&&car.speed<LOOP_HOLD&&(car.loopFalls??0)<2){
      return this.fall61(car,pose);
    }
    if(jump&&!jump.ballistic){const u=(pose.s-jump.start)/jump.length;
      if(u>=0&&u<=1){pose.z+=.32*4*u*(1-u);pose.pitch+=Math.atan(.32*4*(1-2*u)/jump.length);}
    }
    if(car.loopFalls&&this.track.sample(before.s).loopMetric&&!pose.loopMetric)car.loopFalls=0;
    car.pose = pose;
    const horizontalSpeed=car.speed*(pose.horizontalMetric??pose.metric)/pose.metric,bank=pose.bank||0;
    car.lateralForce = Math.max(0,lateralDemand(horizontalSpeed, pose.curvature)*Math.cos(bank)-cfg.mass*PHYSICS.gravity*Math.sin(bank)*Math.sign(pose.curvature));
    car.surfaceGrip=surfaceGrip(this.track,car.distance,car.change?null:car.lane,cfg);
    if (updateGrip(car, pose.curvature, dt) && !absorbHit(car)) { this.derail(car, pose); return 'derail'; }
    return null;
  }
}
