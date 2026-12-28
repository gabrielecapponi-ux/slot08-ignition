import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
import {MEETINGS} from '../src/game/legacy-tour49.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {buildModularTrack}=await import('../src/render/modular-track.js');
const context={fillRect(){},fillText(){},createLinearGradient(){return {addColorStop(){}};}};
globalThis.document={createElement:()=>({getContext:()=>context})};
test('all campaign meshes are finite and split decks do not span the median',()=>{
 let dryFinish;
 const validFinish=m=>m.isMeshPhysicalMaterial&&['roughness','clearcoat','clearcoatRoughness','metalness'].every(key=>Number.isFinite(m[key])&&m[key]>=0&&m[key]<=1);
 for(const [id,m] of MEETINGS.entries()){
  const t=createTrack(m.level,{lanes:4,variant:id}),root=buildModularTrack(t);
  root.traverse(o=>{const p=o.geometry?.attributes.position;if(p)for(const v of p.array)assert.ok(Number.isFinite(v),'course '+id);});
  const decks=root.children.filter(o=>o.name==='Piano in carbonio');
  assert.equal(decks.length,t.fork?2:1);
  // Glossy dry carbon and a wetter rain film. Validate PBR ranges instead of locking
  // every circuit to the earlier glossy finish; rain must still polish it.
  assert.ok(decks.every(o=>validFinish(o.material)),'valid PBR finish on course '+id);
  if(id===0)dryFinish={roughness:decks[0].material.roughness,clearcoat:decks[0].material.clearcoat,clearcoatRoughness:decks[0].material.clearcoatRoughness};
  if(t.fork){assert.ok(root.getObjectByName('Barriera interna bivio'));const middle=(t.fork.start+t.fork.end)/2,[a,b]=decks.map(o=>o.geometry),row=a.userData.rows.reduce((x,y)=>Math.abs(y[0]-middle)<Math.abs(x[0]-middle)?y:x),twin=b.userData.rows.find(r=>r[0]===row[0]);assert.ok(Math.abs(row[0]-middle)<.3);const left=a.attributes.position,right=b.attributes.position;assert.ok(Math.hypot(left.getX(row[2])-right.getX(twin[1]),left.getZ(row[2])-right.getZ(twin[1]))>1.4);}
  const geometries=new Set(),materials=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});
 }
 const wetTrack=createTrack(MEETINGS[0].level,{lanes:4,variant:0});wetTrack.weather='rain';
 const wetRoot=buildModularTrack(wetTrack),wetDecks=wetRoot.children.filter(o=>o.name==='Piano in carbonio');
 assert.ok(wetDecks.length>0);
 assert.ok(wetDecks.every(o=>validFinish(o.material)&&o.material.roughness<dryFinish.roughness&&o.material.clearcoat>=dryFinish.clearcoat&&o.material.clearcoatRoughness<dryFinish.clearcoatRoughness),'rain polishes both the substrate and the already fully coated dry carbon');
 const geometries=new Set(),materials=new Set();wetRoot.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});
});
