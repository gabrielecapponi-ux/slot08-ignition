import {fullCar,phoneCar} from './helpers/fleet63.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {REAL,realLook,realPanoramaURL} from '../src/render/real-look55.js';
import {moodFor} from '../src/render/mood54.js';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {realScatter}=await import('../src/render/scatter55.js');
const {createLandscape}=await import('../src/track/landscape.js');

test('filmed worlds have their photographs, one natural light and neon only in the arcade',()=>{
 for(const theme of Object.keys(REAL)){
  for(const compact of [false,true])assert.ok(existsSync(new URL(realPanoramaURL(theme,{compact}).split('?')[0])),theme);
  for(let round=0;round<10;round++){const m=moodFor({theme,meeting:{world:0,round}}),own=realLook(theme).mood;assert.ok(m.id.startsWith(own.id+'-'));assert.equal(m.exposure,own.exposure);assert.equal(m.neon>0,theme==='arcade');assert.ok(m.env>0&&m.env<=own.env&&m.hemi<own.hemi,'the lamps carry the picture');assert.deepEqual(m,moodFor({theme,meeting:{world:0,round}}),'a restart never changes the light');}
  // 63: five hours of the same world, never the same light twice in a row.
  const hours=Array.from({length:10},(_,round)=>moodFor({theme,meeting:{world:0,round}}).name);assert.equal(new Set(hours).size,5);for(let i=1;i<10;i++)assert.notEqual(hours[i],hours[i-1]);
 }
 for(const file of ['asphalt','asphalt-normal','oak','oak-normal'])assert.ok(existsSync(new URL('../assets/real55/'+file+'.webp',import.meta.url)));
});
test('all eight worlds are filmed, each with its own light and ground',()=>{
 assert.deepEqual(Object.keys(REAL).sort(),['arcade','galleon','garden','orbital','paddock','playroom','seaside','underwater']);
 assert.equal(new Set(Object.values(REAL).map(w=>w.mood.id)).size,8);
 for(const [theme,w] of Object.entries(REAL)){assert.equal(w.glow,0,theme);assert.ok(w.horizon>.3&&w.horizon<.7,theme);assert.equal(w.floor.length,3);assert.ok(w.floorRoughness>0&&w.floorRoughness<=1);}
 for(const g of ['grass','sand','regolith','carpet','concrete'])for(const k of ['','-normal'])assert.ok(existsSync(new URL('../assets/real55/'+g+k+'.webp',import.meta.url)),g+k);
 assert.equal(realLook('unknown'),null);
});
test('every car carries its own shade, computer and phone, and downloads nothing beside its body',async()=>{
 for(let id=0;id<9;id++)for(const read of [fullCar,phoneCar]){const raw=await read(id),doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));assert.deepEqual(doc.images.map(i=>i.mimeType),['image/webp','image/webp'],'car '+id);assert.ok(doc.materials.find(m=>m.name==='MAT_lime_enamel').pbrMetallicRoughness.baseColorTexture);}
 assert.ok(!existsSync(new URL('../assets/cars63/wear',import.meta.url)));
});
test('roadside detail stays off the track and shrinks on phones',()=>{
 const track=createTrack(0,{playground:'garden',lanes:4});assert.equal(track.theme,'garden');
 const count=g=>g.children.reduce((n,m)=>n+m.count,0),full=realScatter(track),small=realScatter(track,{compact:true});
 assert.ok(count(full)>1000);assert.ok(count(small)<count(full)*.6);
 const field=createLandscape(track),m=new THREE.Matrix4(),edge=.49+(track.extraWidth??0);
 for(const mesh of full.children)for(let i=0;i<mesh.count;i+=37){mesh.getMatrixAt(i,m);assert.ok(field.distance(m.elements[12],m.elements[14])>edge,'nothing grows on the asphalt');}
});
test('lamp halos sit on the lamps, inside the height of the car',async()=>{
 globalThis.document??={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),fillRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 const {CarLights54}=await import('../src/render/night54.js'),lights=new CarLights54(new THREE.Scene()),car={id:'player',color:'#ffffff',state:'slotted',throttle:1,speed:1},model=new THREE.Object3D(),camera=new THREE.PerspectiveCamera(),m=new THREE.Matrix4();
 model.position.set(3,2,1);camera.position.set(0,3,1);lights.update({cars:[car],player:car},new Map([['player',model]]),camera,{head:1,neon:0},true);
 for(let i=0;i<4;i++){lights.flares.getMatrixAt(i,m);const y=m.elements[13]-2;assert.ok(y>.03&&y<.07,'halo '+y);}
 lights.beams.getMatrixAt(0,m);assert.ok(m.elements[13]-2<.02);
});
