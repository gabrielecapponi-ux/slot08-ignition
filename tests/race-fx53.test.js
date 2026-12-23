import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {RaceFx53,RACE_FX53,windStrength}=await import('../src/render/race-fx53.js');
const {earnsConfetti,parading,PARADE_SECONDS}=await import('../src/game/podium53.js');

const car=(id,extra={})=>({id,state:'slotted',speed:4.5,draft:0,airborne:null,pose:{x:1,y:2,z:0,angle:.4},...extra});
const race=(cars,extra={})=>({cars,player:cars[0],status:'running',celebration:0,standings:()=>cars,...extra});

test('air streaks need real speed and a tow makes them stronger',()=>{
 assert.equal(windStrength(2.5),0);assert.ok(windStrength(4.6)>.7);assert.ok(windStrength(3.4,.8)>windStrength(3.4)+.2);assert.ok(windStrength(9,1)<=1);
});
test('confetti rewards a podium in a real race only',()=>{
 const cars=['a','b','c','d','e'].map(id=>car(id)),at=n=>race(cars,{status:'finished',standings:()=>{const s=cars.slice(1);s.splice(n,0,cars[0]);return s;}});
 assert.ok(earnsConfetti(at(0)));assert.ok(earnsConfetti(at(2)));assert.ok(!earnsConfetti(at(3)));
 assert.ok(!earnsConfetti(race(cars)));assert.ok(!earnsConfetti({...at(0),tutorial:{}}));assert.ok(!earnsConfetti(race([cars[0]],{status:'finished'})));
 const two=cars.slice(0,2);assert.ok(!earnsConfetti(race(two,{status:'finished',standings:()=>[two[1],two[0]]})),'last of two is not a podium');
});
test('the result panel waits for the podium parade, and only for that',()=>{
 const cars=['a','b','c','d','e'].map(id=>car(id)),won=race(cars,{status:'finished'});
 assert.ok(parading(won));assert.ok(!parading({...won,celebration:PARADE_SECONDS}));assert.ok(!parading(won,true));assert.ok(!parading({...won,isLocal:true}));
 assert.ok(!parading({...won,standings:()=>[...cars].reverse()}),'no wait after a bad race');
});
test('effects never touch the race, spark once per landing and switch off cleanly',()=>{
 const scene=new THREE.Scene(),fx=new RaceFx53(scene),me=car('a',{airborne:{t:1}}),session=race([me,car('b')]);
 const alive=()=>fx.sparks.filter(s=>s.life>0).length;
 fx.update(session,1/60,true);assert.equal(alive(),0);me.airborne=null;const before=JSON.stringify(session.cars);
 fx.update(session,1/60,true);assert.equal(alive(),16);assert.equal(JSON.stringify(session.cars),before);
 for(let i=0;i<60;i++)fx.update(session,1/60,true);assert.equal(alive(),0);assert.ok(fx.air.visible);assert.equal(fx.metal.visible,false);
 assert.ok(fx.air.geometry.attributes.position.array.every(Number.isFinite));
 fx.update(session,1/60,false);assert.ok(!fx.air.visible&&!fx.paper.visible);
 assert.equal(scene.children.length,3);fx.destroy();assert.equal(scene.children.length,0);assert.ok(RACE_FX53.confetti<=200);
});

test('the lens rises only on wide screens, only in the two driving views',async()=>{
 const {lensRise}=await import('../src/camera/rig.js');
 assert.equal(lensRise(390/844,'drone'),0);assert.equal(lensRise(.95,'chase'),0);assert.ok(Math.abs(lensRise(16/9,'drone')-.17)<1e-9);
 for(const mode of ['macro','rail','top','iso'])assert.equal(lensRise(16/9,mode),0);
 let before=0;for(let a=.9;a<1.6;a+=.01){const v=lensRise(a,'drone');assert.ok(v>=before&&v-before<.02);before=v;}
});
