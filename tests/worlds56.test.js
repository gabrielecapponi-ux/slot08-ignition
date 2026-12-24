import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {WORLD_DETAIL51,PHOTO_WORLDS56,assembleWorldDetail51}=await import('../src/render/world-detail51.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {bookBridge56,leather56,photoWorld56,shelterFinish56}=await import('../src/render/shelter56.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}});
globalThis.ProgressEvent??=class{constructor(type,values){Object.assign(this,values);}};
const dir=new URL('../assets/worlds56/',import.meta.url),first={playroom:0,garden:20};
const loaded=async file=>{const raw=await readFile(new URL(file+'.glb',dir));return(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;};

test('both photographed packs carry every object, one shared material and an exact compressed copy',async()=>{
 for(const theme of PHOTO_WORLDS56)for(const [tier,budget] of [['',7e6],['-mobile',3.5e6]]){
  const raw=await readFile(new URL(theme+tier+'.glb',dir)),gz=await readFile(new URL(theme+tier+'.glb.gz',dir));
  assert.ok(gunzipSync(gz).equals(raw),theme+tier);assert.ok(raw.length<budget,theme+tier+' '+raw.length);
  const doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));assert.equal(doc.materials.length,1);
  for(const [name] of WORLD_DETAIL51[theme])assert.ok(doc.nodes.some(n=>n.name?.replace('W51_','').split('__')[0]===name),theme+' '+name);
 }
 for(const name of ['cardboard','books','pages','paint','sign','glass'])assert.ok(existsSync(new URL('../assets/real56/'+name+'.webp',import.meta.url)),name);
});
test('all twenty circuits keep every object off the road, inside budget, and open on different scenery',async()=>{
 for(const theme of PHOTO_WORLDS56){
  const starts=new Set();
  for(let round=0;round<10;round++){
   const track=createTrack(0,{lanes:4,career:first[theme]+round});assert.equal(track.theme,theme);
   const field=createLandscape(track),world=assembleWorldDetail51(track,await loaded(theme+'-mobile'),{compact:true});
   assert.ok(world.placements.length>=12,theme+round+' '+world.placements.length);assert.ok(world.triangles<160_000,theme+round+' '+world.triangles);assert.ok(world.drawCalls<=12);
   for(const p of world.placements)assert.ok(field.distance(p.x,p.y)>=.65+(track.extraWidth??0)+.50+p.footprint-1e-6,theme+round+' '+p.name);
   starts.add([...world.placements].sort((a,b)=>a.sourceDistance-b.sourceDistance).slice(0,4).map(p=>p.name).join());world.destroy();
  }
  assert.ok(starts.size>=9,theme+' '+starts.size);
 }
});
test('the bridge of books leaves the road open and rests on the floor',()=>{
 let seen=0;
 for(let round=0;round<10;round++){
  const track=createTrack(0,{lanes:4,career:round});for(const l of (track.landmarks??[]).filter(l=>l.kind==='book-bridge')){
   seen++;const root=bookBridge56(track,l),p=track.sample((l.start+l.end)/2),half=.65+(track.extraWidth??0);root.updateMatrixWorld(true);
   const ray=(d,h)=>new THREE.Raycaster(new THREE.Vector3(p.x+p.nx*d-p.tx*4,p.z+h,p.y+p.ny*d-p.ty*4),new THREE.Vector3(p.tx,0,p.ty),0,8).intersectObject(root).length;
   for(const d of [-half,0,half])for(const h of [.1,.6,1.1])assert.equal(ray(d,h),0,'open at '+d+' '+h);
   assert.ok(ray(half+.35,.5)>0);assert.ok(ray(0,1.3)>0);
  }
 }
 assert.ok(seen>=3,'circuits with a bridge '+seen);
});
test('only the two rebuilt worlds change; the finishes need no browser',()=>{
 assert.deepEqual([...PHOTO_WORLDS56],['playroom','garden']);for(const t of ['seaside','orbital','arcade',undefined])assert.equal(photoWorld56(t),false);
 for(const t of PHOTO_WORLDS56){const f=shelterFinish56(t);assert.ok(f.tile>0&&f.shell.isMeshStandardMaterial);assert.equal(f.shell.emissive.getHex(),0);}
 const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>',uniforms:{}};leather56().onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/vec3\[12\]/);assert.match(shader.fragmentShader,/vec3\[20\]/);assert.doesNotMatch(shader.fragmentShader,/NaN/);
});
test('the road ahead stays in focus while racing and softens only in a crash',async()=>{
 const {LENS56}=await import('../src/render/lens55.js'),circle=(l,z,plane=1)=>Math.max(0,z-plane*l.sharp)/z*l.iris;
 for(const z of [1,3,6,10,14])assert.equal(circle(LENS56.race,z),0,'sharp at '+z+' m');
 assert.ok(circle(LENS56.race,400)*1080<2.5,'even the horizon stays readable');assert.ok(circle(LENS56.crash,20)>circle(LENS56.race,20)*3);
});
