// Prints the table PLANS63 of src/track/detour63.js. Run it only when a course changes:
// node tests/helpers/detour-plan63.mjs
import {createTrack} from '../../src/track/catalog.js';
import {installDetour63,needsCrossover63,DETOUR63} from '../../src/track/detour63.js';
import {installChicane52} from '../../src/track/chicanes52.js';
import {carSetup} from '../../src/game/setup.js';
import {careerLevels62} from '../../src/game/ladder62.js';
import {roadShape63,roadTime63} from '../../src/ai/ideal63.js';
import {PHYSICS} from '../../src/core/config.js';
import {mod} from '../../src/core/math.js';

export const COST63=[.8,1.05,1.15,1.25,1.3,1.4,1.45,1.5],BEND63=[.62,.72,.76,.80,.82,.84,.86,.88],LIFT63=[.90,.87,.86,.85,.84,.83,.82,.81];
/** The first race teaches the road, the second the single guide: no fork there. */
export const wants63=(id,route)=>id>3&&(route.lanes===1||route.kind==='split');
export const fairCar63=(world,round)=>{const setup=carSetup('club',careerLevels62({motor:1,grip:1,brake:1,brush:1,gearing:1,diffuser:1},world,round));return {setup,grip:setup.gripForce*.94};};
export const crossover63=pair=>pair?2:1;
/** Closest other road, pit lane included, to the outer edge of the long branch. */
export function room63(track){
 const f=track.fork,L=track.length,wide=f.side63>0?3:0;let best=99;
 for(let q=0;q<L;q+=.35){
  if(mod(q-f.start,L)<=f.length||mod(q-f.end,L)<3.2||mod(f.start-q,L)<3.2)continue;
  const o=track.sample(q),pit=track.pitLane&&q>track.pitLane.entry-1&&q<track.pitLane.exit+1?.9:0;
  for(let s=f.start+1;s<f.end-1;s+=.35){const p=track.pose(s,wide);if(Math.abs(o.z-p.z)<.95)best=Math.min(best,Math.hypot(o.x-p.x,o.y-p.y)-pit);}
 }
 return best;
}
export function shape63(track){
 const f=track.fork,d=track.detour63;let bend=0,most=0,least=9;
 for(let s=d.gate;s<d.end;s+=.08)for(const lane of track.lanes){const p=track.pose(s,lane);bend=Math.max(bend,Math.abs(p.curvature));most=Math.max(most,p.metric);least=Math.min(least,p.metric);}
 return {bend,most,least,gap:f.gap};
}
/** Seconds a fair driver in a fair car loses on the long branch. */
export function price63(track,car){
 const f=track.fork,d=track.detour63,time=pair=>roadTime63(roadShape63(track,{from:f.start-1.2,to:f.end+7,step:.15,lane:crossover63(pair)}),car.setup,car.grip,.95,{v0:d.limit||4});
 return time(1-d.pair)-time(d.pair);
}
export function gateSpeed63(track,car,id){
 const at=track.detour63.gate,shape=roadShape63(track,{from:at-14,to:at+.3,step:.15}),v=new Float64Array(shape.n+1);roadTime63(shape,car.setup,car.grip,.97,{v0:4.2,profile:v});
 return Math.round(Math.max(2.5,Math.min(4.6,v[shape.n-2]*LIFT63[Math.floor(id/10)]))*3.6*PHYSICS.modelScale/5)*5;
}
function plan(id){
 const base=createTrack(0,{career:id,lanes:4});delete base.detour63;delete base.monorail63;
 const {world,round}=base.career,car=fairCar63(world,round);let best=null;
 const fresh=()=>{const t=createTrack(0,{career:id,lanes:4});return t;};
 const probe=fresh(),r0=probe.routes49,single=r0.lanes===1,full=r0.tail63??r0.end;
 if(!wants63(id,r0))return null;
 const own=probe.switches.find(g=>g.id===163),start=own?own.start-.3:r0.start;probe.switches=probe.switches.filter(g=>g!==own);
 const plain=probe.switches.filter(g=>g.id<200),gap0=needsCrossover63(probe,{start,kind:r0.kind})?4.2:0,free=full-start-r0.ramp-DETOUR63.tail-gap0-(single?DETOUR63.throat+DETOUR63.mono:0);
 const saved={route:{start,end:full,ramp:r0.ramp,kind:r0.kind,lanes:r0.lanes}};probe.routes49={...saved.route};installChicane52(probe);saved.chicane=probe.chicane52;
 for(let length=Math.min(free,single?Math.max(9,(full-r0.start)*.56):22);length>=7;length-=length>9.5?1.1:.4)for(const side of round%2?[1,-1]:[-1,1])for(let gap=Math.min(4.4,length*.36);gap>=1.1;gap-=.15){
  const t=probe;t.switches=[...plain];t.routes49={...saved.route};t.chicane52={...saved.chicane};t.fork=null;t.detour63=undefined;
  const row=[Number(length.toFixed(1)),Number(gap.toFixed(2)),side];installDetour63(t,[...row,240]);
  const m=shape63(t);if(m.bend>BEND63[world]||m.most>1.9||m.least<.68)continue;
  const kmh=single?gateSpeed63(t,car,id):0;t.detour63.limit=kmh/3.6/18;
  const cost=price63(t,car);if(cost>COST63[world]*1.15)continue;
  if(room63(t)<DETOUR63.clear)continue;
  const score=t.detour63.extra-Math.max(0,COST63[world]*.8-cost)*4;
  if(cost>.5&&t.detour63.extra>.6&&(!best||score>best.score+.05))best={score,row:single?[...row,kmh]:row,cost,extra:t.detour63.extra,...m};
  break;
 }
 return best;
}
if(process.argv[1]?.endsWith('detour-plan63.mjs')){
 const out=[];for(let id=0;id<80;id++){const p=plan(id);if(p){out.push(` ${id}:[${p.row.join(',')}]`);console.error(id,p.row.join(' '),'costo',p.cost.toFixed(2),'metri',p.extra.toFixed(2),'curva',p.bend.toFixed(2),'metrica',p.least.toFixed(2),p.most.toFixed(2));}else console.error(id,'-');}
 console.log(out.join(',\n'));
}
