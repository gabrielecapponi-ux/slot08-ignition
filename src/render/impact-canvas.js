import {PHYSICS} from '../core/config.js';
import {impactContact,debrisOrigin,fragmentFlight} from './impact-response.js';

const origins=new WeakMap();
let motionPreference;

// Insert these polygons into the existing road/car depth sort.
export function appendImpactChips(shapes,car,project){
  const crash=car.crash;
  if(!crash)return;
  motionPreference??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  if(motionPreference?.matches){origins.set(crash,{serial:crash.contacts||0,origin:null});return;}
  const elapsed=PHYSICS.recoverySeconds-car.recoverIn;
  let state=origins.get(crash);
  if(!state){state={serial:0,origin:null};origins.set(crash,state);}
  const contact=impactContact(car,state.serial);
  if(contact){state.serial=contact.serial;if(!state.origin&&contact.fragments)state.origin=debrisOrigin(contact,crash,elapsed,car.color);}
  const origin=state.origin;if(!origin)return;
  const age=elapsed-origin.start;
  if(age<0||age>=.96)return;
  const c=Math.cos(origin.heading),s=Math.sin(origin.heading);
  for(let i=0;i<origin.count;i++){
    const p=fragmentFlight(i,age,origin,{});
    const x=origin.x+c*p.x-s*p.z,y=origin.z+s*p.x+c*p.z,z=origin.y+p.y;
    const rotation=origin.heading+p.rotation,spread=(.010+.002*(i%3))*p.fade*origin.strength;
    const dx=Math.cos(rotation)*spread,dy=Math.sin(rotation)*spread;
    const h=(.004+.003*Math.abs(Math.cos(p.rotation)))*p.fade;
    const points=[project(x-dx,y-dy,z-h),project(x+dx,y+dy,z-h),project(x+dx,y+dy,z+h),project(x-dx,y-dy,z+h)];
    if(points.every(Boolean))shapes.push({points,depth:points[0].depth,
      color:origin.rubber||i%3===0?'#303438':i%3===1?'#777b7b':origin.color});
  }
}
