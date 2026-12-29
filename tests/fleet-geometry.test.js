import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { register } from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {gltfLoader61}=await import('../src/render/asset-kit.js');
const {SoftwareGarage}=await import('../src/render/garage-software.js');

test('each chassis loads once at slot scale and supplies its own painted, glazed body',async()=>{
  const models=new VehicleModels();
  const bodies=new Set(),calls=new Map();
  // The packed copy is what a page asks for: count the real requests.
  const web=globalThis.fetch;globalThis.fetch=async url=>{if(String(url).startsWith('file:'))calls.set(url,(calls.get(url)||0)+1);return web(url);};
  for(let chassis=0;chassis<9;chassis++){
    const [a,b]=await Promise.all([models.load(chassis),models.load(chassis)]);
    assert.ok(a);assert.equal(a,b);assert.equal(models.forChassis(chassis),a);
    const size=new THREE.Box3().setFromObject(a).getSize(new THREE.Vector3());
    assert.ok(size.x>.25&&size.x<.43&&size.y>.06&&size.y<.17);
    const colors=new Set();
    a.traverse(n=>{if(n.isMesh)colors.add(n.material.name);});
    assert.ok(colors.has('MAT_lime_enamel')&&colors.has('MAT_smoked_glass'));
    const body=a.getObjectByName('GT_body');assert.ok(body);
    // GLTFLoader represents a multi-material body as a Group. The closed and
    // Targa variants also share the lower body but have a different real roof.
    const shell=createHash('sha256');let paintedMeshes=0;
    a.traverse(node=>{if(!node.isMesh||!node.material.name.startsWith('MAT_lime_enamel'))return;paintedMeshes++;for(const attribute of [node.geometry.attributes.position,node.geometry.index].filter(Boolean))shell.update(Buffer.from(attribute.array.buffer,attribute.array.byteOffset,attribute.array.byteLength));});
    assert.ok(paintedMeshes>0);bodies.add(shell.digest('hex'));
    const projected=SoftwareGarage.prototype.mesh.call({},a,{chassis,appearance:{decal:1,paint:'#b31f55'}},false);
    assert.ok(projected.faces.length>1000);
    assert.ok(projected.vertices.every(p=>Number.isFinite(p.x+p.y+p.z)));
  }
  assert.equal(bodies.size,9);
  assert.equal(calls.size,9);
  assert.ok([...calls.values()].every(count=>count===1));
  globalThis.fetch=web;models.destroy();assert.equal(models.templates.size,0);
});
