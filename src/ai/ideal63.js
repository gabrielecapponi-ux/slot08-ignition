import {safeSpeed} from '../physics/engine.js';
import {PHYSICS} from '../core/config.js';

/** How long the same road takes to different cars and different hands. The
 * course is sampled once; every estimate after that is two short passes over
 * plain numbers. It only informs decisions: no car is ever moved from here. */
export function roadShape63(track,{from=0,to=track.length,step=.3,lane=1}={}){
 const n=Math.max(2,Math.ceil((to-from)/step)),h=(to-from)/n,bend=new Float64Array(n+1),bank=new Float64Array(n+1),run=new Float64Array(n+1),lift=new Float64Array(n+1);
 for(let i=0;i<=n;i++){
  const s=from+h*i,p=track.pose(s,typeof lane==='function'?lane(s):lane);
  // Loops and rolls carry the car on their own guide: they are road, not bends.
  const guided=p.loopMetric||p.stuntRoll;
  bend[i]=guided?0:p.curvature;bank[i]=p.bank||0;run[i]=p.metric*h;lift[i]=guided?0:Math.sin(p.pitch||0);
 }
 return {n,h,bend,bank,run,lift};
}
const push=(c,v,bend)=>{
 const straight=Math.max(0,Math.min(1,1-Math.abs(bend)/.18));
 return ((1+.35*straight)*c.motorForce*(1+.8*Math.max(0,1-v/1.8)**2)*Math.max(0,1-v/c.maxSpeed)-c.rollingResistance*(c.tyreRollingResistance??1)-c.aerodynamicDrag*v*v)/c.mass;
};
/** Seconds needed with `pace` of the grip used in every bend. `v0` null: a flying lap. */
export function roadTime63(shape,setup,maxGrip,pace=1,{v0=null,cruise=1,profile=null}={}){
 const {n,bend,bank,run,lift}=shape,c=setup,brake=(c.engineBrake+c.rollingResistance)/c.mass,grip=maxGrip*(1-c.powerGripLoss*.55),top=c.maxSpeed*.96*cruise;
 const v=profile??new Float64Array(n+1);
 for(let i=0;i<=n;i++)v[i]=Math.min(top,safeSpeed(bend[i],grip,bank[i])*pace);
 for(let turn=0;turn<(v0===null?2:1);turn++){
  if(v0===null)v[n]=Math.min(v[n],v[0]);
  for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*brake*run[i]));
  v[0]=v0===null?Math.min(v[0],v[n]):Math.min(v[0],v0);
  for(let i=0;i<n;i++){const a=push(c,v[i],bend[i])-PHYSICS.gravity*lift[i]*.6;v[i+1]=Math.min(v[i+1],Math.sqrt(Math.max(.09,v[i]**2+2*a*run[i])));}
 }
 let time=0;for(let i=0;i<n;i++)time+=run[i]/Math.max(.3,(v[i]+v[i+1])/2);
 return time;
}
