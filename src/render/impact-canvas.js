import {PHYSICS} from '../core/config.js';
import {chipFlight} from '../motion/impact-flight.js';

const origins=new WeakMap();
let motionPreference;

// Insert these polygons into the existing road/car depth sort.
export function appendImpactChips(shapes,car,project){
  const crash=car.crash;
  if(!crash)return;
  motionPreference??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(motionPreference?.matches)return;
  const elapsed=PHYSICS.recoverySeconds-car.recoverIn;
  let origin=origins.get(crash);
  if(!origin){
    origin={x:crash.x,y:crash.y,z:crash.z+.012,heading:crash.launchAngle??crash.angle,
      speed:Math.hypot(crash.vx||0,crash.vy||0),start:elapsed};
    origins.set(crash,origin);
  }
  const age=elapsed-origin.start;
  if(age<0||age>=.96)return;
  const c=Math.cos(origin.heading),s=Math.sin(origin.heading);
  for(let i=0;i<7;i++){
    const p=chipFlight(i,age,origin.speed,{});
    const x=origin.x+c*p.x-s*p.z,y=origin.y+s*p.x+c*p.z,z=origin.z+p.y;
    const rotation=origin.heading+p.rotation,spread=(.012+.002*(i%3))*p.fade;
    const dx=Math.cos(rotation)*spread,dy=Math.sin(rotation)*spread;
    const h=(.004+.003*Math.abs(Math.cos(p.rotation)))*p.fade;
    const points=[project(x-dx,y-dy,z-h),project(x+dx,y+dy,z-h),project(x+dx,y+dy,z+h),project(x-dx,y-dy,z+h)];
    if(points.every(Boolean))shapes.push({points,depth:points[0].depth,
      color:i%3===0?'#42464a':i%3===1?'#bcc8c8':car.color||'#d68743'});
  }
}
