import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile}from'node:fs/promises';
import {createHash}from'node:crypto';
const themes=['playroom','garden','seaside','orbital','underwater','arcade','paddock','galleon'];
const asset=(revision,theme,suffix)=>new URL(`../assets/worlds${revision}/${theme}${suffix}`,import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
function doc(b){return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));}

test('all24 new Blender52 families have different actual meshes while all original51 props retain their topology and metric envelope',async()=>{
 const fingerprints=new Set();let additions=0;
 for(const theme of themes){const old=JSON.parse(await readFile(asset(51,theme,'-manifest.json'))),now=JSON.parse(await readFile(asset(52,theme,'-manifest.json'))),raw=await readFile(asset(52,theme,'.glb')),g=doc(raw),bin=raw.subarray(28+raw.readUInt32LE(12));
  assert.equal(now.revision,52);assert.equal(now.reimportVerified,true);assert.equal(now.sha256,sha(raw));assert.equal(now.newFamilies.length,3);assert.equal(now.objects.length,old.objects.length+3);
  for(const previous of old.objects){const current=now.objects.find(o=>o.name===previous.name);assert.ok(current,previous.name);assert.equal(current.triangles,previous.triangles);assert.deepEqual(current.boundsBlender,previous.boundsBlender);}
  for(const name of now.newFamilies){const entry=now.objects.find(o=>o.name===name);assert.ok(entry.triangles>400&&entry.triangles<8000,name+' bounded real geometry');assert.ok(entry.boundsBlender[1][2]-entry.boundsBlender[0][2]>.04);const root=g.nodes.find(n=>n.name===name);assert.ok(root.children.length);const geometry=[];
   function visit(id){const n=g.nodes[id];if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const a=g.accessors[p.attributes.POSITION],v=g.bufferViews[a.bufferView];geometry.push(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength));assert.ok(p.attributes.NORMAL!==undefined&&p.attributes.COLOR_0!==undefined&&p.attributes.TEXCOORD_0!==undefined);}for(const child of n.children??[])visit(child);}
   for(const id of root.children)visit(id);const fingerprint=sha(Buffer.concat(geometry));assert.ok(!fingerprints.has(fingerprint),name+' is not a renamed geometry copy');fingerprints.add(fingerprint);additions++;
  }
  assert.ok(now.mobile.gzipBytes<1_000_000);assert.ok((await readFile(asset(52,theme,'-master.blend'))).length>100_000,'editable original master preserved');
 }
 assert.equal(additions,24);
});
