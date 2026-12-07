import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile}from'node:fs/promises';
import {register}from'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const{Scene3D}=await import('../src/render/scene3d.js');
const{finishCarDetail52}=await import('../src/render/car-detail52.js');
const{installCarMotion}=await import('../src/render/wheel-motion.js');
const{installCarShelter}=await import('../src/render/tunnel-lighting.js');
const compile=m=>{const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader,{});return shader;};
const materials=root=>{const set=new Set();root.traverse(n=>{if(n.isMesh)set.add(n.material);});return set;};
function dispose(root){const gs=new Set();root.traverse(n=>{if(n.isMesh)gs.add(n.geometry);});for(const g of gs)g.dispose();for(const m of materials(root))m.dispose();}
async function load(id){const b=await readFile(new URL(`../assets/fleet-${id}.glb`,import.meta.url));return(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}

test('one owned alloy shared by static trim and wheels stays alive and gets exactly one shelter wrapper',async()=>{
 const source=await load(0),root=new THREE.Group(),g=new THREE.BoxGeometry(),template=new THREE.MeshPhysicalMaterial({name:'MAT_forged_aluminium'}),body=new THREE.Mesh(g,template),wheel=new THREE.Mesh(g,template);wheel.userData.carSurface='wheel';root.add(body,wheel);finishCarDetail52(root);
 const original=body.material;let disposed=0;original.addEventListener('dispose',()=>disposed++);installCarMotion(root,source);
 assert.equal(disposed,0,'motion must not dispose a material still used by static body trim');assert.equal(body.material,original);assert.notEqual(wheel.material,original);
 installCarShelter(root);root.userData.shelter.value=.37;const uniform=root.userData.shelter,key=wheel.material.customProgramCacheKey();installCarShelter(root);
 assert.equal(root.userData.shelter,uniform);assert.equal(root.userData.shelter.value,.37);assert.equal(wheel.material.customProgramCacheKey(),key);assert.ok(key.includes('slot-metal-detail52'));
 for(const m of materials(root)){const shader=compile(m);assert.equal((shader.fragmentShader.match(/uniform float carShelter;/g)??[]).length,1);assert.equal((shader.fragmentShader.match(/outgoingLight\*=1.0-carShelter;/g)??[]).length,1);assert.equal(shader.uniforms.carShelter,uniform);assert.equal((shader.vertexShader.match(/varying vec3 finishPoint52;/g)??[]).length,1);}
 dispose(root);assert.equal(disposed,1);template.dispose();dispose(source);
});

test('real batches of all nine cars compose detail, rolling and shelter shaders without duplicate uniforms or cross-car dimming',async()=>{
 for(let id=0;id<9;id++){const source=await load(id),roots=[];
  for(let copy=0;copy<2;copy++){const root=Scene3D.prototype.batch(source);finishCarDetail52(root);installCarMotion(root,source);installCarShelter(root);roots.push(root);}
  roots[0].userData.shelter.value=.42;assert.equal(roots[1].userData.shelter.value,0);
  for(const root of roots){const uniform=root.userData.shelter;for(const m of materials(root)){const shader=compile(m);assert.equal((shader.fragmentShader.match(/uniform float carShelter;/g)??[]).length,1,`car${id}/${m.name}`);assert.equal((shader.fragmentShader.match(/outgoingLight\*=1.0-carShelter;/g)??[]).length,1);assert.equal(shader.uniforms.carShelter,uniform);assert.ok((shader.vertexShader.match(/uniform vec4 slotAxles;/g)??[]).length<=1);assert.ok((shader.vertexShader.match(/varying vec3 finishPoint52;/g)??[]).length<=1);}}
  const a=materials(roots[0]),b=materials(roots[1]);for(const m of a)assert.ok(!b.has(m),'per-car shelter materials remain private');roots.forEach(dispose);dispose(source);
 }
});

test('rebinding a sheltered shared material to another car cannot steal its uniform or stack its shader wrapper',()=>{
 const geometry=new THREE.BoxGeometry(),template=new THREE.MeshPhysicalMaterial({name:'MAT_forged_aluminium'}),a=new THREE.Group(),b=new THREE.Group();a.add(new THREE.Mesh(geometry,template),new THREE.Mesh(geometry,template));finishCarDetail52(a);installCarShelter(a);a.userData.shelter.value=.42;
 const borrowed=new THREE.Mesh(geometry,a.children[0].material);borrowed.userData.ownMaterial=true;b.add(borrowed);installCarShelter(b);assert.notEqual(borrowed.material,a.children[0].material);assert.notEqual(b.userData.shelter,a.userData.shelter);assert.equal(b.userData.shelter.value,0);
 const key=borrowed.material.customProgramCacheKey();assert.equal((key.match(/slot41-car-shelter/g)??[]).length,1);const own=borrowed.material;for(let i=0;i<3;i++)installCarShelter(b);assert.equal(borrowed.material,own);assert.equal(borrowed.material.customProgramCacheKey(),key);
 for(const root of [a,b]){const shader=compile(root.children[0].material);assert.equal(shader.uniforms.carShelter,root.userData.shelter);assert.equal((shader.fragmentShader.match(/uniform float carShelter;/g)??[]).length,1);assert.equal((shader.fragmentShader.match(/outgoingLight\*=1.0-carShelter;/g)??[]).length,1);}
 b.userData.shelter.value=.11;assert.equal(a.userData.shelter.value,.42);for(const root of[a,b])for(const m of materials(root))m.dispose();geometry.dispose();template.dispose();
});
