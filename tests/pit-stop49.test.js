import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';
import {pitPose49} from '../src/track/pit-lane49.js';
import {PIT_RULES,PitStops49} from '../src/game/pit-stop49.js';
import {RaceSession} from '../src/game/session.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {AIDriver} from '../src/ai/driver.js';
import {RACE} from '../src/core/config.js';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {buildPit49}=await import('../src/render/pit49.js');
import {pitStatus49} from '../src/ui/pit-status49.js';

const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
function fixture({lane=0,ai=false}={}){
 const track=createTrack(0,{lanes:4}),events=[],pits=new PitStops49(track,{onEvent:e=>events.push({...e})});
 const car=createCar({lane,ai});car.pose=track.pose(car.distance,lane);pits.reset(car);
 return{track,pits,car,events};
}
function request(f){f.car.crashes=3;f.pits.observe(f.car,0);}
function enter(f){request(f);const {car,pits}=f;car.lane=car.pit.exitLane;car.distance=car.pit.entryDistance;car.speed=1.5;car.pose=f.track.pose(car.distance,car.lane);assert.ok(pits.capture(car,car.distance-.01,0,0,[car]));}

test('all 100 campaign tracks, 15 free tracks, 8 worlds and both stunts have an upright clear pit road',()=>{
 const tracks=[...Array.from({length:100},(_,i)=>createTrack(i%15,{variant:i,lanes:4})),...Array.from({length:15},(_,i)=>createTrack(i,{lanes:4})),...PLAYGROUNDS.map(p=>createTrack(0,{playground:p.id,lanes:4})),...['masone','riviera'].map(stunt=>createTrack(0,{stunt,lanes:4}))];
 for(const track of tracks){const p=track.pitLane;assert.ok(p,track.level.name);assert.ok(p.entry>.08&&p.entry<p.stall&&p.stall<p.exit&&p.exit<track.length-.2);
  for(let s=p.entry-2;s<p.exit;s+=.2){const q=track.sample(s);assert.ok(Math.abs(q.curvature)<.001);assert.ok(!q.loopMetric&&!q.stuntRoll&&!q.tunnel);assert.ok((q.fork?.offset??0)<.001);assert.ok(!q.route?.progress);}
  assert.ok(!track.switches.some(g=>g.start<p.exit&&g.end>p.entry-2));
 }
});
test('three separate derails request repair; duplicate calls, bounces and light contacts never double-count',()=>{
 const f=fixture(),engine=new PhysicsEngine(f.track),{car,pits}=f;
 for(let i=1;i<=3;i++){
  car.state='slotted';car.crash=null;car.speed=2;engine.derail(car,car.pose);engine.derail(car,car.pose);
  pits.observe(car,i);for(let tick=0;tick<120;tick++){car.crash.contacts=tick;car.contactUntil=tick+.3;pits.observe(car,i+tick/120);}
  assert.equal(car.crashes,i);assert.equal(car.pit.damage,i);near(car.pit.health,1-i/3);
 }
 assert.equal(car.pit.phase,'requested');assert.equal(f.events.filter(e=>e.type==='pit-required').length,1);
});
test('repair holds the same position for exactly 5.000 simulated seconds at 30, 60 and 120 Hz, for AI and humans',()=>{
 for(const hz of [30,60,120])for(const ai of [false,true]){
  const f=fixture({ai});enter(f);let time=0,parked=null;
  for(let i=0;i<hz*15&&f.car.pit.phase!=='none';i++){
   const phase=f.car.pit.phase;if(phase==='repairing')parked??=f.car.distance;
   time+=1/hz;f.pits.advance(f.car,1/hz,time,[f.car]);
   if(phase==='repairing'&&f.car.pit.phase==='repairing'){near(f.car.distance,parked);assert.equal(f.car.speed,0);}
  }
  const start=f.events.find(e=>e.type==='pit-stop'),done=f.events.find(e=>e.type==='pit-repaired');
  near(done.time-start.time,PIT_RULES.repairSeconds);assert.equal(f.car.pit.stops,1);assert.equal(f.car.pit.health,1);assert.equal(f.car.state,'slotted');near(f.car.distance,f.car.pit.exitDistance);assert.equal(f.car.crashes,3);
 }
});
test('service poses meet the actual outer slots continuously and preserve progress across later laps',()=>{
 for(const lane of [0,3]){
  const f=fixture({lane}),{track,car}=f;car.distance=track.length*2+.1;request(f);const p=car.pit;
  assert.equal(p.side,lane===0?-1:1);
  for(const s of [p.entryDistance,p.exitDistance]){const a=pitPose49(track,s,p),b=track.pose(s,lane);near(a.x,b.x);near(a.y,b.y);near(a.z,b.z);near(a.angle,b.angle);}
  const a=pitPose49(track,p.stallDistance-1e-6,p),b=pitPose49(track,p.stallDistance+1e-6,p);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<3e-6);
 }
});
test('service crossover is one adjacent lane, uses real lane-change geometry, and yields to traffic',()=>{
 for(const lane of [1,2]){
  const f=fixture({lane}),{car,pits,track}=f;request(f);car.distance=car.pit.entryDistance-1.8;car.pose=track.pose(car.distance,lane);car.speed=1.4;
  const blocker=createCar({id:'block',lane:car.pit.exitLane,start:car.distance});blocker.speed=1.4;blocker.pose=track.pose(blocker.distance,blocker.lane);
  pits.input(car,{throttle:1},[car,blocker]);assert.equal(car.change,null);
  pits.input(car,{throttle:1},[car]);assert.equal(Math.abs(car.change.to-car.change.from),1);assert.equal(car.state,'slotted');
  const start=track.pose(car.distance,car.lane,car.change);near(start.x,car.pose.x);near(start.y,car.pose.y);
 }
});
test('eight cars can queue on one service slot without stacking and all receive five seconds',()=>{
 const f=fixture(),cars=Array.from({length:8},(_,i)=>createCar({id:'c'+i,lane:0,start:f.track.pitLane.entry}));
 for(const c of cars){f.pits.reset(c);c.crashes=3;f.pits.observe(c,0);c.pit.entryDistance=c.distance;c.pit.exitDistance=c.distance+f.track.pitLane.exit-f.track.pitLane.entry;c.speed=1.5;}
 // Arrival is staggered, as on a physical single slot. The next car enters once
 // its predecessor has travelled a car length beyond the service gate.
 let entered=0,time=0;const finish=new Set();
 for(let tick=0;tick<120*100&&finish.size<8;tick++){
  time+=1/120;
  if(entered<cars.length&&(entered===0||cars[entered-1].distance>cars[entered].distance+.4)){
   assert.ok(f.pits.capture(cars[entered],cars[entered].distance-.01,0,time,cars));entered++;
  }
  for(const c of cars.slice(0,entered)){f.pits.advance(c,1/120,time,cars.slice(0,entered));if(c.pit.stops===1&&c.pit.phase==='none')finish.add(c.id);}
  const active=cars.filter(c=>c.state==='pit').sort((a,b)=>a.distance-b.distance);
  for(let i=1;i<active.length;i++)assert.ok(active[i].distance-active[i-1].distance>=.35);
 }
 assert.equal(finish.size,8);for(const car of cars){assert.equal(car.pit.stops,1);const events=f.events.filter(e=>e.car===car);near(events.find(e=>e.type==='pit-repaired').time-events.find(e=>e.type==='pit-stop').time,5);}
});
test('pause freezes pit timer, damage and race time; reset clears damage for every driver',()=>{
 const s=new RaceSession();s.status='running';const c=s.player;c.crashes=3;s.pits.observe(c,0);c.distance=c.pit.entryDistance;c.speed=1.5;s.pits.capture(c,c.distance-.01,0,0,s.cars);s.pits.advance(c,6,6,[c]);assert.equal(c.pit.phase,'repairing');
 const remaining=c.pit.remaining,distance=c.distance;s.pause();s.update(20,{throttle:1});near(c.pit.remaining,remaining);near(c.distance,distance);assert.equal(s.elapsed,0);
 s.reset();for(const car of s.cars){assert.equal(car.pit.health,1);assert.equal(car.pit.damage,0);assert.equal(car.pit.stops,0);}
});
test('time, qualifying, tutorial, elimination and already finished drivers do not acquire a pit obligation',()=>{
 for(const mode of ['time','elimination']){const f=fixture();f.pits=new PitStops49(f.track,{mode});request(f);assert.equal(f.car.pit.phase,'none');}
 const f=fixture();f.car.crashes=3;f.pits.observe(f.car,1,false);assert.equal(f.car.pit.phase,'none');f.car.crashes=6;f.car.finishedAt=3;f.pits.observe(f.car,4);assert.equal(f.car.pit.phase,'none');
 const s=new RaceSession();s.reset('campaign');s.beginQualifying();s.status='running';s.player.crashes=3;s.update(1/120,{throttle:0});assert.equal(s.player.pit.phase,'none');s.beginTutorial();s.player.crashes=3;s.update(1/120,{throttle:0});assert.equal(s.player.pit.phase,'none');
});
test('new service and route rules have a separate record namespace without replacing the physics version',()=>{
 const session=new RaceSession();assert.match(session.recordKey,/^physics46:club14:rules49:race:/);
});
test('time and tutorial retain their original unreserved course and generated hazards',()=>{
 const session=new RaceSession({hazards:true});session.reset('time');assert.equal(session.track.pitLane,undefined);
 assert.deepEqual(session.track.switches,session.track.base.switches);session.beginTutorial();assert.equal(session.track.pitLane,undefined);
 session.reset('race');assert.ok(session.track.pitLane);
});
test('a complete real race with a required pit stop earns only actual laps and can still finish',()=>{
 const s=new RaceSession();s.difficulty='rookie';s.reset('race');s.status='running';const c=s.player;
 // Isolate service from traffic randomness; every car keeps the same pit rules.
 s.cars=s.cars.slice(0,1);c.crashes=3;const driver=new AIDriver(s.track,.83);let last=c.distance,pitSeen=false;
 for(let i=0;i<120*90&&s.status==='running';i++){
  s.update(1/120,driver.input(c));assert.ok(c.distance>=last-1e-9);assert.ok(c.distance-last<.15);last=c.distance;
  if(c.state==='pit'){pitSeen=true;assert.equal(c.laps,0);}
 }
 assert.ok(pitSeen);assert.equal(c.pit.stops,1);assert.equal(c.laps,RACE.laps);assert.equal(c.lapTimes.length,RACE.laps);assert.equal(s.status,'finished');assert.ok(c.finishedAt>20);
});
test('host frame schedules 30/60/120 Hz produce identical pit clocks, distance, laps and damage',()=>{
 const runs=[30,60,120].map(hz=>{
  const s=new RaceSession();s.cars=s.cars.slice(0,1);s.status='running';s.player.crashes=3;let acc=0;
  for(let frame=0;frame<hz*25;frame++){acc+=1/hz;while(acc>=1/120-1e-10){s.update(1/120,{throttle:.65});acc-=1/120;}}
  const c=s.player;return{distance:c.distance,phase:c.pit.phase,remaining:c.pit.remaining,stops:c.pit.stops,damage:c.pit.damage,laps:c.laps,time:s.elapsed};
 });
 assert.deepEqual(runs[0],runs[1]);assert.deepEqual(runs[1],runs[2]);assert.equal(runs[0].stops,1);
});
test('a mandatory last-lap stop delays the actual result until repaired, without adding a fourth lap',()=>{
 for(const ai of [false,true]){
  const s=new RaceSession(),car=s.player;s.cars=[car];s.status='running';car.ai=ai;
  const driver=new AIDriver(s.track,.83);if(ai)s.drivers.set(car.id,driver);
  car.laps=2;car.crashes=3;car.distance=3*s.track.length+RACE.startDistance-.01;car.speed=1.5;car.pose=s.track.pose(car.distance,0);
  let crossings=0;s.onEvent=e=>{if(e.type==='lap')crossings++;};
  for(let i=0;i<120*90&&car.finishedAt===null;i++)s.update(1/120,driver.input(car));
  assert.equal(car.laps,3);assert.equal(crossings,1);assert.equal(car.pit.stops,1);assert.equal(car.pit.damage,0);
  assert.ok(Number.isFinite(car.pendingFinishAt));assert.ok(car.finishedAt>car.pendingFinishAt+5);assert.equal(car.pit.phase,'none');
 }
});
test('two local players each repair for five seconds and retain independent damage',()=>{
 const s=new RaceSession();s.reset('local2');s.status='running';const times=new Map();
 s.pits.onEvent=e=>{if(e.type==='pit-stop')times.set(e.car.id,e.time);if(e.type==='pit-repaired')near(e.time-times.get(e.car.id),5);};
 for(const car of s.cars)car.crashes=3;
 for(let i=0;i<120*85&&s.status==='running';i++)s.update(1/120,[{throttle:.65},{throttle:.63}]);
 for(const car of s.cars){assert.ok(car.pit.stops>=1);assert.equal(car.pit.damage,0);}assert.equal(times.size,2);
});
test('pit HUD reports repair progress without hiding completed service behind old crash totals',()=>{
 const f=fixture();assert.equal(pitStatus49(f.car),'');request(f);assert.match(pitStatus49(f.car),/OBBLIGATORI/);enter(f);f.pits.advance(f.car,6,6,[f.car]);assert.match(pitStatus49(f.car),/RIPARAZIONE/);assert.ok(f.car.pit.remaining>0&&f.car.pit.remaining<5);
 f.pits.advance(f.car,9,15,[f.car]);assert.equal(pitStatus49(f.car),'');assert.equal(f.car.crashes,3);
});
test('service renderer is finite, bounded to three static draws, private and disposable',()=>{
 const track=createTrack(0,{lanes:4}),a=buildPit49(track),b=buildPit49(track);
 assert.equal(a.children.length,3);assert.equal(a.userData.pit49.sides,2);
 let triangles=0,disposed=0;
 for(const [i,mesh] of a.children.entries()){
  assert.notEqual(mesh.geometry,b.children[i].geometry);assert.notEqual(mesh.material,b.children[i].material);
  const p=mesh.geometry.getAttribute('position');triangles+=p.count/3;assert.ok([...p.array].every(Number.isFinite));assert.ok(mesh.geometry.boundingSphere.radius>0);
  mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);
  mesh.geometry.dispose();mesh.material.dispose();
 }
 assert.ok(triangles<1600);assert.equal(disposed,6);
});
