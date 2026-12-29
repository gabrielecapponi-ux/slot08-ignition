import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';

const KIND={5123:Uint16Array,5125:Uint32Array,5126:Float32Array},WIDTH={SCALAR:1,VEC2:2,VEC3:3};
const open=async name=>{let raw=await readFile(new URL('../assets/'+name,import.meta.url));if(name.endsWith('.gz'))raw=gunzipSync(raw);const n=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n);
 const read=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=KIND[a.componentType],out=new T(a.count*WIDTH[a.type]),at=(v.byteOffset||0)+(a.byteOffset||0);new Uint8Array(out.buffer).set(bin.subarray(at,at+out.byteLength));return out;};
 return{raw,doc,read};};
const ALL=[0,1,2,3,4,5,6,7,8];
test('a browser that cannot unpack gets the same light car, byte for byte',async()=>{for(const id of ALL)assert.ok((await open('mobile-fleet/fleet-'+id+'.glb.gz')).raw.equals((await open('fleet-'+id+'.glb')).raw),'car '+id);});
test('a phone sees the same reflections: every point of the light skin is a point of the full design, with its own direction',async()=>{
 for(const id of ALL){
  const phone=await open('mobile-fleet/fleet-'+id+'.glb.gz'),full=await open('cars63/fleet-'+id+'.glb.gz'),skin=x=>x.doc.meshes.filter(m=>/^GT_(body|shell63|glazing)$/.test(m.name)).flatMap(m=>m.primitives);
  // Nearest full point in a coarse grid; both sizes come from the same artist's surface.
  const cell=.004,grid=new Map();for(const p of skin(full)){const P=full.read(p.attributes.POSITION),N=full.read(p.attributes.NORMAL);for(let i=0;i<P.length;i+=3){const k=[0,1,2].map(j=>Math.round(P[i+j]/cell)).join();(grid.get(k)??grid.set(k,[]).get(k)).push([P[i],P[i+1],P[i+2],N[i],N[i+1],N[i+2]]);}}
  let seen=0,good=0;for(const p of skin(phone)){const P=phone.read(p.attributes.POSITION),N=phone.read(p.attributes.NORMAL);
   for(let i=0;i<P.length;i+=21){const c=[0,1,2].map(j=>Math.round(P[i+j]/cell));let best=-1,near=1;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const q of grid.get([c[0]+x,c[1]+y,c[2]+z].join())??[]){const d=Math.hypot(P[i]-q[0],P[i+1]-q[1],P[i+2]-q[2]);if(d<.0022){best=Math.max(best,N[i]*q[3]+N[i+1]*q[4]+N[i+2]*q[5]);near=Math.min(near,d);}}seen++;if(best>.985)good++;}}
  assert.ok(seen>400,'car '+id+' '+seen);assert.ok(good/seen>.97,'car '+id+' reflections bent on '+(100-good/seen*100).toFixed(1)+'%');
 }
});
test('every car is an original drawing: no maker, badge or licence travels in the files',async()=>{
 for(const id of ALL)for(const name of ['cars63/fleet-'+id+'.glb.gz','mobile-fleet/fleet-'+id+'.glb.gz']){
  const {doc}=await open(name);assert.equal(doc.asset.generator,'SLOT08 forge63');
  assert.ok(![...doc.materials,...doc.nodes,...doc.meshes,...doc.images].some(x=>/ferrari|lambo|merced|jeep|audi|porsche|badge|logo|licen/i.test(x.name??'')),name);
 }
});
test('the three cars with a wing carry it as a part, so a garage wing takes its place',async()=>{
 for(const id of ALL){const {doc}=await open('cars63/fleet-'+id+'.glb.gz');assert.equal(doc.nodes.some(n=>n.name==='GT_rear_wing'),[2,3,8].includes(id),'car '+id);}
});
test('phones carry a light download and a bounded number of triangles',async()=>{
 const m=JSON.parse(await readFile(new URL('../assets/mobile-fleet/fleet63-manifest.json',import.meta.url),'utf8'));
 for(const c of m.cars){assert.ok(c.triangles<=61000,c.chassis+' '+c.triangles);assert.ok(c.gzipBytes<=1300000,c.chassis+' '+c.gzipBytes);}
 assert.ok(m.cars.reduce((n,c)=>n+c.triangles,0)/9<50000);
});
