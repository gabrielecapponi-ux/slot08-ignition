import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {addCarStyle,hiddenStockPart}=await import('../src/render/car-style.js');
const {installHardware}=await import('../src/render/atelier.js');
const {installCarMotion,updateCarMotion}=await import('../src/render/wheel-motion.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const {benchView}=await import('../src/render/part-bench.js');
const {effectiveParts,PARTS,hardwareName}=await import('../src/game/workshop.js');
const {Profile}=await import('../src/game/profile.js');
const {RaceSession}=await import('../src/game/session.js');
const compressed=await readFile(new URL('../assets/workshop40/parts.glb.gz',import.meta.url));
const kit=new AssetKit().ingest(await parseCompressedKit(compressed));kit.useWorkshopParts();
const categories=['motor','grip','brake','brush','gearing','diffuser'];
const digest=root=>{
 const hash=createHash('sha256');root.updateMatrixWorld(true);
 root.traverse(n=>{if(n.isMesh){hash.update(new Uint8Array(n.geometry.attributes.position.array.buffer,n.geometry.attributes.position.array.byteOffset,n.geometry.attributes.position.array.byteLength));if(n.geometry.index)hash.update(new Uint8Array(n.geometry.index.array.buffer,n.geometry.index.array.byteOffset,n.geometry.index.array.byteLength));hash.update(JSON.stringify(n.matrixWorld.elements));}});
 return hash.digest('hex');
};
function disposeOwned(root){const gs=new Set(),ms=new Set();root.traverse(n=>{if(n.userData.ownGeometry)gs.add(n.geometry);if(n.userData.ownMaterial)ms.add(n.material);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}

test('246 Blender assemblies have distinct actual topology, physical bounds and a bounded shared GPU buffer budget',async()=>{
 const bytes=gunzipSync(compressed),doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(kit.items.size,246);assert.ok(compressed.byteLength<2_500_000);assert.ok(doc.buffers[0].byteLength<10*1024*1024);
 for(const [prefix,count] of [...Object.keys(PARTS).map(key=>['PART_'+key+'_',10]),...categories.map(key=>['MECH_'+key+'_',31])]){
   const roots=[...kit.items].filter(([name])=>name.startsWith(prefix));assert.equal(roots.length,count);
   assert.equal(new Set(roots.map(([,root])=>digest(root))).size,count,prefix);
   for(const [name,root] of roots){const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3());assert.ok(size.length()>.01&&size.length()<.50,name);assert.ok([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite));}
 }
 const buffers=new Set();let calls=0;
 for(const root of kit.items.values())root.traverse(n=>{if(n.isMesh){calls++;for(const a of Object.values(n.geometry.attributes))buffers.add(a.array.buffer);if(n.geometry.index)buffers.add(n.geometry.index.array.buffer);}});
 assert.ok([...buffers].reduce((sum,b)=>sum+b.byteLength,0)<10*1024*1024);
 const firstGeometry=root=>{let geometry;root.traverse(n=>{if(n.isMesh&&!geometry)geometry=n.geometry;});return geometry;};
 const garageGeometry=firstGeometry(kit.clone('PART_hood_8',false)),raceGeometry=firstGeometry(kit.clone('PART_hood_8',true));
 assert.ok(garageGeometry?.isBufferGeometry);assert.equal(raceGeometry,garageGeometry);
});

test('the 60 current exterior parts generate distinct macro photographs from their loaded geometry',()=>{
 const w=256,h=112;let pixels;const ctx={clearRect(){pixels=null;},createImageData:()=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(image){pixels=image.data;}};
 const canvas={width:w,height:h,getContext:()=>ctx};
 for(const category of Object.keys(PARTS)){
   const images=[];
   for(let variant=1;variant<=10;variant++){
     benchView(canvas,{kit},{appearance:{[category]:variant}},category);
     assert.ok(pixels.filter((v,i)=>i%4===3&&v>0).length>50,category+'/'+variant);
     images.push(createHash('sha256').update(pixels).digest('hex'));
   }
   assert.equal(new Set(images).size,10,category);
 }
});

test('all 31 levels of each mechanism produce visibly different macro images and never dispose shared kit assets',()=>{
 let freed=0;kit.items.get('MECH_motor_0').traverse(n=>{if(n.isMesh)n.geometry.addEventListener('dispose',()=>freed++);});
 const w=256,h=112;let pixels;const ctx={clearRect(){pixels=null;},createImageData:()=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(image){pixels=image.data;}};
 const canvas={width:w,height:h,getContext:()=>ctx};
 for(const category of categories){
   const images=[];let previous;
   for(let level=0;level<=30;level++){
     benchView(canvas,{kit},{upgrades:{[category]:level}},category);
     const occupied=pixels.filter((v,i)=>i%4===3&&v>0).length;assert.ok(occupied>100,category+'/'+level);
     images.push(createHash('sha256').update(pixels).digest('hex'));
     if(previous){let changed=0,union=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]||previous[i+3])union++;if(Math.abs(pixels[i]-previous[i])+Math.abs(pixels[i+1]-previous[i+1])+Math.abs(pixels[i+2]-previous[i+2])+Math.abs(pixels[i+3]-previous[i+3])>25)changed++;}assert.ok(changed/union>.015,category+' level '+level+' change '+changed/union);}
     previous=pixels.slice();
   }
   assert.equal(new Set(images).size,31,category);
 }
 assert.equal(freed,0);
});

test('all 60 fittings mount on all nine chassis; replacement wheels keep the actual hub centres while spinning',async()=>{
 for(let chassis=0;chassis<9;chassis++){
   const bytes=await readFile(new URL('../assets/fleet-'+chassis+'.glb',import.meta.url));
   const source=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');source.removeFromParent();source.updateMatrixWorld(true);
   for(const category of Object.keys(PARTS))for(let variant=1;variant<=10;variant++){
     const car={chassis,appearance:{[category]:variant}},look=effectiveParts(car);
     const root=Scene3D.prototype.batch(source,n=>!hiddenStockPart(n.name,look));
     addCarStyle(root,car,kit,true,source);root.updateMatrixWorld(true);
     const part=root.getObjectByName('PART_'+category+'_'+variant);assert.ok(part);assert.ok(part.userData.workshop40);
     const bounds=new THREE.Box3().setFromObject(part);assert.ok(bounds.max.y<.24&&bounds.min.y>-.025,category+'/'+variant+'/'+chassis);
     if(category==='wheels'){
       const before=part.children.map(n=>n.getWorldPosition(new THREE.Vector3()));const motion=installCarMotion(root,source);
       assert.equal(motion.wheels.length,4);const carMotion={distance:0,speed:1,throttle:1,state:'slotted'};updateCarMotion(root,carMotion,.01);carMotion.distance=motion.radius*Math.PI/2;updateCarMotion(root,carMotion,.01);
       part.children.forEach((hub,i)=>assert.ok(hub.getWorldPosition(new THREE.Vector3()).distanceTo(before[i])<1e-10));
       for(const {rotor,sign} of motion.wheels)assert.ok(Math.abs(rotor.rotation.z+sign*Math.PI/2)<1e-6);
     }
     root.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite)));disposeOwned(root);
   }
 }
});

test('garage selection survives saving and installs matching engine and chosen exterior parts in the subsequent race',()=>{
 let data;const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
 const p=new Profile(storage);p.data.credits=99999;p.data.results.fill(3);assert.ok(p.selectCar(4));
 for(let i=p.data.upgrades.motor;i<27;i++)assert.ok(p.upgrade('motor'));
 assert.ok(p.equip('hood',8));assert.ok(p.equip('wheels',6));p.save();
 const restored=new Profile(storage);assert.equal(restored.data.car,4);assert.equal(restored.data.upgrades.motor,27);assert.equal(restored.data.appearance.hood,8);
 const session=new RaceSession();session.carIndex=restored.data.car;session.configure({appearance:restored.data.appearance,upgrades:restored.data.upgrades});
 const car=session.player;assert.equal(car.chassis,4);assert.equal(effectiveParts(car).hood,8);
 const garage=new THREE.Group(),race=new THREE.Group();installHardware(garage,car,true,{kit});installHardware(race,car,true,{kit,race:true});
 assert.deepEqual(garage.userData.hardware,race.userData.hardware);assert.equal(race.userData.hardware.motor.model,'MECH_motor_27');assert.equal(race.getObjectByName('MECH_motor_27').visible,false);assert.equal(garage.getObjectByName('MECH_motor_27').visible,true);
 assert.ok(hardwareName('motor',27).includes('Brushless'));
 const raceMeshes=[];race.traverseVisible(n=>{if(n.isMesh)raceMeshes.push(n);});assert.ok(raceMeshes.length<=4,'only exposed underside surfaces render during race');
 const underfloor=new THREE.Box3().setFromObject(race.getObjectByName(race.userData.hardware.diffuser.model));
 assert.ok(underfloor.min.x>-.132,'mechanical floor channels must finish before the exterior tail vanes');
 disposeOwned(garage);disposeOwned(race);
});

test('automatic exterior progression spans all thirty levels and manual choices remain installed',()=>{
 const values=[];for(let level=0;level<=30;level++)values.push(effectiveParts({upgrades:{motor:level,grip:level,brake:level}}));
 assert.equal(new Set(values.map(v=>v.hood)).size,11);assert.ok(values[30].hood>values[20].hood);
 assert.equal(effectiveParts({appearance:{hood:2},upgrades:{motor:30}}).hood,2);
});
