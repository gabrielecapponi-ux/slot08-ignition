import {clamp,mod,smootherstep} from '../core/math.js';
import {PHYSICS} from '../core/config.js';
import {stuntRange} from './stunt-zones53.js';

/** Funnels that became a single guide: from the second world on, never the first. */
export const MONO63=new Set([13,19,23,33,36,39,49,56,59,63,66,73,76,79]);

// Slot identities survive a merge, so no car gains distance or a free lane change.
// Two logical slots physically join in each direction; body contacts still apply.
export function routeProfile49(route,s){
 // A single guide with points keeps its pairs together beyond its own end.
 const end=route?.tail63??route?.end;
 if(!route||s<=route.start||s>=end)return null;
 const entering=s<route.start+route.ramp,leaving=s>end-route.ramp;
 const u=entering?(s-route.start)/route.ramp:leaving?(end-s)/route.ramp:1;
 const progress=smootherstep(clamp(u,0,1)),sign=leaving?-1:1;
 return {progress,first:u>=1?0:sign*30*u*u*(u-1)**2/route.ramp,
  second:u>=1?0:(120*u**3-180*u*u+60*u)/route.ramp**2,
  ...lanesAt63(route,s,progress)};
}
// One slot for everybody; after the points, one slot for each pair.
function lanesAt63(route,s,progress){
 if(route.gate63==null||s<=route.gate63){const lanes=route.lanes??2;return {lanes,roadScale:1-progress*(1-(lanes===1?.21:.35)/.64)};}
 const t=clamp((s-route.gate63)/route.throat63,0,1),spread=smootherstep(t),l=route.throat63;
 return {lanes:2,spread,spreadFirst:30*t*t*(t-1)**2/l,spreadSecond:(120*t**3-180*t*t+60*t)/(l*l),roadScale:1-progress*(1-(.21+.14*spread)/.64)};
}
/** Where the pairs open again, points and branches included. */
export const routeEnd63=route=>route.tail63??route.end;
export function mergedOffset49(lane,route){return route?.lanes===1?0:(lane<2?-PHYSICS.laneOffset:PHYSICS.laneOffset)*(route?.spread??1);}
export function routeSlot49(p,offset,lane){
 return offset+(p.route?.progress??0)*(mergedOffset49(lane,p.route)-(2*lane-3)*PHYSICS.laneOffset);
}
export function samePhysicalLane(track,a,b,distance=a.distance){
 if(a.lane===b.lane||a.change?.to===b.lane||b.change?.to===a.lane)return true;
 const r=routeProfile49(track.routes49,mod(distance,track.length));
 return Boolean(r?.progress>.82&&(r.lanes===1||r.spread<.55||Math.floor(a.lane/2)===Math.floor(b.lane/2)));
}
export function installRoutes49(track){
 if(track.laneCount!==4||(!track.playground&&!(track.variant>=0&&track.variant%6===5)))return;
 const conflict=(a,b,c,d)=>a<d&&b>c;
 const blocked=[];
 const pit=track.pitLane;
 if(pit)blocked.push([pit.entry-2.5,pit.exit+.8]);
 if(track.jump)blocked.push([track.jump.start-Math.max(4,(track.jump.approach??0)+1),track.jump.start+track.jump.length+Math.max(4,(track.jump.landingLength??0)+1)]);
 if(track.base?.rollZone)blocked.push([track.base.rollZone.start-1,track.base.rollZone.end+1]);
 for(const z of track.base?.stunts53??[]){const [a,b]=stuntRange(z);blocked.push([a-1,b+1]);}
 for(const t of track.landmarks??[])blocked.push([t.start-.7,t.end+.7]);
 const lines=[];
 for(const line of track.segments??[]){
  if(line.type!=='line'||line.length<8.5)continue;
  let ranges=[[line.start+.35,line.start+line.length-.35]];
  for(const [a,b] of blocked)ranges=ranges.flatMap(([c,d])=>!conflict(a,b,c,d)?[[c,d]]:[[c,Math.min(a,d)],[Math.max(b,c),d]].filter(([lo,hi])=>hi-lo>=7.8));
  for(const [start,end] of ranges){
   if(end-start<7.8)continue;
   if(Array.from({length:13},(_,i)=>track.sample(start+(end-start)*i/12)).some(p=>p.loopMetric||p.stuntRoll))continue;
   lines.push({start,end,length:end-start});
  }
 }
 lines.sort((a,b)=>b.length-a.length);
 const line=lines[0];if(!line)return;
 const {start,end}=line,ramp=Math.min(3,(end-start)*.30);
 const single=track.career&&([1,4,7].includes(track.career.round)||MONO63.has(track.career.id));
 track.routes49={start,end,ramp,kind:single?'single':'merge',lanes:single?1:2};
 // A deliberate switching opportunity before the funnel. Its ID joins the
 // centre pair, so an outer-slot driver can queue the previous alternating gate.
 const gateStart=start-3.8;
 if(gateStart>0&&!blocked.some(([a,b])=>conflict(gateStart,start,a,b))&&
    !track.tunnels.some(t=>conflict(gateStart,start,t.start,t.end))&&
    !track.switches.some(t=>conflict(gateStart,start,t.start-.1,t.end+.1))&&
    !Array.from({length:24},(_,i)=>track.sample(gateStart+(start-gateStart)*i/23)).some(p=>Math.abs(p.curvature)>.001||p.loopMetric||p.stuntRoll))
  track.switches.push({id:101,start:gateStart,activationEnd:gateStart+.5,end:start-.3});
 track.switches=track.switches.filter(g=>g.end<start||g.start>end);
 track.tunnels=track.tunnels.filter(t=>t.end<start||t.start>end);
 if(track.fork&&conflict(start,end,track.fork.start,track.fork.end))track.fork=null;
 // Long sections fan out into two genuine single-slot bridges and reunite.
 if(!single&&end-start>=15){track.fork={start:start+ramp,end:end-ramp,length:end-start-2*ramp,gap:1.55};track.routes49.kind='split';}
 track.level.subtitle+=' · '+(single?'tutti in monocorsia':track.routes49.kind==='split'?'bivio a corsia singola':'imbuto a due corsie');
}
