import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {gltfLoader61}=await import('../src/render/asset-kit.js');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:8,height:8,close(){}});
globalThis.ProgressEvent??=class{constructor(type,values){Object.assign(this,values);}};
const read=async name=>{let b=await readFile(new URL('../assets/'+name,import.meta.url));if(name.endsWith('.gz'))b=gunzipSync(b);b=Uint8Array.from(b);return(await gltfLoader61().parseAsync(b.buffer,'')).scene;};
/** node name + material → triangles and box, whatever the internal order */
const inventory=root=>{root.updateMatrixWorld(true);const map=new Map();root.traverse(n=>{if(!n.isMesh)return;let named=n;while(named.parent?.name&&/_\d+$/.test(named.name)&&named.parent.children.length>1&&named.parent.name===named.name.replace(/_\d+$/,''))named=named.parent;
 const key=named.name+'|'+n.material.name,box=new THREE.Box3().setFromObject(n,true),old=map.get(key)??{tri:0,box:new THREE.Box3(),attributes:Object.keys(n.geometry.attributes).sort().join()};old.tri+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;old.box.union(box);map.set(key,old);});return map;};
const pairs=[...Array.from({length:9},(_,i)=>['fleet-'+i+'.glb','mesh61/fleet-'+i+'.glb'])];
for(const [from,to] of pairs)test('meshoptimizer keeps every piece of '+from,async()=>{
 const a=inventory(await read(from)),b=inventory(await read(to));assert.deepEqual([...b.keys()].sort(),[...a.keys()].sort());
 for(const [key,x] of a){const y=b.get(key);assert.ok(Math.abs(x.tri-y.tri)<=Math.max(2,x.tri*.005),key+' '+x.tri+' '+y.tri);assert.ok(x.box.min.distanceTo(y.box.min)<2e-4&&x.box.max.distanceTo(y.box.max)<2e-4,key+' moved');assert.equal(y.attributes,x.attributes,key);}
 const size=async n=>(await readFile(new URL('../assets/'+n,import.meta.url))).length;assert.ok(await size(to)<await size(from)*.80);
});
