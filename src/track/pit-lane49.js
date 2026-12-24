import {clamp,mod,smootherstep} from '../core/math.js';
import {stuntZones} from './stunt-zones53.js';

const intersects=(a,b,c,d)=>a<d&&b>c;
function relocateGates(track,a,b,roofs){
 const keep=track.switches.filter(g=>!intersects(g.start,g.end,a,b)).map(g=>({...g}));
 for(const gate of track.switches.filter(g=>intersects(g.start,g.end,a,b))){
  const span=gate.end-gate.start;let replacement=null;
  for(let start=.4;start+span<track.length-.3;start+=.2){
   const end=start+span;
   if(stuntZones(track).some(stunt=>intersects(start,end,stunt.start-Math.max(3,(stunt.approach??0)+1),(stunt.end??stunt.start+stunt.length)+Math.max(3,(stunt.landingLength??0)+1))))continue;
   if(intersects(start,end,a-.25,b+.25)||keep.some(g=>intersects(start,end,g.start-.2,g.end+.2))||track.tunnels.some(t=>!roofs.includes(t)&&intersects(start,end,t.start-.35,t.end+.35)))continue;
   let safe=true;for(let s=start;s<=end+.05;s+=.15){const q=track.sample(s);if(Math.abs(q.curvature)>.001||q.loopMetric||q.stuntRoll||q.fork?.offset>.001||Math.abs(q.bank||0)>.02){safe=false;break;}}
   if(safe){replacement={...gate,start,end,activationEnd:start+gate.activationEnd-gate.start};break;}
  }
  if(!replacement)return null;keep.push(replacement);
 }
 return keep.sort((x,y)=>x.start-y.start);
}
function relocateRoofs(track,removed,gates,a,b){
 const roofs=track.tunnels.filter(t=>!removed.includes(t)).map(t=>({...t}));
 for(const roof of removed){
  const span=Math.min(3,roof.end-roof.start);let replacement=null;
  for(let start=.4;start+span<track.length-.3;start+=.2){const end=start+span;
   if(intersects(start,end,a-.3,b+.3)||gates.some(g=>intersects(start,end,g.start-.35,g.end+.35))||roofs.some(t=>intersects(start,end,t.start-.3,t.end+.3)))continue;
   let safe=true;for(let s=start;s<=end;s+=.2){const q=track.sample(s);if(q.loopMetric||q.stuntRoll||q.fork?.offset>.001||Math.abs(q.bank||0)>.4||track.jump&&s>track.jump.start-3&&s<track.jump.start+track.jump.length+3){safe=false;break;}}
   if(safe){replacement={...roof,start,end};break;}
  }
  if(!replacement)return null;roofs.push(replacement);
 }
 return roofs;
}
/** Reserve a real upright straight. No service road crosses timing, a roof or a stunt. */
export function installPitLane49(track){
 const lines=track.segments?.filter(s=>s.type==='line'&&s.length>=8.8).map(s=>({start:s.start,length:s.length}))??[];
 if(!lines.length){
  // Analytic ovals/eights expose no segment list. Roofs are considered below.
  let start=null;
  for(let s=.2;s<track.length-.2;s+=.2){
   const p=track.sample(s),safe=Math.abs(p.curvature)<.001&&!p.loopMetric&&!p.stuntRoll&&!(p.fork?.offset>.001)&&Math.abs(p.bank||0)<.02&&Math.abs(p.grade||0)<.10;
   if(safe&&start===null)start=s;
   if((!safe||s+.2>=track.length-.2)&&start!==null){if(s-start>=8.8)lines.push({start,length:s-start});start=null;}
  }
 }
 for(const allowGeneratedRoofs of [false,true])for(const line of lines)for(let start=line.start;start+8.6<=line.start+line.length;start+=1){
  const entry=start+3.6,stall=entry+2.4,exit=entry+4.8;
  if(exit>=track.length-.2||entry<=.2)continue;
  const a=entry-2.2,b=exit+.2;
  const roofs=track.tunnels?.filter(t=>intersects(a,b,t.start,t.end))??[];
  if(roofs.some(t=>!allowGeneratedRoofs||t.kind||track.landmarks?.some(l=>intersects(t.start,t.end,l.start,l.end))))continue;
  if(track.fork&&intersects(a,b,track.fork.start,track.fork.end))continue;
  if(track.jump&&intersects(a,b,track.jump.start-3,track.jump.start+track.jump.length+3))continue;
  let safe=true;
  // Past the exit only a loop or a roll is too close; a gentle bend may begin.
  for(let s=a;s<=exit+.6;s+=.2){const p=track.sample(s);if(s>b?p.loopMetric||p.stuntRoll:Math.abs(p.curvature)>.001||p.loopMetric||p.stuntRoll||p.fork?.offset>.001||Math.abs(p.bank||0)>.02||Math.abs(p.grade||0)>.10){safe=false;break;}}
  if(!safe)continue;
  const gates=relocateGates(track,a,b,roofs);if(!gates)continue;
  const relocated=relocateRoofs(track,roofs,gates,a,b);if(!relocated)continue;
  track.pitLane={entry,stall,exit,bays:8,baySpacing:.4,width:.38,offset:-(track.width/2+.34),reservedStart:line.start,reservedEnd:line.start+line.length};
  track.tunnels=relocated;track.switches=gates;
  return track.pitLane;
 }
 track.pitLane=null;
 return null;
}

/** Same centreline progress as the race; only the lateral service road differs. */
export function pitPose49(track,distance,{entryDistance,stallDistance,exitDistance,fromLane=0,exitLane=fromLane,offset=track.pitLane?.offset??-.7}){
 const entering=distance<entryDistance+1,leaving=distance>exitDistance-1;
 const begin=entering?entryDistance:exitDistance-1,end=entering?entryDistance+1:exitDistance;
 const lane=entering?fromLane:exitLane,p=track.pose(distance,lane),u=clamp((distance-begin)/(end-begin),0,1);
 const f=smootherstep(u),df=30*u*u*(u-1)**2/(end-begin),d=offset-track.laneOffset(lane);
 const shift=d*(entering?f:leaving?1-f:1),slope=entering?d*df:leaving?-d*df:0,bank=p.bank||0;
 const x=p.tx+p.nx*slope,y=p.ty+p.ny*slope,m=Math.hypot(x,y);
 return {...p,s:mod(distance,track.length),x:p.x+p.nx*shift*Math.cos(bank),y:p.y+p.ny*shift*Math.cos(bank),z:p.z-shift*Math.sin(bank),
  tx:x/m,ty:y/m,angle:Math.atan2(y,x),curvature:0,metric:Math.hypot(p.metric,slope),pitch:p.pitch||0,tunnel:null};
}
