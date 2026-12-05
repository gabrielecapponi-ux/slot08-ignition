import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {Scene3D}=await import('../src/render/scene3d.js');

function fixture(mobile){
 const s=Object.create(Scene3D.prototype),scene=new THREE.Scene(),player=new THREE.Group(),calls=[];
 scene.add(player);
 Object.assign(s,{mobile,scene,garage:false,parked:false,lastTime:performance.now(),frameSamples:[],camera:new THREE.PerspectiveCamera(),track:{weather:'dry'},quality:{id:'ultra',sample:()=>false},updateShadowFocus:()=>{},reflections:{render:()=>calls.push('reflections')}});
 s.renderer={shadowMap:{},autoClear:true,info:{reset:()=>{}},clearDepth:()=>assert.fail('the player must share scene depth'),render:(root,camera)=>{assert.equal(root,scene);assert.equal(player.visible,true);assert.equal(camera.layers.mask,1);calls.push('world');}};
 return{s,player,calls};
}
test('mobile and desktop draw the tracked car once in the world depth buffer',()=>{
 for(const mobile of [true,false]){
  const {s,player,calls}=fixture(mobile);s.submitFrame(1/60,player);
  assert.deepEqual(calls,['reflections','world']);assert.equal(player.visible,true);assert.equal(s.camera.layers.mask,1);assert.equal(s.renderer.autoClear,true);
 }
});
test('a failed world draw does not leave player visibility or camera layers modified',()=>{
 const {s,player}=fixture(true);s.renderer.render=()=>{throw new Error('context lost');};
 assert.throws(()=>s.submitFrame(1/60,player),/context lost/);
 assert.equal(player.visible,true);assert.equal(s.camera.layers.mask,1);assert.equal(s.renderer.autoClear,true);
});
test('race warm-up compiles the real scene once without creating a separate car pass',async()=>{
 const {s,player}=fixture(true),compiled=[];Object.assign(s,{preparationYield:async()=>{},awaitGpuPreparation:p=>p,tuneTextures:()=>{},cars:new Map([['player',player]])});
 s.renderer.compileAsync=async(root,camera)=>{compiled.push(root);assert.equal(camera.layers.mask,1);};
 s.reflections={prepare:async()=>{},render:()=>{}};
 await s.prepareShaders({player:{id:'player'}},async()=>{});
 assert.deepEqual(compiled,[s.scene]);assert.equal(player.parent,s.scene);assert.equal(player.visible,true);
});
