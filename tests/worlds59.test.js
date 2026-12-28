import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {WORLD_DETAIL51,PHOTO_WORLDS59,assembleWorldDetail51}=await import('../src/render/world-detail51.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {LIVING59,planLiving59}=await import('../src/render/living59.js');
const {buildSafetyRail}=await import('../src/render/safety-rail.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}});
globalThis.ProgressEvent??=class{constructor(type,values){Object.assign(this,values);}};
const dir=new URL('../assets/worlds59/',import.meta.url),first={arcade:10,seaside:30,paddock:40,orbital:50,underwater:60,galleon:70};
const header=raw=>JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const loaded=async file=>{const raw=Uint8Array.from(gunzipSync(await readFile(new URL(file+'.glb.gz',dir))));return(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;};

test('the six rebuilt worlds are high definition on a computer and light on a phone',async()=>{
 assert.deepEqual([...PHOTO_WORLDS59].sort(),Object.keys(first).sort());
 for(const theme of PHOTO_WORLDS59)for(const [tier,budget,least,most] of [['',14e6,15000,24000],['-mobile',5.2e6,4500,12000]]){
  const raw=gunzipSync(await readFile(new URL(theme+tier+'.glb.gz',dir)));assert.ok(raw.length<budget,theme+tier+' '+raw.length);
  if(tier)assert.ok((await readFile(new URL(theme+tier+'.glb',dir))).equals(raw),'plain copy for browsers that cannot decompress '+theme);
  const doc=header(raw);assert.equal(doc.materials.length,1);assert.equal(doc.materials[0].name,'W59_'+theme);
  for(const [name] of WORLD_DETAIL51[theme]){
   const node=doc.nodes.find(n=>n.name?.replace('W51_','').split('__')[0]===name);assert.ok(node,theme+' '+name);
   const tris=doc.meshes[node.mesh].primitives.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);assert.ok(tris>=least&&tris<=most,theme+tier+' '+name+' '+tris);
  }
 }
});
for(const theme of Object.keys(first))test('ten '+theme+' circuits keep every new object off the road and inside the phone budget',async()=>{
 const starts=new Set();
 for(let round=0;round<10;round++){
  const track=createTrack(0,{lanes:4,career:first[theme]+round});assert.equal(track.theme,theme);
  const field=createLandscape(track),world=assembleWorldDetail51(track,await loaded(theme+'-mobile'),{compact:true});
  assert.ok(world.placements.length>=12,round+' '+world.placements.length);assert.ok(world.triangles<190_000,round+' '+world.triangles);assert.ok(world.drawCalls<=12);
  for(const p of world.placements)assert.ok(field.distance(p.x,p.y)>=.65+(track.extraWidth??0)+.50+p.footprint-1e-6,round+' '+p.name);
  starts.add([...world.placements].sort((a,b)=>a.sourceDistance-b.sourceDistance).slice(0,4).map(p=>p.name).join());world.destroy();
 }
 assert.ok(starts.size>=8,'different opening scenery '+starts.size);
});
test('the animated creatures carry twelve poses and never cross the road',async()=>{
 for(const kind of new Set(Object.values(LIVING59).flat().map(e=>e.kind))){
  const gz=await readFile(new URL('../assets/living59/'+kind+'.glb.gz',import.meta.url)),raw=gunzipSync(gz);assert.ok(gz.length<900_000,kind+' '+gz.length);assert.equal(header(raw).meshes[0].primitives[0].targets.length,11,kind);
 }
 const at=new THREE.Vector3();
 for(const [theme,start] of Object.entries({...first,garden:20}))for(let round=0;round<10;round+=3){
  const track=createTrack(0,{lanes:4,career:start+round}),road=Array.from({length:500},(_,i)=>track.sample(track.length*i/500));
  (LIVING59[theme]??[]).forEach((entry,index)=>planLiving59(track,entry,entry.count,index+1).forEach(p=>{
   for(let t=0;t<120;t+=6){p.place(t,at);assert.ok(Number.isFinite(at.x+at.y+at.z));
    for(const q of road)assert.ok(Math.hypot(at.x-q.x,at.z-q.y,at.y-(q.z+.15))>.45,theme+round+' '+entry.kind+' t'+t);}
  }));
 }
});
test('every opening of the guardrail ends in a rolled terminal',()=>{
 const track=createTrack(0,{lanes:4,career:23}),caps=buildSafetyRail(track).children.find(o=>o.name==='Terminali del guardrail');
 assert.ok(caps&&caps.count>=2&&caps.count%2===0,'terminals '+caps?.count);
});
