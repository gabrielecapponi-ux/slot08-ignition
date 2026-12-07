import {clamp} from '../core/math.js';

const SUSPENDED=new Set(['paddock','orbital','underwater','galleon']);
const LABELS={paddock:'CARICO OFFICINA IN OSCILLAZIONE',orbital:'BRACCIO TECNICO IN MOVIMENTO',underwater:'CARICO DELLA CUPOLA IN MOVIMENTO',galleon:'BOTTE SOSPESA IN OSCILLAZIONE'};
/** Fixed schedule by event serial, not by player position or race rank. */
export function obstaclePattern52(theme,serial){
 if(SUSPENDED.has(theme)&&serial%2===0)return{motion:'swing',type:theme==='galleon'?'barrel':'cargo',label:LABELS[theme]};
 if(['playroom','garden','seaside','arcade'].includes(theme)&&serial%2===0)return{motion:'bounce',label:theme==='arcade'?'BIGLIA IN RIMBALZO':'PALLONE IN RIMBALZO'};
 return{motion:'roll'};
}

/** One authoritative analytic pose, also used to predict the head at arrival.
 * The crane is actuated, not a second gravitational simulation. */
export function obstacleMotion52(s,time,out={}){
 const u=clamp((time-s.started)/s.duration,0,1),base=s.base+.077+s.radius;
 let offset=s.side*s.span*(1-2*u),height=base+.035*Math.sin(u*Math.PI*4)**2;
 let lateral=-2*s.side*s.span/s.duration,vertical=.14*Math.PI*Math.sin(u*Math.PI*8)/s.duration;
 if(s.motion==='bounce'){
  // The lob peaks before the centre, then lands and rolls across the far lanes.
  // A full-width symmetric lob would clear every car and never be a hazard.
  const flight=.55,v=Math.min(1,u/flight);
  height=base+4*.42*v*(1-v);vertical=u<flight?4*.42*(1-2*v)/(s.duration*flight):0;
 }else if(s.motion==='swing'){
  const length=s.armLength??1.7,angle=Math.asin(s.span/length)*s.side*(1-2*u),omega=-2*Math.asin(s.span/length)*s.side/s.duration;
  offset=length*Math.sin(angle);height=base+length*(1-Math.cos(angle));
  lateral=length*Math.cos(angle)*omega;vertical=length*Math.sin(angle)*omega;
 }
 out.x=s.cx+s.nx*offset;out.y=s.cy+s.ny*offset;out.z=height;
 out.vx=s.nx*lateral;out.vy=s.ny*lateral;out.vz=vertical;out.u=u;
 return out;
}
