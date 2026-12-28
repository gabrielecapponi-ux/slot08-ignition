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
 Object.assign(scene,{mobile:true,garage:true,scene:{children:[],traverse:visit=>visit({material})},preparationYield:async()=>{},tuneTextures:()=>{},camera:{}});
 Object.assign(scene.renderer,{shadowMap:{},initTexture:texture=>uploads.push(texture),compileAsync:async()=>{compiled=true;}});
 const pending=scene.prepareShaders({},async()=>{});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(compiled,false);assert.equal(uploads.length,0);
 material.userData.carbonSwatch=carbon;roadReady();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(compiled,false);
 material.normalMap=normal;groundReady();await pending;
 assert.deepEqual(new Set(uploads),new Set([normal,carbon]));assert.equal(compiled,true);
});

test('programs are warmed for the surface the frame is really drawn on',async()=>{
 const shot=(over)=>{
  const scene=preparation();let target=null;const seen=[];
  Object.assign(scene,{garage:false,mood:{},quality:{id:'photo'},scene:{children:[]},camera:{}},over);
  Object.assign(scene.renderer,{getRenderTarget:()=>target,setRenderTarget:value=>{target=value;},compileAsync:async()=>{seen.push(target);}});
  return {scene,seen,left:()=>target};
 };
 // Race and garage filmed through the lens: an HDR picture, never the canvas.
 for(const over of [{},{garage:true,mood:null}]){
  const {scene,seen,left}=shot(over);await scene.compileFrame();
  assert.equal(seen[0]?.isRenderTarget,true);assert.equal(left(),null);
 }
 // Light profiles and plain tracks draw straight on the canvas.
 for(const over of [{quality:{id:'race60'}},{quality:{id:'performance'}},{mood:null}]){
  const {scene,seen}=shot(over);await scene.compileFrame();assert.deepEqual(seen,[null]);
 }
 // A failed compilation must not leave the game drawing on the hidden picture.
 const broken=shot({});broken.scene.renderer.compileAsync=()=>{throw new Error('gpu');};
 assert.throws(()=>broken.scene.compileFrame(),/gpu/);assert.equal(broken.left(),null);
});

test('the garage does not prepare the hidden circuit, and the race keeps its hidden effects warm',()=>{
 const node=(name,visible=true,children=[])=>({name,visible,children});
 const circuit=node('circuit',false,[node('rail')]),room=node('room',true,[node('lamp',false)]),effect=node('sparks',false),dome=node('dome',false);
 const scene=preparation();Object.assign(scene,{scene:{name:'scene',children:[circuit,room,effect,dome]},atelier:room,studioDome:{mesh:dome}});
 const seen=()=>{const names=[],[root,world]=scene.frameRoot();root.traverse(o=>names.push(o.name));assert.equal(world,scene.scene);return names;};
 scene.garage=true;assert.deepEqual(seen(),['scene','room','lamp']);
 scene.garage=false;circuit.visible=true;assert.deepEqual(seen(),['scene','circuit','rail','sparks']);
 // Before the first visit to the garage there is nothing to leave out.
 scene.atelier=null;scene.studioDome=null;assert.deepEqual(scene.frameRoot(),[scene.scene]);
});

test('the floor mirror cuts at the floor through the lens, without a second set of programs',async()=>{
 const THREE=await import('three'),{clipAtPlane}=await import('../src/render/studio60.js');
 const camera=new THREE.PerspectiveCamera(40,.46,.05,60);camera.position.set(2.1,-1.3,2.6);camera.lookAt(0,.2,0);camera.updateMatrixWorld();
 const plain=camera.projectionMatrix.clone(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),-.1);clipAtPlane(camera,floor);
 const at=(x,y,z,m)=>new THREE.Vector4(x,y,z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(m);
 for(const [x,z] of [[0,0],[.6,-.4],[-.8,.7]]){
  const on=at(x,.1,z,camera.projectionMatrix);assert.ok(Math.abs(on.z/on.w+1)<1e-6);
  const above=at(x,.5,z,camera.projectionMatrix),below=at(x,-.2,z,camera.projectionMatrix);
  assert.ok(above.z>-above.w&&above.z<above.w);assert.ok(below.z<-below.w);
  // The picture itself does not move: only the depth of what is cut away.
  const before=at(x,.5,z,plain);for(const axis of ['x','y','w'])assert.ok(Math.abs(above[axis]-before[axis])<1e-9);
 }
});
