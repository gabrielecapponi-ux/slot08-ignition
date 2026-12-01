import test from 'node:test';
import assert from 'node:assert/strict';
import { HazardDirector, HAZARD_TYPES } from '../src/game/hazards.js';
import { createTrack } from '../src/track/catalog.js';
import { RaceSession } from '../src/game/session.js';
import { PhysicsEngine, safeSpeed } from '../src/physics/engine.js';
import { createCar } from '../src/physics/car.js';
import { AIDriver } from '../src/ai/driver.js';
import { carSetup } from '../src/game/setup.js';
import { HAZARDS } from '../src/core/config.js';
const dt=1/120;
function putZone(director, type, distance, {lane=0,length=3,phase='active',severity=1}={}) {
 const h={id:1,type,...HAZARD_TYPES[type],lane,distance,length,phase,severity,direction:1,warning:1.2,ttl:14};
 h.pose=director.track.pose(distance+length*.5,lane);director.active.push(h);return h;
}

test('identical seeds reproduce complete hazard schedules; a restart changes them',()=>{
 const run=seed=>{const events=[],s=new RaceSession({seed,onEvent:e=>{if(e.type==='hazard-warning')events.push({...e.hazard});}});s.reset('time');s.status='running';const bot=new AIDriver(s.track,.82);for(let n=0;n<120*45;n++)s.update(dt,bot.input(s.player));return {events,s};};
 const a=run(74),b=run(74),c=run(75);assert.deepEqual(a.events,b.events);assert.notDeepEqual(a.events,c.events);assert.ok(a.events.length>=5);assert.ok(a.events.length<18);
 const next=a.s.hazardDirector.random();a.s.reset('time');assert.notEqual(a.s.hazardDirector.random(),next);
});

test('new sessions choose fresh seeds while callers can explicitly replay a seed',()=>{
 const one=new RaceSession(),two=new RaceSession();assert.notEqual(one.seed,two.seed);
 assert.equal(new RaceSession({seed:0}).seed,0);
});

test('warning patches do no harm and only activate after a complete warning',()=>{
 const track=createTrack(0),events=[],d=new HazardDirector(track,{onEvent:e=>events.push(e.type)});
 const car=createCar({start:2}),zone=putZone(d,'oil',1,{phase:'warning'});
 assert.equal(d.surface(car).grip,1);d.update(1,[car]);assert.equal(zone.phase,'warning');assert.equal(d.surface(car).grip,1);
 d.update(.2,[car]);assert.equal(zone.phase,'active');assert.ok(d.surface(car).grip<.5);assert.deepEqual(events,['hazard-active']);
});

test('patches wrap over start line, affect only the occupied lane and expire',()=>{
 const track=createTrack(0),d=new HazardDirector(track),car=createCar({start:.5});
 const zone=putZone(d,'gravel',track.length-1);assert.equal(d.surface(car).hazard,zone);car.lane=1;assert.equal(d.surface(car).grip,1);
 car.lane=0;car.change={from:0,to:1,start:0,length:1};car.distance=.9;assert.equal(d.surface(car).grip,1);
 d.update(14,[]);assert.equal(d.active.length,0);
});

test('oil raises corner demand and releasing power can save the car',()=>{
 const track=createTrack(0),start=track.straightLength+1,d=new HazardDirector(track);putZone(d,'oil',start-.1,{length:6});
 const engine=new PhysicsEngine(track,{hazards:d}),dry=new PhysicsEngine(track);
 const make=()=>{const c=createCar({start,setup:carSetup('club')});c.pose=track.pose(start,0);c.speed=safeSpeed(c.pose.curvature,c.maxGrip,c.pose.bank)*1.02;c.throttle=1;return c;};
 const wet=make(),normal=make(),recover=make();engine.step(wet,1,dt);dry.step(normal,1,dt);engine.step(recover,1,dt);
 assert.ok(wet.gripRatio>normal.gripRatio*1.9);
 for(let i=0;i<120;i++){engine.step(wet,1,dt);engine.step(recover,0,dt);}
 assert.equal(wet.state,'derailed');assert.equal(recover.state,'slotted');assert.ok(recover.instability<.2);
});

test('debris knocks down speed once per entry and the other lane stays clean',()=>{
 const track=createTrack(0),d=new HazardDirector(track);putZone(d,'debris',.5,{length:2});
 const engine=new PhysicsEngine(track,{hazards:d}),c=createCar({start:1}),clear=createCar({start:1,lane:1});c.speed=2.5;clear.speed=2.5;
 assert.equal(engine.step(c,0,dt),'hazard-hit');engine.step(clear,0,dt);assert.ok(c.speed<clear.speed*.85);assert.equal(c.hazardHits,1);
 for(let i=0;i<20;i++)engine.step(c,0,dt);assert.equal(c.hazardHits,1);assert.ok(c.speed>.5);
});

test('every kind of hazard has a measurable grip, drag or lateral consequence for humans and bots equally',()=>{
 for(const type of Object.keys(HAZARD_TYPES)) {
  const track=createTrack(0),d=new HazardDirector(track);putZone(d,type,.5,{length:4});const e=new PhysicsEngine(track,{hazards:d});
  const human=createCar({start:1}),bot=createCar({start:1,ai:true});human.speed=bot.speed=2;
  for(let i=0;i<60;i++){assert.equal(e.step(human,1,dt),e.step(bot,1,dt));assert.equal(human.speed,bot.speed);assert.equal(human.instability,bot.instability);assert.equal(human.gripRatio,bot.gripRatio);}
  assert.equal(human.hazardHits,1);assert.ok(human.surfaceGrip<1||human.surfaceDrag>0||human.lateralForce>0);
 }
});

test('hazards pause with simulation, never run in tutorial, and remain bounded',()=>{
 const s=new RaceSession({seed:17});s.status='running';const d=s.hazardDirector;putZone(d,'water',1,{phase:'warning'});s.pause();const before=JSON.stringify(d.active);s.update(30,{throttle:1});assert.equal(JSON.stringify(d.active),before);
 s.beginTutorial();for(let i=0;i<120*12;i++)s.update(dt,{throttle:1});assert.equal(s.hazards.length,0);
 s.reset('time');s.status='running';const ai=new AIDriver(s.track,.8);for(let i=0;i<120*50;i++){s.update(dt,ai.input(s.player));assert.ok(s.hazards.length<=HAZARDS.maxActive);}
});

test('crashes bounce, rotate, then animate back to the unchanged checkpoint in exactly three seconds',()=>{
 const track=createTrack(0),e=new PhysicsEngine(track),c=createCar({start:track.straightLength+1});c.speed=4.2;c.pose=track.pose(c.distance,c.lane);e.derail(c,c.pose);
 const start=c.distance,initialRoll=c.crash.roll;let bounced=false,returned=false;
 for(let i=0;i<359;i++){e.step(c,0,dt);assert.equal(c.distance,start);assert.ok(Number.isFinite(c.crash.z));assert.ok(c.crash.z>=.034);bounced||=c.crash.bounces>0;returned||=c.crash.phase==='recovering';}
 assert.ok(bounced);assert.ok(returned);assert.ok(c.crash.recoveryProgress>.99);assert.notEqual(initialRoll,c.crash.roll);
 const pose=track.pose(start,c.lane);assert.ok(Math.hypot(c.crash.x-pose.x,c.crash.y-pose.y)<.003);
 assert.equal(e.step(c,0,dt),'respawn');assert.equal(c.distance,start);assert.equal(c.crash,null);
});

test('random schedules cannot create overlapping roadblocks on opposite lanes',()=>{
 for(const level of [0,3,7,14]) {
  const track=createTrack(level),d=new HazardDirector(track,{seed:level+15}),car=createCar({start:1});car.speed=3;
  for(let t=0;t<90;t+=.1) {
   car.distance+=car.speed*.1;d.update(.1,[car]);
   for(let a=0;a<d.active.length;a++)for(let b=a+1;b<d.active.length;b++) {
    const one=d.active[a],two=d.active[b],arc=((two.distance-one.distance)%track.length+track.length)%track.length;
    assert.ok(arc>one.length&&track.length-arc>two.length);
   }
  }
 }
});
