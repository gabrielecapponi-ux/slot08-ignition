import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {buildDetour63}=await import('../src/render/detour63.js');

test('every fork has its signs, light, beside the road and never on it',()=>{
 let warned=0,tips=0,forks=0;
 for(let id=0;id<80;id++){
  const t=createTrack(0,{career:id,lanes:4}),g=buildDetour63(t);g.updateMatrixWorld(true);
  if(!t.detour63){assert.equal(g.children.length,0);continue;}forks++;
  let triangles=0;g.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});assert.ok(triangles<400,`${id}: ${triangles}`);
  const names=g.children.map(o=>o.name);if(names.includes('Preavviso bivio 63'))warned++;if(names.includes('Punta bivio 63'))tips++;
  for(const o of g.children.filter(o=>o.name)){const v=o.getWorldPosition(new THREE.Vector3());
   for(let s=0;s<t.length;s+=.15)for(const lane of t.lanes){const p=t.pose(s,lane);if(Math.abs(p.z-v.y)<1.1)assert.ok(Math.hypot(p.x-v.x,p.y-v.z)>.24,`${id} ${o.name} on lane ${lane}`);}}
 }
 assert.ok(forks>=43&&warned>=forks-4&&tips>=forks-4,`${forks} forks, ${warned} early signs, ${tips} tips`);
});
