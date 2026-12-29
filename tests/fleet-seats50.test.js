import './helpers/textures.mjs';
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

test('a coachbuilt cabin is complete: the garage never slips generic seats or belts through its windows',async()=>{
 const fleet=new VehicleModels(),shadow=new THREE.Texture();
 const renderer=Object.assign(Object.create(Scene3D.prototype),{
  fleet,compactFleet:{templates:new Map()},cars:new Map(),scene:new THREE.Scene(),rig:{detail:null},kit:null,
  contactShadow:()=>shadow,mobileMaterials(){}
 });
 try{
  for(let id=0;id<9;id++){
   const source=await fleet.load(id);assert.ok(source,'car '+id);
   assert.equal(source.userData.fleetRevision,63);assert.equal(source.userData.hasSeats,true);assert.ok(source.getObjectByName('GT_shell63'));
   const garage=renderer.modelFor({id:'workshop',ai:true,chassis:id,color:'#ef6763',upgrades:{},appearance:{seat:'#a83232'}});
   for(const name of ['Sedile a guscio','Cintura'])assert.equal(garage.getObjectByName(name),undefined,name+' in car '+id);
   assert.equal(seats(garage).length,0);renderer.clearCars();
  }
 }finally{renderer.clearCars();shadow.dispose();fleet.destroy();}
});
