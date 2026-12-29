import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';

const script=fileURLToPath(new URL('../scripts/art/quantize-fleet50.py',import.meta.url));
function fixture(shared){
 const chunks=[],views=[],accessors=[];let offset=0;
 const add=(values,type,componentType)=>{
  const size=componentType===5123?2:4,bytes=Buffer.alloc(values.length*size);
  values.forEach((v,i)=>componentType===5123?bytes.writeUInt16LE(v,i*size):bytes.writeFloatLE(v,i*size));
  const view=views.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;
  chunks.push(bytes,Buffer.alloc((-bytes.length%4+4)%4));offset+=bytes.length+(-bytes.length%4+4)%4;
  return accessors.push({bufferView:view,componentType,type,count:values.length/({VEC3:3,VEC2:2,SCALAR:1}[type])})-1;
 };
 // Only A's first triangle collapses on the 10-micrometre position grid.
 // The last triangle repeats the second with reversed winding.
 const a=add([0,0,0,.000004,0,0,1,1,0,0,1,0],'VEC3',5126);
 const b=add([0,0,1,1,0,1,1,1,1,0,1,1],'VEC3',5126);
 const normal=add([0,0,1,0,0,1,0,0,1,0,0,1],'VEC3',5126);
 const uv=add([0,0,1,0,1,1,0,1],'VEC2',5126);
 const ix=add([0,1,2,0,2,3,3,2,0],'SCALAR',5123);
 const primitive=(position,material)=>({attributes:{POSITION:position,NORMAL:normal,TEXCOORD_0:uv},indices:ix,material});
 const primitives=shared?[primitive(a,0),primitive(b,1),primitive(a,1)]:[primitive(a,0)];
 const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives}],materials:[{name:'paint'},{name:'rubber'}],buffers:[{byteLength:offset}],bufferViews:views,accessors};
 let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((-json.length%4+4)%4,32)]);
 const bin=Buffer.concat(chunks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
 header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
 binHeader.writeUInt32LE(bin.length,0);binHeader.writeUInt32LE(0x004e4942,4);
 return Buffer.concat([header,json,binHeader,bin]);
}
function parse(bytes){
 const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length)),binary=bytes.subarray(28+length);
 assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(bytes.readUInt32LE(20+length),binary.length);assert.equal(doc.buffers[0].byteLength,binary.length);
 const raw=index=>{const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];assert.ok(v.byteOffset+v.byteLength<=binary.length);return binary.subarray((v.byteOffset??0)+(a.byteOffset??0),(v.byteOffset??0)+v.byteLength);};
 const indices=p=>{const a=doc.accessors[p.indices],data=raw(p.indices);return Array.from({length:a.count},(_,i)=>data.readUInt16LE(i*2));};
 return{doc,raw,indices};
}
async function quantizeFixture(shared,check){
 const dir=await mkdtemp(join(tmpdir(),'slot08-quantize50-')),path=join(dir,'fleet-2.glb'),before=fixture(shared);
 try{
  await writeFile(path,before);
  const run=()=>{const p=spawnSync('python3',[script,path],{encoding:'utf8'});assert.equal(p.status,0,p.stderr||p.error?.message);};
  run();const result=await readFile(path);assert.deepEqual(gunzipSync(await readFile(path+'.gz')),result);
  const after=parse(result),prior=parse(before);await check(after,prior);
  // A second pass must preserve topology even when the shared stream has been
  // replaced by private accessors on the first pass.
  const topology=after.doc.meshes[0].primitives.map(after.indices);run();
  const again=parse(await readFile(path));assert.deepEqual(again.doc.meshes[0].primitives.map(again.indices),topology);
 }finally{await rm(dir,{recursive:true,force:true});}
}

test('fleet50 rounding compacts private indices and removes collapsed/duplicate triangles',()=>quantizeFixture(false,(after,before)=>{
 const p=after.doc.meshes[0].primitives[0],old=before.doc.meshes[0].primitives[0];
 assert.deepEqual(after.indices(p),[0,2,3]);assert.equal(p.indices,old.indices);
 assert.equal(after.doc.accessors[p.indices].count,3);assert.deepEqual(after.doc.accessors[p.indices].min,[0]);assert.deepEqual(after.doc.accessors[p.indices].max,[3]);
 assert.equal(after.doc.asset.extras.roundedTriangleCleanup50,2);
 assert.equal(after.doc.bufferViews.length,before.doc.bufferViews.length);
 assert.deepEqual(after.raw(p.attributes.NORMAL),before.raw(old.attributes.NORMAL));
 assert.deepEqual(after.raw(p.attributes.TEXCOORD_0),before.raw(old.attributes.TEXCOORD_0));
}));

test('fleet50 rounding separates shared index streams without corrupting another mesh',()=>quantizeFixture(true,(after,before)=>{
 const [a,b,reused]=after.doc.meshes[0].primitives,[old]=before.doc.meshes[0].primitives;
 assert.deepEqual(after.indices(a),[0,2,3]);assert.deepEqual(after.indices(b),[0,1,2,0,2,3]);
 assert.notEqual(a.indices,b.indices);assert.equal(reused.indices,a.indices);
 assert.deepEqual(after.doc.meshes[0].primitives.map(p=>p.material),[0,1,1]);
 assert.deepEqual(after.raw(a.attributes.NORMAL),before.raw(old.attributes.NORMAL));
 assert.deepEqual(after.raw(a.attributes.TEXCOORD_0),before.raw(old.attributes.TEXCOORD_0));
 assert.equal(after.doc.asset.extras.roundedTriangleCleanup50,3);
}));
