import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {Scene3D}=await import('../src/render/scene3d.js');

test('workshop glazing follows the shared environment and rotation without changing race/source glass',()=>{
 const owner=Object.create(Scene3D.prototype),first=new THREE.Texture(),second=new THREE.Texture();
 Object.assign(owner,{garage:true,mobile:true,track:{bounds:{minX:0,maxX:1,minY:0,maxY:1},theme:'forest',index:0,weather:'dry'},photoLighting:{studio:first},scene:new THREE.Scene(),sun:new THREE.DirectionalLight(),hemi:new THREE.HemisphereLight(),fill:new THREE.DirectionalLight(),renderer:{},cars:new Map()});
 const source=new THREE.MeshPhysicalMaterial({roughness:.11,envMapIntensity:1.22}),glass=source.clone(),root=new THREE.Group(),mesh=new THREE.Mesh(new THREE.BoxGeometry(),glass);mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);owner.cars.set('workshop',root);
 owner.scene.environment=first;owner.bindWorkshopGlass(glass);owner.applyLighting();
 assert.equal(glass.envMap,first);assert.equal(glass.envMapIntensity,.85);assert.equal(glass.roughness,.14);assert.equal(source.envMap,null);assert.equal(source.roughness,.11);assert.equal(source.envMapIntensity,1.22);
 owner.photoLighting.studio=second;owner.scene.environmentRotation.set(.2,.6,0);owner.applyLighting();
 assert.equal(glass.envMap,second);assert.ok(glass.envMapRotation.equals(owner.scene.environmentRotation));
 let firstDisposed=0,secondDisposed=0,materialDisposed=0;first.addEventListener('dispose',()=>firstDisposed++);second.addEventListener('dispose',()=>secondDisposed++);glass.addEventListener('dispose',()=>materialDisposed++);
 owner.clearCars();assert.equal(materialDisposed,1);assert.equal(firstDisposed,0);assert.equal(secondDisposed,0);source.dispose();first.dispose();second.dispose();
});
