import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:8,height:8,close(){}});globalThis.ProgressEvent??=class{constructor(t,v){Object.assign(this,v);}};
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {createTrack}=await import('../src/track/catalog.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {assembleWorldDetail51}=await import('../src/render/world-detail51.js');
const {WORLDS61,route61,walk61}=await import('../src/render/walkers61.js');
const {motionTexture}=await import('../src/render/living59.js');
const routes=JSON.parse(await readFile(new URL('../assets/nav61/routes.json',import.meta.url)));
const pack=async file=>{const b=Uint8Array.from(gunzipSync(await readFile(new URL('../assets/'+file,import.meta.url))));return(await new GLTFLoader().parseAsync(b.buffer,'')).scene;};

test('Recast gives every circuit its animals',()=>{
 assert.equal(Object.keys(routes).length,80);
 for(let id=0;id<80;id++){const track=createTrack(0,{lanes:4,career:id}),need=WORLDS61[track.theme].reduce((n,e)=>n+e.count,0);assert.equal(routes[id].length,need,'circuit '+id);}
});
for(const theme of Object.keys(WORLDS61))test('animals of '+theme+' never walk on the road or through a prop',async()=>{
 const dir=['playroom','garden'].includes(theme)?'worlds56/':'worlds59/',ids=Array.from({length:80},(_,i)=>i).filter(i=>createTrack(0,{lanes:4,career:i}).theme===theme);assert.equal(ids.length,10);
 for(const id of ids){
  const track=createTrack(0,{lanes:4,career:id}),field=createLandscape(track),e=track.extraWidth??0,o={};
  for(const tier of['','-mobile']){const world=assembleWorldDetail51(track,await pack(dir+theme+tier+'.glb.gz'),{compact:!!tier});
   for(const flat of routes[id]){const r=route61(flat);assert.ok(r.length>3&&r.length<27,'length '+r.length);
    for(let d=0;d<r.length;d+=.1){r.place(d,o);assert.ok(field.distance(o.x,o.y)>.35+e+.30,id+' on the road '+field.distance(o.x,o.y));
     for(const p of world.placements)if(p.grounded)assert.ok(Math.hypot(p.x-o.x,p.y-o.y)>p.footprint+.05,id+' inside '+p.name);}}
   world.destroy();}
 }
});
test('a walk goes forward, rests and closes its loop; legs follow the metres',async()=>{
 const entry=WORLDS61.garden[0],w=walk61(entry,11.3,5);let last=0,rest=0,fastest=0;
 for(let t=0;t<w.period*2;t+=.05){const d=w.at(t);assert.ok(d>=last-1e-6,'backwards at '+t);if(d-last<1e-5)rest++;fastest=Math.max(fastest,(d-last)/.05);last=d;}
 assert.ok(Math.abs(w.at(w.period)-11.3)<1e-6);assert.ok(rest>20);assert.ok(fastest<entry.speed*1.25);
 for(const kind of['mouse','hedgehog','crab']){const scene=await pack('living59/'+kind+'.glb.gz');let mesh=null;scene.traverse(o=>{if(o.isMesh)mesh??=o;});assert.ok(mesh.geometry.index.count/3<7000);assert.equal(motionTexture(mesh.geometry).frames,12);assert.ok(mesh.material.map&&mesh.material.normalMap);}
});
