import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {Scene3D}=await import('../src/render/scene3d.js');

function preparation(){
 const scene=Object.create(Scene3D.prototype);
 Object.assign(scene,{disposed:false,contextLost:false,preparationCancels:new Set(),renderer:{getContext:()=>({isContextLost:()=>false})}});
 return scene;
}

test('a lost graphics context aborts an unfinished GPU preparation and permits a fresh retry',async()=>{
 const scene=preparation();
 const pending=scene.awaitGpuPreparation(new Promise(()=>{}));
 scene.contextLost=true;
 for(const cancel of scene.preparationCancels)cancel();
 await assert.rejects(pending,/interrotta/);
 assert.equal(scene.preparationCancels.size,0);
 scene.contextLost=false;
 assert.equal(await scene.awaitGpuPreparation(Promise.resolve('ready')),'ready');
 assert.equal(scene.preparationCancels.size,0);
});

test('a GPU task finishing after disposal cannot report the scene ready',async()=>{
 const scene=preparation();let finish;
 const pending=scene.awaitGpuPreparation(new Promise(resolve=>{finish=resolve;}));
 scene.disposed=true;finish('late');
 await assert.rejects(pending,/chiusa/);
 assert.equal(scene.preparationCancels.size,0);
});
