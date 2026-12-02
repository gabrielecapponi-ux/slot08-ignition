import {bodyPose} from '../physics/grip.js';

export function angleMix(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}

// Camera and body share the very same interpolated simulation instant.
// A respawn is a discontinuity and must never sweep the car across the scenery.
export function racePose(car,alpha=1){
 const p=car.pose,prev=car.previousPose??p;
 const continuous=car.previousState===undefined||car.previousState===car.state;
 const t=continuous&&Math.hypot(p.x-prev.x,p.y-prev.y,(p.z||0)-(prev.z||0))<1?Math.max(0,Math.min(1,alpha)):1;
 const mix=(a,b)=>(a??0)+((b??0)-(a??0))*t;
 const angle=angleMix(prev.angle,p.angle,t);
 const guide={...p,x:mix(prev.x,p.x),y:mix(prev.y,p.y),z:mix(prev.z,p.z),angle,tx:Math.cos(angle),ty:Math.sin(angle),bank:mix(prev.bank,p.bank),stuntRoll:angleMix(prev.stuntRoll||0,p.stuntRoll||0,t),loopPitch:angleMix(prev.loopPitch||0,p.loopPitch||0,t),pitch:angleMix((prev.pitch||0)+(prev.flipAngle||0),(p.pitch||0)+(p.flipAngle||0),t)};
 return {...guide,guideAngle:angle,...bodyPose(guide,mix(car.previousDrift??car.driftAngle,car.driftAngle))};
}

// A crash uses the same fixed-step interpolation as the racing guide. Snapshot
// discontinuities (derail/respawn/teleport) snap rather than dragging the body
// across the scene. Roll is unwrapped in physics, so do not take a shorter arc:
// that would reverse a tumble each time the body crosses pi.
export function crashPose(car, alpha = 1, target = {}) {
 const c = car.crash;
 if (!c) return null;
 const previous = car.previousCrash;
 const continuous = previous && car.previousState === 'derailed'
   && Math.hypot(c.x - previous.x, c.y - previous.y, c.z - previous.z) < 1;
 const t = continuous ? Math.max(0, Math.min(1, alpha)) : 1;
 const p = continuous ? previous : c;
 target.x = p.x + (c.x - p.x) * t;
 target.y = p.y + (c.y - p.y) * t;
 target.z = p.z + (c.z - p.z) * t;
 target.angle = angleMix(p.angle, c.angle, t);
 target.roll = (p.roll || 0) + ((c.roll || 0) - (p.roll || 0)) * t;
 target.launchAngle = c.launchAngle;
 target.contacts = c.contacts || 0;
 return target;
}
