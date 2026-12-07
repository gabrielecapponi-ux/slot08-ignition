import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {Obstacles51View}=await import('../src/render/obstacles51.js');
import {obstacleMotion52,obstaclePattern52} from '../src/game/obstacle-motion52.js';
import {Obstacles51,obstacleSweep51,obstacleAdvice51} from '../src/game/obstacles51.js';
import {createTrack} from '../src/track/catalog.js';
import {createCar} from '../src/physics/car.js';
import {carSetup} from '../src/game/setup.js';
import {PhysicsEngine} from '../src/physics/engine.js';
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const state=motion=>({motion,phase:'crossing',type:'cargo',label:'CARICO IN OSCILLAZIONE',started:0,time:0,duration:2.4,span:1.04,side:1,cx:0,cy:0,base:0,nx:0,ny:1,tx:1,ty:0,radius:.12,armLength:1.7});

test('new obstacle patterns follow each world and alternate deterministically',()=>{
 for(const theme of ['playroom','garden','seaside','arcade']){assert.equal(obstaclePattern52(theme,1).motion,'roll');assert.equal(obstaclePattern52(theme,2).motion,'bounce');}
 for(const theme of ['paddock','orbital','underwater','galleon']){assert.equal(obstaclePattern52(theme,1).motion,'roll');assert.equal(obstaclePattern52(theme,2).motion,'swing');}
 assert.equal(obstaclePattern52('forest',2).motion,'roll');
});

test('one bounce and crane motion have identical elapsed-time poses at30/60/120Hz',()=>{
 for(const motion of ['bounce','swing']){
  const s=state(motion),results=[];
  for(const hz of [30,60,120]){let t=0,out={};for(let i=0;i<hz*1.5;i++){t+=1/hz;obstacleMotion52(s,t,out);}results.push({...out});}
  for(const r of results.slice(1))for(const k of ['x','y','z','vx','vy','vz'])near(r[k],results[0][k]);
  const mid=obstacleMotion52(s,1.2),start=obstacleMotion52(s,0),end=obstacleMotion52(s,2.4);
  near(start.y,-end.y);near(start.z,end.z);near(mid.y,0);
  if(motion==='swing'){near(mid.z,.197);assert.ok(start.z>.5);}else{near(obstacleMotion52(s,s.duration*.275).z,.617);near(obstacleMotion52(s,s.duration*.8).z,.197);near(start.z,.197);}
 }
});

test('high suspended head is passable, low swept head contacts equally once for player and AI',()=>{
 const s=state('swing'),high=obstacleMotion52(s,0),car={pose:{x:high.x,y:high.y,z:0,angle:0}};
 assert.equal(obstacleSweep51(car.pose,car,high,high,s.radius),null);
 for(const hz of [30,60,120]){
  const outcomes=[];
  for(const ai of [false,true]){
   const track=createTrack(0,{career:50,lanes:4}),physics=new PhysicsEngine(track),c=createCar({ai,setup:carSetup('club',{})});
   c.distance=30;c.pose=track.pose(30,0);c.speed=4;const events=[],system=new Obstacles51(track,{onEvent:e=>events.push(e)}),p=c.pose;
   Object.assign(system.state,state('swing'),{cx:p.x,cy:p.y,base:p.z,nx:p.nx,ny:p.ny,tx:p.tx,ty:p.ty});
   const initial=obstacleMotion52(system.state,0);Object.assign(system.state,initial);
   for(let i=0;i<hz*2.4;i++)system.update(1/hz,[c],c,physics,(i+1)/hz,true);
   const hits=events.filter(e=>e.type==='obstacle-contact');assert.equal(hits.length,1);assert.equal(c.crashes,1);assert.ok(Object.values(hits[0].position).every(Number.isFinite));assert.equal(hits[0].other,undefined);
   outcomes.push({crashes:c.crashes,vx:c.crash.vx,roll:c.crash.rollSpeed});
  }
  assert.deepEqual(outcomes[0],outcomes[1]);
 }
});

test('warning and collision share a finite physical pose and renderer reuses prepared supports',()=>{
 const scene=new THREE.Scene(),view=new Obstacles51View(scene),s=state('swing'),track={obstacles51:s};view.setTrack(track);
 const resources=new Set([view.ball,view.sphere,view.barrel,view.cargo,view.tyre,view.armGeometry,view.marker.geometry,view.material,view.plain,view.armMaterial,view.marker.material]);const nodes=view.root.children.length;
 for(let i=0;i<200;i++){Object.assign(s,obstacleMotion52(s,i/100));s.time=i/100;view.update(track,s.time);near(view.mesh.position.y,s.z);assert.equal(view.armParts.length,3);near(view.armParts[2].scale.y,s.armLength);}
 const again=new Set();view.root.traverse(o=>{if(o.geometry)again.add(o.geometry);if(o.material)again.add(o.material);});assert.ok([...again].every(r=>resources.has(r)));assert.equal(view.root.children.length,nodes);
 s.phase='deflected';view.update(track,2);assert.equal(view.armParts[2].visible,false);
 s.phase='idle';view.update(track,3);assert.equal(view.root.visible,false);
 let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++);view.destroy();assert.equal(disposed,resources.size);assert.equal(scene.children.length,0);
});

test('real spawning selects the second-event pattern and gives a full warning before motion',()=>{
 for(const [id,motion] of [[0,'bounce'],[50,'swing'],[70,'swing']]){
  const track=createTrack(0,{career:id,lanes:4}),events=[],system=new Obstacles51(track,{seed:52,onEvent:e=>events.push(e)});system.state.serial=1;
  let found=false;for(let distance=0;distance<track.length&&!found;distance+=2)found=system.spawn([],{distance,speed:2},10);
  assert.ok(found,`visible spawn ${id}`);const s=system.state;assert.equal(s.motion,motion);assert.equal(s.phase,'warning');assert.equal(s.started,10+(motion==='swing'?2:1.5));
  const initial=obstacleMotion52(s,s.started);for(const key of ['x','y','z'])near(s[key],initial[key]);assert.equal(events[0].type,'obstacle');
 }
});

test('a real moving car can pass under the early bounce but meets the grounded tail equally for AI and human',()=>{
 for(const hz of [30,60,120])for(const ai of [false,true])for(const safe of [false,true]){
  const track=createTrack(0,{career:0,lanes:4}),physics=new PhysicsEngine(track),c=createCar({ai,lane:safe?3:0,setup:carSetup('club',{})});
  c.distance=25.4;c.pose=track.pose(c.distance,c.lane);c.speed=4;c.throttle=.6;
  const events=[],system=new Obstacles51(track,{onEvent:e=>events.push(e)}),p=track.sample(26),s=system.state,span=track.width/2+.45;
  const crossing=safe?.275:.70;
  Object.assign(s,state('bounce'),{type:'ball',label:'PALLONE IN RIMBALZO',start:26,started:.15-crossing*2.4,cx:p.x,cy:p.y,base:p.z,nx:p.nx,ny:p.ny,tx:p.tx,ty:p.ty,span});
  Object.assign(s,obstacleMotion52(s,0));
  for(let i=1;i<=hz*.5;i++){physics.step(c,.6,1/hz);system.update(1/hz,[c],c,physics,i/hz,true);}
  const hits=events.filter(e=>e.type==='obstacle-contact');assert.equal(hits.length,safe?0:1,`${hz}Hz ai=${ai} safe=${safe}`);
  assert.equal(c.crashes,safe?0:1);assert.equal(c.state,safe?'slotted':'derailed');
 }
});
