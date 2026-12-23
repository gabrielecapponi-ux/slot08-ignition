import {absorbHit} from '../game/powers53.js';
import { PHYSICS } from '../core/config.js';
import { bodyPose } from './grip.js';
import {pitTraffic} from '../game/pit-stop49.js';
import {impactImpulse51} from './impact51.js';

// Rectangle SAT in the physical XY plane. Separate bridge decks cannot collide.
export function bodyContact(a,b){
 const p=bodyPose(a.pose,a.driftAngle),q=bodyPose(b.pose,b.driftAngle);
 if(Math.abs(p.z-q.z)>.12||Math.hypot(q.x-p.x,q.y-p.y)>.36)return null;
 const A={x:Math.cos(p.angle),y:Math.sin(p.angle)},B={x:Math.cos(q.angle),y:Math.sin(q.angle)};
 const axes=[A,{x:-A.y,y:A.x},B,{x:-B.y,y:B.x}];let result=null;
 for(const n of axes){
  const radius=t=>PHYSICS.carLength*.5*Math.abs(t.x*n.x+t.y*n.y)+.077*Math.abs(-t.y*n.x+t.x*n.y);
  const dot=(q.x-p.x)*n.x+(q.y-p.y)*n.y,depth=radius(A)+radius(B)-Math.abs(dot);
  if(depth<=0)return null;
  if(!result||depth<result.depth)result={nx:n.x*(dot>=0?1:-1),ny:n.y*(dot>=0?1:-1),depth};
 }
 return result;
}
export function sweptBodyContact51(a,b){
 const pa=a.contactPreviousPose,pb=b.contactPreviousPose;if(!pa||!pb)return null;
 const p=a.pose,q=b.pose;
 if(Math.hypot(p.x-pa.x,p.y-pa.y,p.z-pa.z)>1||Math.hypot(q.x-pb.x,q.y-pb.y,q.z-pb.z)>1)return null;
 const A={x:Math.cos(p.angle),y:Math.sin(p.angle)},B={x:Math.cos(q.angle),y:Math.sin(q.angle)};
 const axes=[A,{x:-A.y,y:A.x},B,{x:-B.y,y:B.x},{x:0,y:0,z:1}];let enter=0,exit=1,normal=null;
 for(const n of axes){
  const radius=t=>PHYSICS.carLength*.5*Math.abs(t.x*n.x+t.y*n.y)+.077*Math.abs(-t.y*n.x+t.x*n.y);
  const span=n.z?.12:radius(A)+radius(B),start=n.z?pb.z-pa.z:(pb.x-pa.x)*n.x+(pb.y-pa.y)*n.y,end=n.z?q.z-p.z:(q.x-p.x)*n.x+(q.y-p.y)*n.y,v=end-start;
  if(Math.abs(v)<1e-10){if(Math.abs(start)>span)return null;continue;}
  const aa=(-span-start)/v,bb=(span-start)/v,lo=Math.min(aa,bb),hi=Math.max(aa,bb);
  if(lo>enter){enter=lo;const sign=v<0?1:-1;normal={nx:n.x*sign,ny:n.y*sign};}exit=Math.min(exit,hi);if(enter>exit)return null;
 }
 return normal?{...normal,depth:0,time:enter}:null;
}
// Sweep both footprints through the last physics tick. The wreck rotates about
// its tyre-level origin, so its centre moves sideways and down as it overturns.
export function hitsWreck(wreck,car,dt){
 const b=bodyPose(car.pose,car.driftAngle), roll=wreck.roll||0;
 const c=Math.cos(roll),s=Math.sin(roll),height=.061,width=.077;
 const wx=Math.cos(wreck.angle),wy=Math.sin(wreck.angle);
 const bx=Math.cos(b.angle),by=Math.sin(b.angle);
 const dx=b.x-(wreck.x-wy*height*s),dy=b.y-(wreck.y+wx*height*s);
 const vx=car.pose.tx*car.speed-wreck.vx,vy=car.pose.ty*car.speed-wreck.vy;
 if(Math.hypot(dx,dy)>PHYSICS.carLength+.18+Math.hypot(vx,vy)*dt)return false;
 let enter=-dt,exit=0;
 function overlaps(distance,velocity,radius){
  if(Math.abs(velocity)<1e-8)return Math.abs(distance)<=radius;
  const t1=(-radius-distance)/velocity,t2=(radius-distance)/velocity;
  enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
  return enter<=exit;
 }
 const dz=b.z+.077+height-(wreck.z+height*c);
 if(!overlaps(dz,(car.pose.grade||0)*car.speed-wreck.vz,height+height*Math.abs(c)+width*Math.abs(s)))return false;
 const wreckWidth=width*Math.abs(c)+height*Math.abs(s);
 function axis(x,y){
  const extent=PHYSICS.carLength*.5*(Math.abs(bx*x+by*y)+Math.abs(wx*x+wy*y))
   +width*Math.abs(bx*y-by*x)+wreckWidth*Math.abs(wx*y-wy*x);
  return overlaps(dx*x+dy*y,vx*x+vy*y,extent);
 }
 return axis(wx,wy)&&axis(-wy,wx)&&axis(bx,by)&&axis(-by,bx);
}
export function resolveContacts(track,cars,physics,onEvent=()=>{},time=0){
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
  const a=cars[i],b=cars[j];if(a.rejoinUntil>time||b.rejoinUntil>time||!pitTraffic(a)||!pitTraffic(b)||a.finishedAt!==null||b.finishedAt!==null)continue;
  const contact=bodyContact(a,b)??sweptBodyContact51(a,b);if(!contact)continue;
  const {nx,ny,depth}=contact,va={x:a.pose.tx*a.speed,y:a.pose.ty*a.speed},vb={x:b.pose.tx*b.speed,y:b.pose.ty*b.speed};
  const closing=(va.x-vb.x)*nx+(va.y-vb.y)*ny;
  if(closing>.02){
   const ma=a.setup.mass,mb=b.setup.mass,impulse=1.16*closing/(1/ma+1/mb);
   a.speed=Math.max(0,(va.x-nx*impulse/ma)*a.pose.tx+(va.y-ny*impulse/ma)*a.pose.ty);
   b.speed=Math.max(0,(vb.x+nx*impulse/mb)*b.pose.tx+(vb.y+ny*impulse/mb)*b.pose.ty);
   const lateral=Math.max(Math.abs(nx*a.pose.ty-ny*a.pose.tx),Math.abs(nx*b.pose.ty-ny*b.pose.tx));
   if(closing>1.65||lateral>.48&&closing>.6){
    const aligned=a.pose.tx*b.pose.tx+a.pose.ty*b.pose.ty>.88 && lateral<.42;
    const ahead=(b.pose.x-a.pose.x)*a.pose.tx+(b.pose.y-a.pose.y)*a.pose.ty>0?b:a;
    const attacker=ahead===a?b:a;
    const victims=aligned?[ahead]:closing>2.3||lateral>.48?[a,b]:[b];
    if(aligned)attacker.punted=ahead.id;
    for(const car of victims){
      if(absorbHit(car))continue;
      const direction=car===a?-1:1,velocity=car===a?va:vb,mass=car.setup.mass;
      physics.derail(car,car.pose);if(aligned)car.crash.puntedBy=attacker.id;
      impactImpulse51(car,{nx:nx*direction,ny:ny*direction,speed:closing,vx:velocity.x+nx*direction*impulse/mass,vy:velocity.y+ny*direction*impulse/mass,other:car===a?b.id:a.id});
      if(contact.time!=null){const previous=car.contactPreviousPose;car.crash.x=previous.x+(car.pose.x-previous.x)*contact.time;car.crash.y=previous.y+(car.pose.y-previous.y)*contact.time;car.crash.z=previous.z+(car.pose.z-previous.z)*contact.time+.077;}
      car.contactCrashes=(car.contactCrashes||0)+1;onEvent({type:'derail',car});
    }
   }
   if(time>Math.max(a.contactUntil??-1,b.contactUntil??-1)){
    a.contactUntil=b.contactUntil=time+.30;onEvent({type:'contact',car:a,other:b,speed:closing});
   }
  }
  // Only resolve existing overlap: there is no pre-contact braking or invisible spacing.
  const projection=nx*a.pose.tx+ny*a.pose.ty;
  if(depth>0&&Math.abs(projection)>.55){
   const rear=projection>0?a:b;
   if(rear.state==='slotted'){rear.distance-=(depth+.001)/Math.max(.4,rear.pose.metric);rear.pose=track.pose(rear.distance,rear.lane,rear.change);}
  }
 }
}
