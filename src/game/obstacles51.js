import {absorbHit} from './powers53.js';
import {clamp,mod} from '../core/math.js';
import {impactImpulse51} from '../physics/impact51.js';
import {surfaceSiteClear} from '../track/environment-rules.js';
import {obstacleMotion52,obstaclePattern52} from './obstacle-motion52.js';

const objectKinds={playroom:['ball','PALLONE IN ARRIVO'],garden:['ball','PALLONE IN ARRIVO'],seaside:['ball','PALLONE DALLA SPIAGGIA'],arcade:['pinball','BIGLIA DEL FLIPPER'],paddock:['tyre','GOMMA IN PISTA'],orbital:['cargo','CONTENITORE IN MOVIMENTO'],underwater:['cargo','CONTENITORE IN MOVIMENTO'],galleon:['barrel','BOTTE IN MOVIMENTO']};

// Continuous relative slab test in the car's oriented frame. No hit through a
// different bridge deck; a fast crossing cannot tunnel between physics ticks.
export function obstacleSweep51(previous,car,from,to,radius){
 const c=Math.cos(car.pose.angle),s=Math.sin(car.pose.angle),dx=car.pose.x-to.x,dy=car.pose.y-to.y;
 const ax=previous.x-from.x,ay=previous.y-from.y;
 const start=[ax*c+ay*s,-ax*s+ay*c,previous.z+.138-from.z],end=[dx*c+dy*s,-dx*s+dy*c,car.pose.z+.138-to.z];
 const radii=[.145+radius,.077+radius,.061+radius];let enter=0,exit=1,axis=0,sign=1;
 for(let i=0;i<3;i++){
  const v=end[i]-start[i];if(Math.abs(v)<1e-10){if(Math.abs(start[i])>radii[i])return null;continue;}
  const a=(-radii[i]-start[i])/v,b=(radii[i]-start[i])/v,lo=Math.min(a,b),hi=Math.max(a,b);
  if(lo>enter){enter=lo;axis=i;sign=v<0?1:-1;}exit=Math.min(exit,hi);if(enter>exit)return null;
 }
 return {time:enter,nx:axis===0?c*sign:axis===1?-s*sign:0,ny:axis===0?s*sign:axis===1?c*sign:0};
}

export class Obstacles51 {
 constructor(track,{seed=808,rhythm={interval:1,warning:1},onEvent=()=>{}}={}){
  this.rhythm=rhythm??{interval:1,warning:1};
  this.track=track;this.seed=seed>>>0;this.onEvent=onEvent;this.previous=new Map();this.motion={};this.from={x:0,y:0,z:0};
  this.state={phase:'idle',type:objectKinds[track.theme]?.[0]??'ball',label:objectKinds[track.theme]?.[1]??'OGGETTO IN PISTA',x:0,y:0,z:0,radius:.12,time:0,warningRemaining:0,serial:0};
  track.obstacles51=this.state;this.nextAt=(4+this.random()*3)*Math.min(1,this.rhythm.interval+.3);
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 spawn(cars,player,time){
  const track=this.track,s=this.state;
  for(let i=0;i<32;i++){
   const ahead=Math.max(8,player.speed*3)+this.random()*10,start=mod(player.distance+ahead,track.length),p=track.sample(start);
   if(start<2||Math.abs(p.curvature)>.035||Math.abs(p.grade||0)>.12||!surfaceSiteClear(track,start-.5,1))continue;
   const pit=track.pitLane;if(pit&&start>pit.entry-2&&start<pit.exit+2)continue;
   if(cars.some(c=>{const gap=mod(start-c.distance,track.length);return c.state==='slotted'&&(gap<Math.max(2,c.speed*1.6)||track.length-gap<1);} ))continue;
   const side=this.random()<.5?-1:1,span=track.width/2+.45,pattern=obstaclePattern52(track.theme,s.serial+1);
   const swing=pattern.motion==='swing',warning=(swing?2:1.5)*this.rhythm.warning;
   Object.assign(s,{phase:'warning',serial:s.serial+1,start,started:time+warning,duration:(swing?2.4:1.9)+this.random()*.5,side,span,cx:p.x,cy:p.y,base:p.z,nx:p.nx,ny:p.ny,tx:p.tx,ty:p.ty,warningRemaining:warning,
    motion:pattern.motion,type:pattern.type??objectKinds[track.theme]?.[0]??'ball',label:pattern.label??objectKinds[track.theme]?.[1]??'OGGETTO IN PISTA',armLength:Math.max(1.7,span*1.35)});
   obstacleMotion52(s,s.started,this.motion);s.x=this.motion.x;s.y=this.motion.y;s.z=this.motion.z;
   this.onEvent({type:'obstacle',phase:'warning',label:s.label,obstacle:s});return true;
  }
  this.nextAt=time+1;return false;
 }
 update(dt,cars,player,physics,time,enabled=true){
  const s=this.state;
  if(!enabled){s.phase='idle';this.previous.clear();return;}
  if(s.phase==='idle'&&time>=this.nextAt)this.spawn(cars,player,time);
  const from=this.from;from.x=s.x;from.y=s.y;from.z=s.z;s.time=time;
  if(s.phase==='warning'){s.warningRemaining=Math.max(0,s.started-time);if(!s.warningRemaining)s.phase='crossing';}
  if(s.phase==='crossing'){
   const m=obstacleMotion52(s,time,this.motion),u=m.u;
   s.x=m.x;s.y=m.y;s.z=m.z;
   if(u>=1){s.phase='idle';this.nextAt=time+(10+this.random()*8)*this.rhythm.interval;}
  }else if(s.phase==='deflected'){
   const t=time-s.hitAt;s.x=s.hitX+s.vx*t;s.y=s.hitY+s.vy*t;s.z=Math.max(s.base+s.radius,s.hitZ+s.vz*t-4.905*t*t);
   if(t>1.0){s.phase='idle';this.nextAt=time+(10+this.random()*8)*this.rhythm.interval;}
  }
  for(const car of cars){
   let previous=this.previous.get(car);if(!previous){previous={x:car.pose.x,y:car.pose.y,z:car.pose.z};this.previous.set(car,previous);}
   if(s.phase==='crossing'&&car.state==='slotted'&&car.finishedAt==null&&!(car.rejoinUntil>time)){
    const hit=obstacleSweep51(previous,car,from,s,s.radius);
    if(hit){
     const m=obstacleMotion52(s,time,this.motion),relative=Math.hypot(car.pose.tx*car.speed-m.vx,car.pose.ty*car.speed-m.vy);
     const vx=car.pose.tx*car.speed,vy=car.pose.ty*car.speed;
     if(relative>2.1&&!absorbHit(car)){physics.derail(car,car.pose);impactImpulse51(car,{...hit,speed:relative,vx:vx*.72,vy:vy*.72,material:s.type==='tyre'||s.type==='ball'?'rubber':'body'});this.onEvent({type:'derail',car});}
     else{car.speed*=.68;car.driftAngle=clamp(car.driftAngle+hit.nx*car.pose.ty*.16-hit.ny*car.pose.tx*.16,-.5,.5);}
     Object.assign(s,{phase:'deflected',hitAt:time,hitX:s.x,hitY:s.y,hitZ:s.z,vx:vx*.55+s.nx*s.side*.6,vy:vy*.55+s.ny*s.side*.6,vz:.65});
     this.onEvent({type:'obstacle-contact',car,label:s.label,objectType:s.type,speed:relative,
      position:{x:from.x+(s.x-from.x)*hit.time,y:from.y+(s.y-from.y)*hit.time,z:from.z+(s.z-from.z)*hit.time},
      material:s.type==='ball'||s.type==='tyre'?'rubber':'body'});
    }
   }
   previous.x=car.pose.x;previous.y=car.pose.y;previous.z=car.pose.z;
  }
 }
}

const prediction={};
export function obstacleAdvice51(track,car){
 const s=track.obstacles51;if(!s||!['warning','crossing'].includes(s.phase))return null;
 const forward=(s.cx-car.pose.x)*car.pose.tx+(s.cy-car.pose.y)*car.pose.ty;
 if(forward<0||forward>Math.max(8,car.speed*3)||Math.abs(s.base-car.pose.z)>.25)return null;
 const arrival=s.time+forward/Math.max(.6,car.speed),u=(arrival-s.started)/s.duration;
 if(u<-.2||u>1.15)return null;
 const lane=(car.pose.x-s.cx)*s.nx+(car.pose.y-s.cy)*s.ny,p=obstacleMotion52(s,arrival,prediction),offset=(p.x-s.cx)*s.nx+(p.y-s.cy)*s.ny;
 if(Math.abs(lane-offset)>.30||p.z-s.radius>car.pose.z+.22)return null;
 const decel=(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass;
 return {distance:forward,target:Math.sqrt(2*decel*Math.max(0,forward-.55))};
}
