import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFile} from 'node:fs/promises';
import {chipFlight} from '../src/motion/impact-flight.js';
import {impactTemplateScript} from '../src/motion/impact-composition.js';
import {afterEffectsScript} from '../src/motion/after-effects.js';

register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {ImpactEffects}=await import('../src/render/impact.js');

test('fragments use the simulation clock, survive the next bounce, and clear on respawn',()=>{
 const originalLoad=THREE.TextureLoader.prototype.load;
 THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
 const scene=new THREE.Scene();
 let fx;
 try{
  fx=new ImpactEffects(scene);
  const car={recoverIn:3,color:'#c455da',crash:{x:1,y:3,z:.08,vx:2,vy:.8,angle:.45}};
  const batch=fx.emitters[0].chips;
  fx.update([car],true);
  assert.equal(batch.visible,false,'airborne derailment must not shed impact debris');
  car.crash.contacts=1;car.crash.lastContact={serial:1,x:1,y:3,z:.08,floorZ:0,speed:2.2,material:'metal',part:'body'};
  fx.update([car],true);assert.ok(batch.visible);
  car.recoverIn=2.88;
  fx.update([car],true);
  const moving=Array.from(batch.instanceMatrix.array);
  fx.update([car],true);
  assert.deepEqual(Array.from(batch.instanceMatrix.array),moving);
  car.crash.contacts=2;
  car.crash.x=2;
  car.recoverIn=2.74;
  fx.update([car],true);
  assert.equal(fx.emitters[0].origin.x,1);
  assert.ok(Math.abs(batch.instanceMatrix.array[12]-1)<.50);
  car.recoverIn=1.98;
  fx.update([car],true);
  assert.equal(batch.visible,false);
  car.crash=null;car.state='slotted';car.skid=0;
  fx.update([car],false);
  assert.equal(fx.emitters[0].mesh.visible,false);
 }finally{fx?.destroy();THREE.TextureLoader.prototype.load=originalLoad;}
 assert.equal(scene.children.length,0);
});

test('editable AE source and race export use the same flight curves as the game',async()=>{
 const jsx=await readFile(new URL('../motion/slot08-frammenti-incidente.jsx',import.meta.url),'utf8');
 assert.equal(jsx,impactTemplateScript());
 const script=afterEffectsScript({track:'Masone',events:[{type:'derail',time:3}],duration:4});
 assert.ok(script.includes(String(chipFlight)));
 assert.ok(script.includes('fragments.startTime=t'));
 assert.doesNotThrow(()=>new Function(jsx));
 assert.doesNotThrow(()=>new Function(script));
 for(let i=0;i<7;i++){
  for(let t=0;t<1;t+=1/60)assert.ok(chipFlight(i,t,2,{}).y>=0);
  assert.equal(chipFlight(i,1,2,{}).fade,0);
 }
});
