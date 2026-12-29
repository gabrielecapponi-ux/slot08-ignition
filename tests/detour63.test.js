import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {PLANS63,DETOUR63} from '../src/track/detour63.js';
import {forkGap63} from '../src/track/fork63.js';
import {samePhysicalLane} from '../src/track/routes49.js';
import {Detours63} from '../src/game/detour63.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {createCar} from '../src/physics/car.js';
import {planSpeed} from '../src/ai/line-planner.js';
import {brakingAdvice} from '../src/game/braking-guide.js';
import {wallSite61} from '../src/game/smash61.js';
import {race63,grid63} from './helpers/race63.js';

const ids=Object.keys(PLANS63).map(Number),tracks=new Map(),course=id=>tracks.get(id)??tracks.set(id,createTrack(0,{career:id,lanes:4})).get(id);
const metres=(t,lane,from,to,n=700)=>{let sum=0,a=t.pose(from,lane);for(let i=1;i<=n;i++){const b=t.pose(from+(to-from)*i/n,lane);sum+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);a=b;}return sum;};
test('the wrong branch is longer on the ground, not in a table',()=>{
 assert.ok(ids.length>=40,`${ids.length} courses`);assert.equal(ids.some(id=>id<4),false,'the first races only teach the road');
 for(let w=0;w<8;w++)if(w!==3)assert.ok(ids.filter(id=>Math.floor(id/10)===w).length>=3,`world ${w+1}`);
 for(const id of ids){
  const t=course(id),d=t.detour63,f=t.fork,short=d.pair?2:1,long=d.pair?1:2;
  const a=metres(t,short,f.start,f.end),b=metres(t,long,f.start,f.end);
  assert.ok(b-a>.45,`${id}: ${(b-a).toFixed(2)} m`);assert.ok(Math.abs(b-a-d.extra)<.06,`${id} declared ${d.extra} found ${b-a}`);
  assert.ok(a<f.length*1.02,'the short branch goes straight on');assert.equal(d.metres,Math.round(d.extra*18));
  for(const s of [f.start,f.end])for(const k of ['offset','first','second','third'])assert.ok(Math.abs(forkGap63(f,s)[k])<1e-9);
  for(let s=f.start;s<f.end;s+=.4)for(const l of t.lanes){const p=t.pose(s,l);assert.ok(Math.abs(p.curvature)<.95&&p.metric>.6&&p.metric<2,`${id} ${p.curvature}`);}
 }
});
test('at the points all four slots are one guide, so changing branch moves nobody',()=>{
 for(const id of ids){const t=course(id),d=t.detour63;if(!d.speed)continue;
  const p=t.lanes.map(l=>t.pose(d.gate,l));for(const q of p)assert.ok(Math.hypot(q.x-p[0].x,q.y-p[0].y,q.z-p[0].z)<1e-6&&Math.abs(Math.sin(q.angle-p[0].angle))<1e-6);
  const car=(speed,lane)=>({state:'slotted',speed,lane,distance:d.gate+.02,finishedAt:null,change:null}),r=new Detours63(t),said=[];r.onEvent=e=>said.push(e);
  for(const lane of t.lanes){
   const slow=car(d.limit*.97,lane),fast=car(d.limit*1.04,lane);r.cross(slow,d.gate-.02);r.cross(fast,d.gate-.02);
   assert.equal(Math.floor(slow.lane/2),d.pair);assert.equal(Math.floor(fast.lane/2),1-d.pair);assert.equal(slow.lane%2,lane%2);
   assert.equal(slow.speed,d.limit*.97);assert.equal(fast.speed,d.limit*1.04);assert.equal(slow.distance,d.gate+.02);
  }
  const events=said.filter(e=>e.type==='detour');assert.equal(events.filter(e=>e.perfect).length,4);assert.equal(events.filter(e=>!e.short).length,4);
  assert.equal(r.cross(car(d.limit*.97,0),d.gate+.01),null,'once per passage');
  assert.ok(samePhysicalLane(t,{lane:0,distance:d.gate+.3},{lane:3,distance:d.gate+.3})&&!samePhysicalLane(t,{lane:0,distance:t.fork.start+2},{lane:3,distance:t.fork.start+2}));
 }
});
test('losing the short branch costs about a second of real driving',()=>{
 for(const id of [4,12,24,29,44,57,61,74,78]){
  const t=course(id),d=t.detour63,f=t.fork,physics=new PhysicsEngine(t);
  const run=pair=>{const c=createCar({lane:pair?2:1,start:f.start-1.2});c.pose=t.pose(c.distance,c.lane);c.speed=d.limit??3.4;let time=0;while(c.distance<f.end+6&&time<30){const want=planSpeed(t,c,.9);physics.step(c,c.speed<want?1:0,1/120);time+=1/120;assert.equal(c.state,'slotted');}return time;};
  const lost=run(1-d.pair)-run(d.pair);assert.ok(lost>.35&&lost<2.6,`${id}: ${lost.toFixed(2)} s`);
 }
});
test('the sign appears in time to act, and says which side is short',()=>{
 for(const id of ids){
  const t=course(id),g=new Detours63(t),d=t.detour63,car={state:'slotted',lane:1-d.pair?1:2,distance:d.gate-1,speed:3.5,change:null};
  assert.ok(g.reach>=15);car.distance=d.gate-g.reach+.5;const sign=g.ahead(car);assert.ok(sign&&sign.distance>14&&sign.metres>0&&['destra','sinistra'].includes(sign.side));
  if(d.speed){assert.ok(d.kmh>=160&&d.kmh<=300&&d.kmh%5===0);assert.equal(sign.ready,false);car.speed=d.limit*.9;assert.equal(g.ahead(car).ready,true);}
  // On a divided road the last crossover between the pairs comes after the sign.
  else assert.ok(g.last>.5&&g.last<g.reach-5,`${id}: last crossover ${g.last} m before`);
  car.distance=d.gate+1;assert.equal(g.ahead(car),null);
 }
 let told=0;for(const id of ids)if(course(id).detour63.speed){
  const t=course(id),d=t.detour63,car=createCar({lane:1,start:d.gate-.7});car.pose=t.pose(car.distance,1);car.speed=d.limit*1.2;const advice=brakingAdvice(t,car);
  assert.equal(advice.action,'brake');assert.ok(advice.limit<=d.limit);if(/SCAMBIO A \d+ KM/.test(advice.label))told++;
 }
 assert.ok(told>=8,`${told} courses name the points in the coach`);
});
test('rivals use both branches, and now and then they get it wrong',()=>{
 let short=0,long=0,perfect=0;for(const id of [17,24,57,74])for(const e of race63(id,{seed:3}).events)if(e.type==='detour'&&e.car.ai){e.short?short++:long++;if(e.perfect)perfect++;}
 assert.ok(short>long*2,`${short} short, ${long} long`);assert.ok(long>=3&&perfect>=3,`${long} long, ${perfect} perfect`);
});
test('single guides: many courses, three roles, nobody inside anybody and nobody left there',()=>{
 const roles={};for(let id=0;id<80;id++){const m=course(id).monorail63;if(m)(roles[m.role]??=[]).push(id);}
 assert.equal(Object.values(roles).flat().length,38);assert.deepEqual(Object.keys(roles).sort(),['bivio','imbuto','scia']);assert.ok(Object.values(roles).every(v=>v.length>=8),JSON.stringify(roles));
 for(const id of [1,14,24,36,57,71]){
  // Old rule, unchanged: a car put back on the road may appear inside a queue at a
  // standstill, and leaves it as the queue moves. Two cars on the move never overlap.
  const waits=new Map();let closest=9,worst=0;
  const r=race63(id,{seed:2,each(g,dt){
   const t=g.track,m=t.monorail63,L=t.length,inside=g.cars.filter(c=>c.state==='slotted'&&c.finishedAt==null&&c.eliminatedAt==null&&((c.distance%L)+L)%L>m.start&&((c.distance%L)+L)%L<m.end);
   for(let i=0;i<inside.length;i++)for(let j=i+1;j<inside.length;j++)if([inside[i],inside[j]].every(c=>!((c.rejoinUntil??-9)+2>g.elapsed)&&!(c.ghost>0)&&c.speed>.5))closest=Math.min(closest,Math.abs(inside[i].distance-inside[j].distance)%L);
   for(const c of g.cars){const now=inside.includes(c)?(waits.get(c)??0)+dt:0;waits.set(c,now);worst=Math.max(worst,now);}
  }});
  assert.ok(r.finished);assert.ok(closest>.17,`${id}: ${closest.toFixed(3)} m between two cars`);assert.ok(worst<25,`${id}: ${worst.toFixed(1)} s on the guide`);
 }
});
test('a long single guide throws out the car that kept the tow, a wall never stands on it',()=>{
 const t=course(1),m=t.monorail63,r=new Detours63(t);assert.equal(m.role,'scia');
 const a={state:'slotted',distance:m.end+.01,lane:1,speed:4,draft:.8,turbo:0},b={...a,draft:.1};r.cross(a,m.end-.01);r.cross(b,m.end-.01);assert.ok(a.turbo>.4);assert.equal(b.turbo,0);
 for(let id=0;id<80;id++){const c=course(id),q=c.routes49;if(q)for(let s=q.start;s<(q.tail63??q.end);s+=.5)assert.equal(wallSite61(c,s),false);}
});
test('the player is told the outcome and earns only energy and points',()=>{
 const g=grid63(24);g.start();while(g.status==='countdown')g.update(1/60,{throttle:0});
 const d=g.track.detour63,me=g.player,go=speed=>{me.lane=1;me.distance=d.gate-.01;me.speed=speed;me.pose=g.track.pose(me.distance,1);const before=me.distance;me.distance=d.gate+.01;g.detour63.cross(me,before,g.cars);};
 me.energy=.2;const points=g.skillRun.points;go(d.limit*.97);assert.match(g.notice,/PERFETTO/);assert.ok(me.energy>.3&&g.skillRun.points>points);assert.equal(me.speed,d.limit*.97);
 go(d.limit*.7);assert.equal(g.notice,'LINEA CORTA');go(d.limit*1.2);assert.match(g.notice,/LINEA LUNGA · \+\d+ M/);
 assert.deepEqual(me.branches63,{short:2,long:1,perfect:1});assert.ok(DETOUR63.perfect<1);
});
