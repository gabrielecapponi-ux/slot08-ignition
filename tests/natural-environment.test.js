import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {terrainFringe}=await import('../src/render/terrain-fringe.js');
const {plantStand,naturalizePlants}=await import('../src/render/trees.js');
const {varyTerrainSampling}=await import('../src/render/natural-surfaces.js');
const {grassVertices,grassIndices}=await import('../src/render/verge-mesh.js');

test('terrain continuation joins the existing edge without approaching any race lane',()=>{
 for(const level of [0,1,2,7,10,14]){
  const track=createTrack(level,{lanes:4}),field=createLandscape(track),mesh=terrainFringe(track,field,new THREE.MeshStandardMaterial()),g=mesh.geometry,p=g.attributes.position;
  assert.ok(p.array.every(Number.isFinite));assert.equal(g.index.count/3,1024);
  for(let i=0;i<g.attributes.normal.count;i++)assert.ok(g.attributes.normal.getY(i)>.85,'fringe faces up toward the camera');
  for(let i=0;i<128;i++){const x=p.getX(i),z=p.getZ(i);assert.ok(Math.abs(p.getY(i)-(field.height(x,z)-.016))<.00002);assert.ok(field.distance(x,z)>3.7);}
 }
});
test('folded foliage stays inside the previous geometry budget and grass has slender dimensions',()=>{
 for(const species of ['oak','pine','palm']){
  const root=new THREE.Group();plantStand(species,[{x:0,y:0,scale:1},{x:2,y:3,scale:.8}],root,'dry');assert.equal(root.children.length,2);
  let triangles=0;
  for(const mesh of root.children){triangles+=mesh.geometry.attributes.position.count/3;assert.equal(mesh.count,2);assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));}
  assert.ok(triangles<5500,species+': '+triangles);
  const wood=root.children[0];assert.equal(wood.geometry.attributes.uv.count,wood.geometry.attributes.position.count);assert.equal(wood.material.map.colorSpace,THREE.SRGBColorSpace);assert.equal(wood.material.bumpMap.colorSpace,THREE.NoColorSpace);
 }
 assert.equal(grassIndices.length/3,192);assert.ok(Math.max(...grassVertices.filter((_,i)=>i%3===1))<.12);
});
test('botanical palette and scale are applied once without tinting unrelated catalogue assets',()=>{
 const foliage=new THREE.MeshStandardMaterial({name:'Botanical sprays',map:new THREE.Texture()}),root=new THREE.Group();root.add(new THREE.Mesh(new THREE.BoxGeometry(),foliage));
 const other=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:'#0099ff'})),kit={items:new Map([['PROP_pine',root],['PROP_warehouse',other]]),footprints:new Map([['PROP_pine',1]])};
 const color=other.material.color.getHex();naturalizePlants(kit);const material=root.children[0].material;
 assert.ok(material.color.r>material.color.b);assert.equal(root.scale.x,.82);assert.equal(other.material.color.getHex(),color);
 naturalizePlants(kit);assert.equal(root.scale.x,.82);assert.equal(root.children[0].material,material);assert.equal(kit.footprints.get('PROP_pine'),.82);
});
test('ground UV variation keeps the normal and roughness sampling aligned at unchanged texture cost',()=>{
 const material=new THREE.MeshStandardMaterial(),shader={vertexShader:'#include <uv_vertex>',fragmentShader:'unchanged'};
 varyTerrainSampling(material);material.onBeforeCompile(shader);
 for(const channel of ['vMapUv','vNormalMapUv','vRoughnessMapUv'])assert.ok(shader.vertexShader.includes(channel+'+=terrainWarp;'));
 assert.equal(shader.fragmentShader,'unchanged');assert.ok(!shader.vertexShader.includes('texture2D'));
});

test('distant ground borrows asynchronously loaded textures and owns only its fade material',()=>{
 const track=createTrack(0,{lanes:4}),source=new THREE.MeshStandardMaterial({map:new THREE.Texture()}),fringe=terrainFringe(track,createLandscape(track),source);
 const color=new THREE.Texture(),normal=new THREE.Texture(),rough=new THREE.Texture();let disposals=0;
 for(const map of [color,normal,rough])map.addEventListener('dispose',()=>disposals++);
 source.map=color;source.normalMap=normal;source.roughnessMap=rough;source.normalScale.set(.3,.3);fringe.onBeforeRender();
 assert.notEqual(fringe.material,source);assert.equal(fringe.material.fog,false);assert.equal(fringe.material.depthWrite,false);
 assert.equal(fringe.material.map,color);assert.equal(fringe.material.normalMap,normal);assert.equal(fringe.material.roughnessMap,rough);assert.equal(fringe.material.normalScale.x,.3);
 fringe.material.dispose();assert.equal(disposals,0,'main terrain remains the texture owner');
});
