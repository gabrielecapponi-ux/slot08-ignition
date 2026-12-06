import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {benchView}=await import('../src/render/part-bench.js');
const {Workshop}=await import('../src/ui/workshop.js');
const {previewReference,referenceViewport}=await import('../src/render/preview-reference.js');
const {rasterizeSmoothTriangles}=await import('../src/render/software-raster.js');
const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop49/parts.glb.gz',import.meta.url))));kit.useWorkshopParts();
const fleet=new VehicleModels();
for(let id=0;id<9;id++){
 const bytes=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const car=gltf.scene.getObjectByName('CAR_GT');car.removeFromParent();fleet.templates.set(id,car);
}
function canvas(w=160,h=120){
 const c={width:w,height:h,dataset:{},style:{}};
 const ctx={clearRect(){c.pixels=null;},createImageData:()=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(image){c.pixels=image.data;},drawImage(src){c.pixels=src.pixels.slice();}};
 c.getContext=()=>ctx;return c;
}
const occupied=c=>{let n=0;for(let i=3;i<c.pixels.length;i+=4)if(c.pixels[i])n++;return n;};
test('all54 stock50 previews contain useful pixels; integrated or absent components keep the exact car and an honest explanation',()=>{
 const contexts=[];
 for(let chassis=0;chassis<9;chassis++)for(const key of ['wing','wheels','hood','aero','lights','exhaust']){
  const c=canvas(),r=benchView(c,{kit,fleet},{chassis,appearance:{},upgrades:{}},key);
  assert.ok(r.pixels>400,`${chassis}/${key}: ${JSON.stringify(r)}`);assert.equal(r.pixels,occupied(c));
  if(r.status==='context'){
   assert.equal(r.source,fleet.exact(chassis).uuid);
   if(key==='lights')assert.equal(r.reason,'Faro di serie, dettaglio sulla carrozzeria');
   else{contexts.push(`${chassis}/${key}`);assert.match(r.reason,/senza|integrato/);}
  }else assert.equal(r.status,'ready');
  if([2,7].includes(chassis)&&key==='aero')assert.equal(r.status,'ready','the actual front splitter is a separate inspectable component');
 }
 // The50 source bodies replace the old49 silhouettes. In particular the new
 // Berlinetta has no separate wing, and every stock exhaust is integrated.
 assert.deepEqual(contexts,['0/wing','0/aero','0/exhaust','1/aero','1/exhaust','2/exhaust','3/hood','3/aero','3/exhaust','4/wing','4/aero','4/exhaust','5/aero','5/exhaust','6/wing','6/aero','6/exhaust','7/exhaust','8/wing','8/hood','8/aero','8/exhaust']);
});
test('stock light macros visibly contain the real lens instead of just filling the frame with bodywork',()=>{
 for(let chassis=0;chassis<9;chassis++){
  const source=fleet.exact(chassis),plain=canvas(),tinted=canvas(),originals=[];
  const before=benchView(plain,{kit,fleet},{chassis,appearance:{},upgrades:{}},'lights');
  try{
   source.traverse(n=>{if(n.isMesh&&/^GT_headlight_lens/.test(n.name)){
    originals.push([n,n.material,n.geometry.attributes.position.array.slice()]);n.material=n.material.clone();n.material.color.set('#ff0000');
   }});
   const after=benchView(tinted,{kit,fleet},{chassis,appearance:{},upgrades:{}},'lights');
   assert.equal(after.status,'context');assert.equal(after.source,source.uuid);assert.equal(after.pixels,before.pixels);
   let lensPixels=0;
   for(let i=0;i<plain.pixels.length;i+=4)if(Math.abs(plain.pixels[i]-tinted.pixels[i])+Math.abs(plain.pixels[i+1]-tinted.pixels[i+1])+Math.abs(plain.pixels[i+2]-tinted.pixels[i+2])>8)lensPixels++;
   assert.ok(lensPixels>200,`${chassis}: actual lens contributes only ${lensPixels} visible pixels`);
  }finally{
   for(const[n,material,positions]of originals){n.material.dispose();n.material=material;assert.deepEqual(n.geometry.attributes.position.array,positions);}
  }
 }
});
test('all60 manual parts and186 hardware levels produce nonempty rasterized silhouettes',()=>{
 for(const key of ['wing','wheels','hood','aero','lights','exhaust'])for(let level=1;level<=10;level++){
  const c=canvas(),r=benchView(c,{kit,fleet},{chassis:0,appearance:{[key]:level},upgrades:{}},key);assert.ok(r.pixels>100,key+level);assert.equal(r.pixels,occupied(c));
 }
 for(const key of ['motor','grip','brake','brush','gearing','diffuser'])for(let level=0;level<=30;level++){
  const c=canvas(),r=benchView(c,{kit,fleet},{chassis:0,appearance:{},upgrades:{[key]:level}},key);assert.ok(r.pixels>100,key+level);assert.equal(r.pixels,occupied(c));
 }
});
test('missing exact car never borrows car0 in either the bench or race',async()=>{
 const f=new VehicleModels();f.templates.set(0,new THREE.Group());f.read=async()=>{throw Error('offline');};
 await f.load(3);assert.equal(f.status(3),'error');assert.equal(f.forChassis(3),undefined);assert.equal(f.exact(3),undefined);
 const result=benchView(canvas(),{kit,fleet:f},{chassis:3,appearance:{},upgrades:{}},'wing');assert.equal(result.pixels,0);assert.equal(result.status,'loading');f.destroy();
});
test('failed load coalesces, does not retry each frame, and explicit retry restores the exact model',async()=>{
 const f=new VehicleModels(),correct=new THREE.Group();let reads=0,release;
 f.read=async()=>{reads++;if(reads===1)throw Error('temporary503');return new Promise(resolve=>{release=()=>resolve(correct);});};
 await f.load(4);assert.equal(f.status(4),'error');
 for(let i=0;i<60;i++)f.forChassis(4);assert.equal(reads,1);
 const a=f.retry(4),b=f.retry(4);assert.equal(a,b);assert.equal(reads,2);release();await a;
 assert.equal(f.exact(4),correct);assert.equal(f.status(4),'ready');assert.equal(f.revision,1);f.destroy();
});
test('failed/early canvas frames never poison thumbnail cache; exact arrival repaints pixels',()=>{
 const original=globalThis.document,target=canvas(),f=new VehicleModels();target.dataset={};
 const owner={renderer:{kit,fleet:f},department:'wing',thumbCache:new Map(),preparedOnce:true};
 globalThis.document={createElement:()=>canvas(256,192),getElementById:()=>({querySelector:()=>target})};
 try{
  const config={chassis:1,appearance:{},upgrades:{}};
  Workshop.prototype.paintThumbnails.call(owner,config);assert.equal(owner.thumbCache.size,0);assert.equal(target.dataset.rendered,'false');assert.match(target.style.backgroundImage,/fleet-catalog/);
  f.templates.set(1,fleet.exact(1));f.revision++;
  Workshop.prototype.paintThumbnails.call(owner,config);assert.equal(owner.thumbCache.size,1);assert.ok(occupied(target)>400);assert.equal(target.dataset.rendered,'true');
  const cached=[...owner.thumbCache.values()][0];kit.revision++;
  Workshop.prototype.paintThumbnails.call(owner,config);assert.notEqual([...owner.thumbCache.values()][0],cached);
 }finally{globalThis.document=original;}
});
test('Canvas2D allocation failure has an exact model/level image reference, no exception or blank cache',()=>{
 const result=benchView({getContext:()=>null},{kit},{chassis:0,upgrades:{motor:30}},'motor');assert.equal(result.status,'unavailable');
 const ref=previewReference({chassis:4,upgrades:{motor:30}},'motor');assert.match(ref.url,/garage49\/motor.webp/);assert.match(ref.label,/Lv. 30/);assert.equal(ref.position,'85.71428571428571% 100%');
 assert.match(referenceViewport(ref),/preserveAspectRatio="xMidYMid meet"/);assert.match(referenceViewport(ref),/viewBox="8 3 1.3333333333333333 1"/);
 assert.match(previewReference({chassis:7},'car').position,/50% 100%/);
});
test('post-prepare hook works through Canvas2D studio and cannot repaint a closed or superseded garage',async()=>{
 const original=globalThis.document,garage={open:true};globalThis.document={getElementById:()=>garage};
 let release,renders=0,reads=0;const deferred=new Promise(resolve=>release=resolve);
 const owner={renderer:{studio:{ready:deferred,fleet:{load:async()=>{reads++;}}}},department:'fleet',previewCar:2,profile:{data:{car:0}},thumbCache:new Map([['empty',{}]]),render(){renders++;}};
 try{
  const one=Workshop.prototype.prepared.call(owner);garage.open=false;release();await one;assert.equal(renders,0);
  garage.open=true;await Workshop.prototype.prepared.call(owner);assert.equal(reads,2);assert.equal(renders,1);assert.equal(owner.thumbCache.size,0);assert.equal(owner.preparedOnce,true);
 }finally{globalThis.document=original;}
});
test('smooth garage shading interpolates color within each triangle and still depth-tests overlaps',()=>{
 const image={width:20,height:20,data:new Uint8ClampedArray(1600)},points=[{x:0,y:0,z:0},{x:20,y:0,z:0},{x:0,y:20,z:0},{x:0,y:0,z:1},{x:20,y:0,z:1},{x:0,y:20,z:1}];
 rasterizeSmoothTriangles(image,points,[{ia:0,ib:1,ic:2,colors:[[255,0,0],[0,255,0],[0,0,255]]},{ia:3,ib:4,ic:5,colors:[[0,0,0],[0,0,0],[0,0,0]]}]);
 const i=(5*20+5)*4;assert.ok(image.data[i]>0&&image.data[i+1]>0&&image.data[i+2]>0);assert.equal(image.data[i+3],255);
 assert.notEqual(image.data[0],image.data[4*5]);
});

test('Canvas2D garage retries its initially failed kit and renders real thumbnails after recovery',async()=>{
 const {SoftwareGarage}=await import('../src/render/garage-software.js');
 const originalWindow=globalThis.window,originalFetch=globalThis.fetch,originalRead=VehicleModels.prototype.read,originalDocument=globalThis.document;
 let attempts=0;globalThis.window={matchMedia:()=>({matches:false})};
 VehicleModels.prototype.read=async()=>new THREE.Group();
 globalThis.fetch=async()=>{attempts++;if(attempts===1)return new Response('temporary503',{status:503});return new Response(await readFile(new URL('../assets/workshop49/parts.glb.gz',import.meta.url)));};
 let studio;
 try{
  studio=new SoftwareGarage();await studio.ready;
  assert.equal(studio.kit,undefined);assert.equal(studio.assetKit.loadRequest,null);
  assert.equal(benchView(canvas(),{studio},{chassis:0,upgrades:{}},'motor').pixels,0);
  const target=canvas();target.dataset={hardware:'motor',level:'12'};
  const garage={open:true},owner={renderer:{studio},department:'mechanics',profile:{data:{car:0}},thumbCache:new Map(),render(){Workshop.prototype.paintThumbnails.call(this,{chassis:0,appearance:{},upgrades:{motor:12}});}};
  globalThis.document={createElement:()=>canvas(256,192),getElementById:id=>id==='garage'?garage:{querySelectorAll:()=>[target]}};
  await Workshop.prototype.prepared.call(owner,{retry:true});
  assert.equal(attempts,2);assert.equal(studio.kit,studio.assetKit);assert.ok(studio.kit.items.has('MECH_motor_12'));assert.equal(studio.kit.ownedRoots.size,247); // source scene +246 detached assemblies
  await Workshop.prototype.prepared.call(owner,{retry:true});assert.equal(attempts,2);assert.equal(studio.kit.ownedRoots.size,247);
  assert.ok(occupied(target)>200);assert.equal(target.dataset.rendered,'true');assert.equal(owner.thumbCache.size,1);
  studio.destroy();assert.equal(studio.assetKit.ownedRoots.size,0);
 }finally{studio?.destroy();VehicleModels.prototype.read=originalRead;globalThis.fetch=originalFetch;globalThis.window=originalWindow;globalThis.document=originalDocument;}
});
