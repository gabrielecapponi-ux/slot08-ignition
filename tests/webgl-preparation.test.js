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

test('preparation measures a 120 Hz browser on desktop as well as mobile before rendering load',async()=>{
 const original=globalThis.requestAnimationFrame;
 try{
  for(const mobile of [false,true]){
   let clock=0,rate;
   globalThis.requestAnimationFrame=callback=>callback(clock+=1000/120);
   const scene=preparation();scene.mobile=mobile;scene.quality={setDisplayRate:hz=>{rate=hz;}};
   await scene.calibrateDisplay();assert.equal(rate,120);
  }
 }finally{if(original)globalThis.requestAnimationFrame=original;else delete globalThis.requestAnimationFrame;}
});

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

test('shader warm-up waits for asynchronous road and ground finishes before uploading custom textures',async()=>{
 const scene=preparation(),uploads=[];let roadReady,groundReady,compiled=false;
 const carbon={isTexture:true,image:{}},normal={isTexture:true,image:{}};
 const material={userData:{ready:new Promise(resolve=>{roadReady=resolve;}),substrateReady:new Promise(resolve=>{groundReady=resolve;})}};
 Object.assign(scene,{mobile:true,garage:true,scene:{traverse:visit=>visit({material})},preparationYield:async()=>{},tuneTextures:()=>{},camera:{}});
 Object.assign(scene.renderer,{shadowMap:{},initTexture:texture=>uploads.push(texture),compileAsync:async()=>{compiled=true;}});
 const pending=scene.prepareShaders({},async()=>{});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(compiled,false);assert.equal(uploads.length,0);
 material.userData.carbonSwatch=carbon;roadReady();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(compiled,false);
 material.normalMap=normal;groundReady();await pending;
 assert.deepEqual(new Set(uploads),new Set([normal,carbon]));assert.equal(compiled,true);
});
