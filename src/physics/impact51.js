import {clamp} from '../core/math.js';

/** Rotate the wreck from a real impulse, not from car identity or race rank. */
export function impactImpulse51(car,{nx,ny,speed,vx,vy,material='body',other=null}){
 const c=car.crash;if(!c)return;
 const lateral=nx*Math.sin(c.angle)-ny*Math.cos(c.angle),sign=Math.sign(lateral)||Math.sign(c.spin)||1;
 if(Number.isFinite(vx))c.vx=vx;if(Number.isFinite(vy))c.vy=vy;
 c.rollSpeed=sign*clamp(2+speed*(1.1+Math.abs(lateral)*2),2,11);
 c.spin=sign*clamp(speed*Math.abs(lateral)*1.5,.15,5.5);
 // Redirect part of the closing energy already lost by the .16 restitution
 // into a short hop. At a 3.5m/s hit this clears the rotating sill; the old
 // two-centimetre hop damped the roll against the ground before it could tip.
 c.vz=Math.max(c.vz,Math.min(1.9,speed*.46));
 c.hit=true;c.other=other;c.contacts=(c.contacts||0)+1;
 c.lastContact={serial:c.contacts,x:c.x+nx*.08,y:c.y+ny*.08,z:c.z+.035,floorZ:c.z-.077,speed,material,part:'body'};
}
