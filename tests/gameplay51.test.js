import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
import {createTrack} from '../src/track/catalog.js';
import {RaceSession} from '../src/game/session.js';
import {createCar} from '../src/physics/car.js';
import {carSetup} from '../src/game/setup.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {launchJump51,advanceJump51} from '../src/physics/jump-flight51.js';
import {resolveContacts,sweptBodyContact51} from '../src/physics/contacts.js';
import {Obstacles51,obstacleSweep51} from '../src/game/obstacles51.js';
const {Obstacles51View}=await import('../src/render/obstacles51.js');
import {drawObstacle51} from '../src/render/obstacles-canvas51.js';
import {surfaceGrip} from '../src/track/conditions.js';
import {surfaceSiteClear} from '../src/track/environment-rules.js';
import {applyTyreProfile51} from '../src/game/tyres51.js';
import {AIDriver} from '../src/ai/driver.js';
import {FLEET} from '../src/game/tour.js';
import {impactContact} from '../src/render/impact-response.js';

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
function fixture(id=0){const track=createTrack(0,{career:id,lanes:4}),physics=new PhysicsEngine(track),car=createCar({setup:carSetup('club',{})});car.pose=track.pose(car.distance,car.lane);return{track,physics,car};}

test('80 courses retain service and lane access, with distinct real first-world mechanics',()=>{
 let jumps=0,rolls=0,singles=0;
 for(let id=0;id<80;id++){
  const {track:t}=fixture(id);assert.ok(t.pitLane,`pit ${id}`);assert.ok(t.switches.length,`gates ${id}`);
  const r=t.routes49;assert.ok(r,`route ${id}`);
  const s=(r.start+r.end)/2,p=t.lanes.map(l=>t.pose(s,l));
  if(r.lanes===1){singles++;for(const q of p){near(q.x,p[0].x);near(q.y,p[0].y);near(q.z,p[0].z);}}
  else{near(Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),0);assert.ok(Math.hypot(p[1].x-p[2].x,p[1].y-p[2].y)>.25);}
  if(t.jump?.ballistic){
   jumps++;const j=t.jump;assert.ok(t.sample(j.start+j.length/2).airGap);assert.ok(t.sample(j.start+j.length+.01).landingWidth>1.29);
   assert.ok(t.sample(j.start-.001).grade>0,'lip tangent remains uphill');
   for(const g of t.switches)assert.ok(g.end<j.start-j.approach||g.start>j.start+j.length+j.landingLength,`gate crosses ramp ${id}`);
   assert.equal(surfaceSiteClear(t,j.start-j.approach+.1,.3),false);
  }
  for(const z of t.base.stunts53.filter(z=>z.kind==='roll'&&!z.hold&&z.turns===1)){
   rolls++;const s=(z.start+z.end)/2,p=t.pose(s,0),a=t.pose(s-.001,0),b=t.pose(s+.001,0);
   near(p.stuntRoll,Math.PI);near(p.metric,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.002,1e-5);
   assert.ok(p.metric>1);
  }
 }
 assert.equal(jumps,21);assert.equal(singles,24);assert.ok(rolls>=30,`rolls ${rolls}`);
 assert.ok(fixture(2).track.jump);assert.equal(fixture(1).track.routes49.lanes,1);assert.ok(fixture(0).track.base.stunts53.some(z=>z.kind==='loop'));
});

test('ballistic flight follows the same analytic trajectory and landing at 30/60/120 Hz',()=>{
 const records=[30,60,120].map(hz=>{
  const {track,physics,car}=fixture(8);launchJump51(car,track,track.jump.start,4);
  const origin={...car.airborne};for(let i=0;i<hz/5;i++)advanceJump51(car,track,1/hz,physics);
  near(car.pose.x,origin.x+origin.vx*.2);near(car.pose.z,origin.z+origin.vz*.2-4.905*.2**2);assert.equal(car.gripRatio,0);
  let event;for(let i=0;i<hz*2&&car.airborne;i++)event=advanceJump51(car,track,1/hz,physics);
  assert.equal(car.state,'slotted');assert.equal(car.landings,1);assert.equal(event,'landing');return car.lastLanding;
 });
 for(const r of records.slice(1))for(const key of ['x','y','z','speed'])near(r[key],records[0][key]);
});

test('an undershot jump recovers before the ramp and full gas can complete the next attempt',()=>{
 const {track,physics,car}=fixture(8);launchJump51(car,track,track.jump.start,.8);
 for(let i=0;i<120&&car.state==='slotted';i++)physics.step(car,1,1/120);
 assert.equal(car.state,'derailed');assert.ok(car.crash.shortJump);assert.ok(car.distance<track.jump.start-track.jump.approach);
 for(let i=0;i<120*25&&!car.landings;i++)physics.step(car,1,1/120);
 assert.equal(car.landings,1);assert.equal(car.crashes,1);assert.ok(car.distance>track.jump.start+track.jump.length);
});

test('all four jump sizes are reachable by the stock assisted car with traffic',()=>{
 for(const id of [2,5,8,38,78]){
  const s=new RaceSession();s.clubRound=id;s.reset('campaign');s.assisted=true;s.status='running';
  for(let i=0;i<120*30&&!s.player.landings;i++)s.update(1/120,{throttle:1});
  assert.equal(s.player.landings,1,`jump ${id}`);assert.equal(s.player.crashes,0,`crashes ${id}`);
 }
});

test('eight cars clear the physical single-slot funnel without an infinite traffic lock',()=>{
 const s=new RaceSession();s.clubRound=1;s.reset('campaign');s.status='running';const r=s.track.routes49;
 for(const [i,c] of s.cars.entries()){c.distance=r.start-4-Math.floor(i/4)*.75;c.lane=i%4;c.speed=2.8;c.pose=s.track.pose(c.distance,c.lane);c.rejoinUntil=0;}
 const driver=new AIDriver(s.track,.90);
 for(let i=0;i<120*40&&s.cars.some(c=>c.distance<r.end+1);i++)s.update(1/120,driver.input(s.player,1/120,s.cars));
 assert.ok(s.cars.every(c=>c.distance>r.end),JSON.stringify(s.cars.map(c=>({id:c.id,d:c.distance,state:c.state,speed:c.speed}))));
});

test('a crossing object cannot tunnel between ticks or hit a car on another deck',()=>{
 const car={pose:{x:0,y:0,z:0,angle:0}},previous={x:0,y:0,z:0};
 assert.ok(obstacleSweep51(previous,car,{x:0,y:-1,z:.18},{x:0,y:1,z:.18},.12));
 assert.equal(obstacleSweep51(previous,car,{x:0,y:-1,z:2},{x:0,y:1,z:2},.12),null);
});

test('the same physical obstacle contact affects player and AI equally, once per crossing',()=>{
 const results=[];
 for(const ai of [false,true]){
  const {track,physics,car}=fixture();car.ai=ai;car.distance=48;car.pose=track.pose(48,0);car.speed=4;
  const events=[],system=new Obstacles51(track,{onEvent:e=>events.push(e)}),p=car.pose;
  Object.assign(system.state,{phase:'crossing',started:0,time:0,duration:2,start:48,span:1,side:1,cx:p.x,cy:p.y,base:p.z,nx:p.nx,ny:p.ny,tx:p.tx,ty:p.ty,x:p.x,y:p.y+1,z:p.z+.197});
  system.update(1/120,[car],car,physics,1,true);
  assert.equal(car.state,'derailed');assert.equal(system.state.phase,'deflected');assert.equal(car.crashes,1);
  for(let i=1;i<30;i++)system.update(1/120,[car],car,physics,1+i/120,true);
  assert.equal(car.crashes,1);const contact=events.find(e=>e.type==='obstacle-contact');assert.ok(contact);assert.equal(contact.other,undefined);assert.equal(contact.objectType,'ball');assert.equal(contact.label,'PALLONE IN ARRIVO');assert.ok(Object.values(contact.position).every(Number.isFinite));assert.equal(events.filter(e=>e.type==='obstacle-contact').length,1);assert.equal(events.some(e=>e.type==='contact'),false);results.push({speed:car.crash.vx,roll:car.crash.rollSpeed,contacts:car.crash.contacts});
 }
 assert.deepEqual(results[0],results[1]);assert.ok(Math.abs(results[0].roll)>2);
});

test('obstacle warning is seeded, precedes crossing and freezes on pause',()=>{
 function run(){const s=new RaceSession({hazards:true,seed:51,surfaceRandom:()=>.4});s.status='running';s.obstacles.nextAt=0;
  for(let i=0;i<120*12&&s.obstacles.state.phase==='idle';i++)s.update(1/120,{throttle:.6});
  assert.equal(s.obstacles.state.phase,'warning');assert.ok(s.obstacles.state.warningRemaining>=1.49);
  const state=structuredClone(s.obstacles.state);s.pause();for(let i=0;i<120;i++)s.update(1/120,{throttle:1});assert.deepEqual(s.obstacles.state,state);return state;}
 assert.deepEqual(run(),run());
});

test('swept car contact keeps momentum, flips from the actual impact and ignores elevated decks',()=>{
 const {track,physics}=fixture(),a=createCar({setup:carSetup('club',{})}),b=createCar({id:'b',setup:carSetup('club',{})});
 a.speed=4;b.speed=.5;a.distance=48;b.distance=48.23;a.pose=track.pose(a.distance,0);b.pose=track.pose(b.distance,0);
 const momentum=a.speed*a.setup.mass+b.speed*b.setup.mass;resolveContacts(track,[a,b],physics);
 assert.equal(b.state,'derailed');near(a.speed*a.setup.mass+(b.crash.vx*a.pose.tx+b.crash.vy*a.pose.ty)*b.setup.mass,momentum);assert.ok(Math.abs(b.crash.rollSpeed)>2);assert.equal(b.crash.lastContact.material,'body');
 const roll=b.crash.roll;physics.step(b,0,.2);assert.ok(Math.abs(b.crash.roll)>Math.abs(roll));assert.ok(Number.isFinite(b.crash.z));
 a.pose={x:.9,y:0,z:0,angle:0};b.pose={x:.4,y:0,z:0,angle:0};a.contactPreviousPose={x:.1,y:0,z:0};b.contactPreviousPose={x:.4,y:0,z:0};
 assert.ok(sweptBodyContact51(a,b));b.pose.z=b.contactPreviousPose.z=2;assert.equal(sweptBodyContact51(a,b),null);
});

test('compounds change dry/wet/ice adhesion and real rolling loss, stock remains unchanged',()=>{
 const t={length:100,weather:'dry',conditions:[]},cars=[0,1,5].map(tyres=>{const c=createCar({setup:carSetup('club',{})});c.appearance={tyres};applyTyreProfile51(c);return c;});
 const grips=()=>cars.map(c=>surfaceGrip(t,5,0,c.setup));assert.deepEqual(grips(),[1,1.14,.96]);
 t.weather='rain';let g=grips();assert.ok(g[2]>g[0]&&g[0]>g[1]);
 t.weather='snow';g=grips();assert.ok(g[2]>g[0]&&g[0]>g[1]);
 const f=fixture();f.track.weather='dry';f.track.conditions=[];const a=cars[0],b=cars[2];
 for(const c of [a,b]){c.distance=25;c.pose=f.track.pose(25,0);c.speed=2;c.throttle=.6;f.physics.step(c,.6,.1);}
 assert.ok(a.speed>b.speed);
});

test('a hard actual impact can overturn with road sparks while retaining less energy than the approach',()=>{
 for(const hz of [30,60,120]){
  const {track,physics}=fixture(),a=createCar({setup:carSetup('club',{})}),b=createCar({id:'b',setup:carSetup('club',{})});
  a.speed=4;b.speed=.5;a.distance=48;b.distance=48.23;a.pose=track.pose(a.distance,0);b.pose=track.pose(b.distance,0);
  const before=.5*a.setup.mass*16+.5*b.setup.mass*.25;resolveContacts(track,[a,b],physics);
  const after=.5*a.setup.mass*a.speed**2+.5*b.setup.mass*(b.crash.vx**2+b.crash.vy**2+b.crash.vz**2);
  assert.ok(after<before,`no free impact energy ${hz}`);
  let maxRoll=0,sparks=0,seen=0;
  for(let i=0;i<hz*3&&b.state==='derailed';i++){physics.step(b,0,1/hz);maxRoll=Math.max(maxRoll,Math.abs(b.crash?.roll??0));const c=impactContact(b,seen);if(c){seen=c.serial;sparks+=Number(c.sparks);}}
  assert.ok(maxRoll>Math.PI,`overturned ${hz}: ${maxRoll}`);assert.ok(sparks>0,`real road strike ${hz}`);assert.equal(b.state,'slotted');
 }
});

test('the opening Club grid uses different real chassis with homologated running gear',()=>{
 const s=new RaceSession();s.clubRound=0;s.reset('campaign');
 assert.deepEqual([...new Set(s.cars.map(c=>c.chassis))].sort(),[0,1,3]);
 for(const c of s.cars.slice(1)){assert.equal(c.clubHomologated,true);assert.ok(c.setup.maxSpeed<FLEET[3].speed*carSetup('club',c.gridKit).maxSpeed);}
 s.clubRound=10;s.reset('campaign');assert.ok(s.cars.every(c=>!c.clubHomologated));assert.match(s.recordKey,/^physics51:career58:rules53:/);
});

test('obstacle renderer prepares all variants, reuses resources, follows physical coordinates and disposes once',()=>{
 const scene=new THREE.Scene(),view=new Obstacles51View(scene),track={obstacles51:{phase:'warning',type:'ball',x:2,y:3,z:.4,cx:2,cy:3,base:0,radius:.12,time:5,started:6.5,span:1,duration:2}};
 let materials=new Set();view.root.traverse(o=>{if(o.isMesh)materials.add(o.material);});assert.ok(materials.has(view.plain));assert.ok(materials.has(view.material));
 view.setTrack(track);for(const type of ['ball','tyre','barrel','pinball','cargo']){track.obstacles51.type=type;view.update(track,5);near(view.mesh.position.y,.4);assert.ok(view.mesh.geometry.attributes.position.count<1000);}
 const refs=scene.children.length;for(let i=0;i<100;i++)view.update(track,5);assert.equal(scene.children.length,refs);
 view.reset();assert.equal(view.root.visible,false);let disposed=0;for(const m of materials)m.addEventListener('dispose',()=>disposed++);view.destroy();assert.equal(disposed,materials.size);assert.equal(scene.children.length,0);
});

test('2D fallback draws the same bounded object and its pre-impact warning',()=>{
 const calls=[],gradient={addColorStop(){}};
 const ctx=new Proxy({createRadialGradient:()=>gradient},{get:(target,key)=>target[key]??((...args)=>{assert.ok(args.filter(x=>typeof x==='number').every(Number.isFinite));calls.push(key);}),set:(target,key,value)=>(target[key]=value,true)});
 const s={phase:'warning',type:'ball',time:4,started:5.5};drawObstacle51(ctx,s,20,30,8,{x:20,y:35});
 assert.ok(calls.includes('ellipse'));assert.ok(calls.includes('arc'));assert.equal(calls.filter(c=>c==='save').length,1);assert.equal(calls.filter(c=>c==='restore').length,1);
 calls.length=0;drawObstacle51(ctx,{...s,phase:'idle'},20,30,8);assert.equal(calls.length,0);
});

test('rendered deck has a genuine air gap and only one conductor pair inside the single lane',async()=>{
 const old=globalThis.document,ctx=new Proxy({measureText:()=>({width:1})},{get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const {buildModularTrack}=await import('../src/render/modular-track.js'),{RAIL_CENTER}=await import('../src/render/road-surface.js');
 const roots=[];
 try{
  const {track:t}=fixture(8),root=buildModularTrack(t);roots.push(root);root.updateMatrixWorld(true);
  const deck=[];root.traverse(o=>{if(o.name==='Piano in carbonio')deck.push(o);});
  const cast=(p,objects,offset=0)=>new THREE.Raycaster(new THREE.Vector3(p.x+p.nx*offset,p.z+4,p.y+p.ny*offset),new THREE.Vector3(0,-1,0)).intersectObjects(objects,false);
  assert.equal(cast(t.sample(t.jump.start+t.jump.length/2),deck).length,0);
  assert.ok(cast(t.sample(t.jump.start+t.jump.length+.2),deck,.10).length>0);
  const middle=t.sample(t.jump.start+t.jump.length/2),sides=[];root.traverse(o=>{if(o.name==='Fianchi del piano')sides.push(o);});
  const sideRay=new THREE.Raycaster(new THREE.Vector3(middle.x+middle.nx*2,middle.z+.035,middle.y+middle.ny*2),new THREE.Vector3(-middle.nx,0,-middle.ny),0,4);
  assert.equal(sideRay.intersectObjects(sides,false).length,0,'no decorative fascia bridging the gap');
  const mono=fixture(1).track,other=buildModularTrack(mono);roots.push(other);other.updateMatrixWorld(true);
  const conductors=[];other.traverse(o=>{if(o.name==='Binario in acciaio spazzolato')conductors.push(o);});
  const p=mono.sample((mono.routes49.start+mono.routes49.end)/2);
  assert.equal(new Set(cast(p,conductors,RAIL_CENTER).map(h=>h.object)).size,1);
 }finally{globalThis.document=old;const geometries=new Set(),materials=new Set();for(const root of roots)root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [o.material].flat().filter(Boolean))materials.add(m);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
});
