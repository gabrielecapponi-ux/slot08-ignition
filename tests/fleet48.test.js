import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');
const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const fleet=[];
for(let id=0;id<9;id++){
 const raw=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));
 const root=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;
 root.updateMatrixWorld(true);fleet.push(root);
}

test('all nine48 exports contain no coincident triangle surfaces or degenerate faces',()=>{
 for(const [id,root] of fleet.entries()){
  const faces=new Set();let count=0;
  root.traverse(n=>{
   if(!n.isMesh)return;
   const p=n.geometry.attributes.position,ix=n.geometry.index;
   const points=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld));
   for(let k=0;k<(ix?.count??p.count);k+=3){
    const v=[0,1,2].map(j=>points[ix?ix.getX(k+j):k+j]);
    assert.ok(new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).length()>1e-12,`degenerate ${id}/${n.name}`);
    // Compare world-space positions, including reversed winding and different
    // object names: duplicating a second lamp or spoke cannot evade this gate.
    const key=v.map(a=>a.toArray().map(x=>Math.round(x*1e7)).join(',')).sort().join(';');
    assert.ok(!faces.has(key),`overlapping face ${id}/${n.name}`);faces.add(key);count++;
   }
  });
  assert.ok(count>40000&&count<60000);
 }
});

test('the actual48 body triangles clear all four authored tyre envelopes on every car',()=>{
 const scale=.026/.0332,profile=[[0,.0332],[.006,.033],[.0095,.0324],[.0118,.0298],[.013,.026]];
 for(const [id,root] of fleet.entries()){
  const body=root.getObjectByName('GT_body'),p=body.geometry.attributes.position,ix=body.geometry.index;let checked=0;
  for(let k=0;k<ix.count;k+=3){
   const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,ix.getX(k+j)).applyMatrix4(body.matrixWorld));
   for(const weights of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){
    const a=new T.Vector3();weights.forEach((w,j)=>a.addScaledVector(v[j],w));checked++;
    for(const x of [-.091,.096])for(const z of [-.075,.075]){
     const h=Math.abs(a.z-z)/scale,r=Math.hypot(a.x-x,a.y-.026)/scale;
     if(h>=.0129||r<=.0213)continue;
     const end=profile.findIndex(([h1])=>h<=h1);if(end<1)continue;
     const[h0,r0]=profile[end-1],[h1,r1]=profile[end],outer=r0+(r1-r0)*(h-h0)/(h1-h0);
     assert.ok(r>=outer-.0003,`body penetrates rubber ${id}: ${a.toArray()}`);
    }
   }
  }
  assert.ok(checked>15000);
 }
});

test('exported glazing normals are finite, unit length and continuous at coincident vertices',()=>{
 for(const[id,root]of fleet.entries()){
  const glass=root.getObjectByName('GT_glazing');assert.ok(glass);
  const {position:p,normal:n}=glass.geometry.attributes,points=new Map();
  for(let i=0;i<p.count;i++){
   const vector=new T.Vector3().fromBufferAttribute(n,i);
   assert.ok(Number.isFinite(vector.length())&&Math.abs(vector.length()-1)<1e-5);
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e7)).join(',');
   for(const prior of points.get(key)??[])assert.ok(prior.dot(vector)>.999,`split glass normal ${id}`);
   if(!points.has(key))points.set(key,[]);points.get(key).push(vector);
  }
 }
});
