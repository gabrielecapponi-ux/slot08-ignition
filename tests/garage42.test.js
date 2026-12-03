import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {Workshop}=await import('../src/ui/workshop.js');
const {benchView}=await import('../src/render/part-bench.js');
const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop40/parts.glb.gz',import.meta.url))));kit.useWorkshopParts();
const hash=canvas=>createHash('sha256').update(canvas.pixels).digest('hex');
function canvas(dataset={}){
 const canvas={width:256,height:192,dataset,pixels:null};
 const context={clearRect(){canvas.pixels=null;},createImageData:()=>({width:canvas.width,height:canvas.height,data:new Uint8ClampedArray(canvas.width*canvas.height*4)}),putImageData(image){canvas.pixels=image.data;},drawImage(source){canvas.pixels=source.pixels.slice();}};
 canvas.getContext=()=>context;return canvas;
}
function environment(list,automatic){
 let created=0;
 globalThis.document={createElement(type){assert.equal(type,'canvas');created++;return canvas();},getElementById(id){return id==='upgrades'?{querySelectorAll:()=>list}:{querySelector:()=>automatic};}};
 const workshop={renderer:{kit},department:'mechanics',thumbCache:new Map()};
 return {workshop,created:()=>created,draw(car){Workshop.prototype.paintThumbnails.call(workshop,car);}};
}
const car={chassis:0,appearance:{},upgrades:{motor:0,grip:0,brake:0,brush:0,gearing:0,diffuser:0}};

test('garage thumbnails rasterize the actual installed/preview level and reuse cached pixels',()=>{
 const list=['motor','grip','brake','brush','gearing','diffuser'].map(key=>canvas({hardware:key,level:'0'})),env=environment(list);
 try{
  env.draw(car);assert.equal(env.created(),6);
  for(const image of list){assert.equal(image.dataset.rendered,'true');assert.ok(image.pixels.some((v,i)=>i%4===3&&v>0));}
  const initial=hash(list[0]);env.draw(car);assert.equal(env.created(),6);
  list[0].dataset.level='1';env.draw(car);assert.equal(env.created(),7);assert.notEqual(hash(list[0]),initial);
  list[0].dataset.level='30';env.draw(car);assert.equal(env.created(),8);const top=hash(list[0]);assert.notEqual(top,initial);
  list[0].dataset.level='0';env.draw(car);assert.equal(env.created(),8);assert.equal(hash(list[0]),initial);
 }finally{delete globalThis.document;}
});

test('automatic thumbnail shows upgrade-derived geometry, never the explicit part currently fitted',()=>{
 const image=canvas(),env=environment([],image);env.workshop.department='hood';
 try{
  const configuration={...car,appearance:{hood:8},upgrades:{...car.upgrades,motor:30}};env.draw(configuration);
  const actualAuto=canvas(),manual=canvas();
  benchView(actualAuto,{kit},{...configuration,appearance:{hood:0}},'hood');benchView(manual,{kit},configuration,'hood');
  assert.equal(hash(image),hash(actualAuto));assert.notEqual(hash(image),hash(manual));
 }finally{delete globalThis.document;}
});

test('thumbnail cache remains bounded through all31 levels and never disposes shared geometry',()=>{
 const image=canvas({hardware:'motor',level:'0'}),env=environment([image]);let disposed=0;
 kit.items.get('MECH_motor_0').traverse(node=>{if(node.isMesh)node.geometry.addEventListener('dispose',()=>disposed++);});
 try{
  for(let level=0;level<=30;level++){image.dataset.level=String(level);env.draw(car);assert.ok(env.workshop.thumbCache.size<=24);}
  assert.equal(disposed,0);assert.equal(env.workshop.thumbCache.size,24);
  const cacheBytes=[...env.workshop.thumbCache.values()].reduce((sum,tile)=>sum+tile.pixels.byteLength,0);assert.equal(cacheBytes,24*256*192*4);
 }finally{delete globalThis.document;}
});
