import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {Workshop}=await import('../src/ui/workshop.js');
const {Profile}=await import('../src/game/profile.js');
const {RaceSession}=await import('../src/game/session.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const THREE=await import('three');

test('available car card immediately selects that garage and the next grid uses its exact equipment',()=>{
 const original=globalThis.document;globalThis.document={getElementById:()=>({querySelector:()=>({focus(){}})})};
 try{
  const profile=new Profile(null);profile.data.results.fill(3);profile.data.upgrades.motor=4;profile.syncVehicle();
  profile.prepareCar(4);profile.data.vehicles[4].upgrades.motor=12;profile.data.vehicles[4].appearance.paint='#ff007c';profile.data.vehicles[4].appearance.wing=5;
  const session=new RaceSession(),owner={profile,session,render(){},commit:Workshop.prototype.commit,onChange(){}};
  Workshop.prototype.chooseCar.call(owner,4);
  assert.equal(profile.data.car,4);assert.equal(session.carIndex,4);assert.equal(owner.pendingSetup,true);
  Workshop.prototype.applySetup.call(owner);session.reset('race');
  assert.equal(session.player.chassis,4);assert.equal(session.player.color,'#ff007c');assert.equal(session.appearance.wing,5);assert.equal(session.upgrades.motor,12);
  assert.equal(profile.data.vehicles[0].upgrades.motor,4,'the old car keeps its own setup');
 }finally{globalThis.document=original;}
});

test('locked card remains a preview and cannot replace the actual car or spend credits',()=>{
 const original=globalThis.document;globalThis.document={getElementById:()=>({querySelector:()=>null})};
 try{
  const profile=new Profile(null),session=new RaceSession();profile.data.credits=350;const before=JSON.stringify(profile.data);
  const owner={profile,session,render(){},commit(){throw Error('locked preview committed');}};
  Workshop.prototype.chooseCar.call(owner,8);assert.equal(owner.previewCar,8);assert.equal(JSON.stringify(profile.data),before);assert.equal(session.carIndex,0);
 }finally{globalThis.document=original;}
});

test('race preparation refuses a missing selected body instead of making a car0 substitute',async()=>{
 const fleet=new VehicleModels();fleet.templates.set(0,new THREE.Group());fleet.read=async()=>{throw Error('connection lost');};
 const track={},session={track,cars:[{chassis:4}]};
 const renderer={ready:Promise.resolve(),assertPreparationContext(){},preparationYield:async()=>{},track,staticRoot:{},worldReady:Promise.resolve(),photoLighting:{setTrack:async()=>{}},applyLighting(){},raceCompact:()=>false,fleet,modelFor(){throw Error('must not assemble the wrong body');}};
 await assert.rejects(Scene3D.prototype.prepareRace.call(renderer,session),error=>/Riprova/.test(error.userMessage));
 assert.equal(fleet.exact(4),undefined);assert.equal(fleet.forChassis(4),undefined);
 fleet.read=async()=>new THREE.Group();await fleet.loadMany([0,4],{retry:true});assert.ok(fleet.exact(4));assert.notEqual(fleet.exact(4),fleet.exact(0));fleet.destroy();
});
