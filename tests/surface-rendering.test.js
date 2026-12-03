import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
import {surfaceFragments} from '../src/render/surface-fragments.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {surfaceMesh,SURFACE_RENDER_TYPES,setSurfaceTime}=await import('../src/render/surface-materials.js');
const {precipitation}=await import('../src/render/precipitation.js');
const zone=type=>({type,label:type,short:type,color:type==='ice'?'#b7d2dc':type==='leaves'?'#a76d32':'#6e858b',start:3,length:2,lane:0});

test('hazard silhouettes differ, stay deterministic and follow the banked deck',()=>{
 const track={index:1,laneOffset:()=>.1,sample:s=>({x:s,y:0,z:.3,tx:1,ty:0,nx:0,ny:1,bank:.32,grade:0})};
 const counts=new Set();
 for(const type of ['leaves','water','oil','ice','grit']){
  const z=zone(type),a=surfaceFragments(track,z),b=surfaceFragments(track,{...z});
  assert.deepEqual(a,b);assert.equal(surfaceFragments(track,z),a);assert.ok(a.length<=90);
  for(const piece of a)for(const p of piece.corners){
   const height=.3-p.y*Math.tan(.32);
   assert.ok(p.z>=height-1e-8&&p.z<height+.009);
   assert.ok(Number.isFinite(p.x+p.y+p.z+p.u+p.v));
  }
  counts.add(a[0].corners.length);
 }
 assert.equal(counts.size,4);
 assert.equal(surfaceFragments(track,zone('leaves'))[0].corners.length,16);
});

test('each hazard is one bounded mesh, with PBR films and all shader inputs present before warmup',()=>{
 const track=createTrack(1);
 let water;
 for(const type of SURFACE_RENDER_TYPES){
  const mesh=surfaceMesh(track,zone(type)),g=mesh.geometry,m=mesh.material;
  assert.ok(g.attributes.position.count<1600);assert.ok(g.index.count<=90*16*3);
  assert.ok(g.attributes.position.array.every(Number.isFinite));assert.ok(g.attributes.normal.array.every(Number.isFinite));
  assert.equal(g.attributes.surfacePhase.count,g.attributes.position.count);assert.equal(g.attributes.uv.count,g.attributes.position.count);
  assert.ok(g.boundingSphere.radius>0);assert.equal(m.metalness,0);
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('vSurfaceUv=uv'));assert.ok(shader.uniforms.surfaceClock);
  if(type==='water')water=shader.uniforms.surfaceClock;
  if(['water','oil','ice','snow','damp'].includes(type)){assert.equal(m.transparent,true);assert.equal(m.depthWrite,false);assert.equal(m.forceSinglePass,true);assert.ok(m.roughness<.25);}
  else assert.equal(m.transparent,false);
  if(type==='leaves')assert.ok(shader.fragmentShader.includes('float rib='));
  if(type==='ice')assert.ok(shader.fragmentShader.includes('float fractures='));
  let disposed=0;g.addEventListener('dispose',()=>disposed++);m.addEventListener('dispose',()=>disposed++);g.dispose();m.dispose();assert.equal(disposed,2);
 }
 setSurfaceTime(8.25);assert.equal(water.value,8.25);setSurfaceTime(NaN);assert.equal(water.value,8.25);
});

test('rain is a bounded world-space batch with fixed impact sites and no tunnel leaks',()=>{
 const original=globalThis.matchMedia;globalThis.matchMedia=()=>({matches:true});
 try{
  const track=createTrack(1,{lanes:4});track.weather='rain';const mesh=precipitation(track),g=mesh.geometry;
  assert.ok(g.attributes.position.count>0&&g.attributes.position.count<=900*4);assert.equal(g.index.count,g.attributes.position.count/4*6);
  for(const name of ['position','corner','offsetPhase','upAxis'])assert.ok(g.attributes[name].array.every(Number.isFinite));
  assert.ok(mesh.material.vertexShader.includes('vec4(.14,1.0,.055,0.0)'));assert.ok(mesh.material.uniforms.fogColor);
  assert.ok(mesh.material.forceSinglePass);assert.equal(mesh.material.depthWrite,false);
  const before=Array.from(g.attributes.position.array);mesh.material.uniforms.clock.value=3;
  assert.deepEqual(Array.from(g.attributes.position.array),before);
  g.dispose();mesh.material.dispose();
  const tunnel={...track,sample:s=>({...track.sample(s),tunnel:true})};const dryRoof=precipitation(tunnel);assert.equal(dryRoof.geometry.attributes.position.count,0);dryRoof.geometry.dispose();dryRoof.material.dispose();
  track.weather='dry';assert.equal(precipitation(track),null);
 }finally{if(original)globalThis.matchMedia=original;else delete globalThis.matchMedia;}
});

test('wet leaves settle darker and flatter; ice has millimetre side faces on the running surface',()=>{
 const dry={index:1,weather:'dry',laneOffset:()=>.1,sample:s=>({x:s,y:0,z:.1+Math.sin(s)*.02,tx:1,ty:0,nx:0,ny:1,bank:.22,grade:Math.cos(s)*.02})};
 const wet={...dry,weather:'rain'},z=zone('leaves');
 const a=surfaceFragments(dry,{...z}),b=surfaceFragments(wet,{...z});
 for(let i=0;i<a.length;i++)for(let j=0;j<a[i].corners.length;j++){
  const p=a[i].corners[j],q=b[i].corners[j];
  assert.ok(p.z>=p.baseZ&&q.z>=q.baseZ);assert.ok(q.z-q.baseZ<=p.z-p.baseZ+1e-10);
  assert.ok(p.z-p.baseZ<.01);
 }
 const dryMesh=surfaceMesh(dry,{...z}),wetMesh=surfaceMesh(wet,{...z});
 const sum=mesh=>mesh.geometry.attributes.color.array.reduce((a,b)=>a+b,0);
 assert.ok(sum(wetMesh)<sum(dryMesh)*.75);assert.ok(wetMesh.material.roughness<dryMesh.material.roughness);
 const icy=surfaceMesh(dry,zone('ice')),pieces=surfaceFragments(dry,zone('ice'));
 assert.equal(icy.geometry.index.count,pieces.length*9*9,'top fans and two side triangles per edge');
 assert.ok(icy.material.transparent&&icy.material.opacity<.8);
 for(const mesh of [dryMesh,wetMesh,icy]){mesh.geometry.dispose();mesh.material.dispose();}
});
