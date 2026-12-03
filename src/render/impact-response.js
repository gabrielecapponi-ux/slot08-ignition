import {chipFlight} from '../motion/impact-flight.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

/** A derailment is a flight, not an impact. Unknown legacy contacts never spark. */
export function impactContact(car,seen=0){
 const crash=car.crash,serial=crash?.contacts||0;
 if(!crash||serial<=seen)return null;
 const physical=crash.lastContact?.serial===serial?crash.lastContact:null;
 const speed=Math.max(0,physical?.speed??Math.hypot(crash.vx||0,crash.vy||0));
 const material=physical?.material??'unknown',part=physical?.part??'body';
 return {serial,x:physical?.x??crash.x,y:physical?.y??crash.y,z:physical?.z??crash.z,
  floorZ:physical?.floorZ??physical?.z??crash.z,speed,material,part,
  strength:clamp((speed-.28)/3,0,1),sparks:part==='underbody'&&(material==='metal'||material==='road')&&speed>.65,
  fragments:speed>.8&&(material!=='earth'||part==='body')};
}

export function debrisOrigin(contact,crash,age,color){
 const rubber=contact.part==='rubber';
 return {x:contact.x,y:contact.floorZ+.008,z:contact.y,start:age,heading:crash.launchAngle??crash.angle??0,
  speed:contact.speed,height:Math.max(0,contact.z-contact.floorZ),strength:.45+.55*contact.strength,
  count:rubber?2+Math.floor(contact.strength*3):3+Math.floor(contact.strength*4),rubber,color:color||'#d68743'};
}

/** Preserve the AE flight profile, extending its first fall for raised rail hits. */
export function fragmentFlight(index,age,origin,target){
 chipFlight(index,age,origin.speed,target);
 if(origin.height>0){
  const launch=.68+(index%4)*.19,gravity=7.8,impact=Math.sqrt(launch*launch+2*gravity*origin.height);
  const first=(launch+impact)/gravity,bounce=2*impact*.41/gravity;
  if(age<first)target.y=Math.max(0,origin.height+launch*age-gravity*age*age/2);
  else{const second=Math.min(bounce,age-first);target.y=Math.max(0,impact*.41*second-gravity*second*second/2);}
 }
 return target;
}
