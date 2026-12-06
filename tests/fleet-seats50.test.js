import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {Scene3D}=await import('../src/render/scene3d.js');

const seats=root=>{const found=[];root.traverse(n=>{if(n.isMesh&&n.material?.name.startsWith('MAT_seat'))found.push(n);});return found;};
const triangles=nodes=>nodes.reduce((sum,n)=>sum+(n.geometry.index?.count??n.geometry.attributes.position.count)/3,0);

test('all nine actual50 bodies retain authored seats, recolour privately and avoid fallback interior duplication',async()=>{
 const fleet=new VehicleModels(),loader=new GLTFLoader(),shadow=new THREE.Texture();
 // Keep VehicleModels.read and its real metadata detection. Only transport is
 // local here: the actual released GLB still goes through GLTFLoader.parseAsync.
 fleet.loader.loadAsync=async url=>{const path=new URL(url);path.search='';const b=await readFile(path);return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');};
 const renderer=Object.assign(Object.create(Scene3D.prototype),{
  fleet,compactFleet:{templates:new Map()},cars:new Map(),scene:new THREE.Scene(),rig:{detail:null},kit:null,
  contactShadow:()=>shadow,mobileMaterials(){}
 });
 try{
  for(let id=0;id<9;id++){
   const source=await fleet.read(new URL('../assets/fleet-'+id+'.glb',import.meta.url).href);
   fleet.templates.set(id,source);fleet.requests.set(id,Promise.resolve(source));
   assert.equal(source.userData.fleetRevision,50);assert.equal(source.userData.hasSeats,true,'loader must recognise authored seats '+id);
   const originals=seats(source);assert.ok(originals.length>0&&triangles(originals)>20,'real seat geometry '+id);
   const originalColors=originals.map(n=>n.material.color.getHex()),sourceMaterials=new Set(originals.map(n=>n.material));
   const car={id:'workshop',ai:true,chassis:id,color:'#ef6763',upgrades:{},appearance:{seat:'#a83232'}};
   const garage=renderer.modelFor(car),garageSeats=seats(garage);
   assert.ok(garageSeats.length>0);assert.equal(triangles(garageSeats),triangles(originals));
   // The ordinary loaded kit returns before adding fallback interiors. This
   // deliberately tests the missing-kit branch that used to add generic seats.
   assert.equal(garage.getObjectByName('Sedile a guscio'),undefined,'no generic seats over the real interior '+id);
   assert.equal(garage.getObjectByName('Cintura'),undefined,'no generic harness over the real interior '+id);
   for(const n of garageSeats){assert.equal(n.material.color.getHexString(),'a83232');assert.equal(n.userData.ownMaterial,true);assert.ok(!sourceMaterials.has(n.material));}
   const other=renderer.modelFor({...car,id:'another-car',appearance:{seat:'#ae8157'}}),otherSeats=seats(other);
   assert.ok(otherSeats.length>0);for(const n of otherSeats){assert.equal(n.material.color.getHexString(),'ae8157');assert.ok(!garageSeats.some(g=>g.material===n.material));}
   assert.ok(garageSeats.every(n=>n.material.color.getHexString()==='a83232'),'another car cannot recolour the workshop');
   assert.deepEqual(originals.map(n=>n.material.color.getHex()),originalColors,'shared source paint stays unchanged');
   renderer.clearCars();
  }
 }finally{renderer.clearCars();renderer.lacquer?.dispose();shadow.dispose();fleet.destroy();}
});
