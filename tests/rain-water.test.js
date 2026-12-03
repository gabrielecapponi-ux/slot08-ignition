import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {RainWater,createRainExposure,MAX_WATER_CELLS,MAX_WATER_DEPTH_MM} from '../src/track/rain-water.js';
import {surfaceGrip} from '../src/track/conditions.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {RainWaterSurface}=await import('../src/render/rain-water-surface.js');

function ring({bank=0,hill=false,tunnel=false}={}){
 const length=40,radius=length/(2*Math.PI);
 const t={index:1,length,laneCount:4,width:.9,extraWidth:.2,weather:'rain',conditions:[],laneOffset:l=>(2*l-3)*.10};
 t.tunnelAt=s=>tunnel&&s>=8&&s<=12?{start:8,end:12}:null;
 t.sample=s=>{s=(s%length+length)%length;const a=s/radius;return {s,x:radius*Math.cos(a),y:radius*Math.sin(a),z:hill?.25+.20*Math.cos(a):0,tx:-Math.sin(a),ty:Math.cos(a),nx:-Math.cos(a),ny:-Math.sin(a),bank,grade:hill?-.20*Math.sin(a)/radius:0,tunnel:t.tunnelAt(s)};};
 t.pose=(s,l)=>{const p=t.sample(s),d=t.laneOffset(l);return {...p,x:p.x+p.nx*d*Math.cos(bank),y:p.y+p.ny*d*Math.cos(bank),z:p.z-d*Math.sin(bank)};};
 return t;
}
const total=a=>a.reduce((sum,value)=>sum+value,0);

test('rain volume runs downhill and into the low banked lane with bounded conserved water',()=>{
 for(const options of [{hill:true},{bank:.25}]){
  const t=ring(options),water=new RainWater(t,{cellLength:1});
  water.update(30,true);
  assert.ok(water.count<=MAX_WATER_CELLS);assert.ok(water.depthMM.every(v=>Number.isFinite(v)&&v>=0&&v<=MAX_WATER_DEPTH_MM));
  assert.ok(Math.abs(total(water.depthMM)-(water.rainAdded-water.drained))<1e-8);
  if(options.hill){assert.ok(water.depthAt(20,1)>water.depthAt(0,1)*2,'the basin retains runoff from the hill');}
  else assert.ok(water.depthAt(20,3)>water.depthAt(20,0)*3,'bank slopes toward the high-numbered lane');
  assert.ok(water.wetness.every(v=>v>=0&&v<=1));
 }
});

test('fixed runoff ticks are frame independent and pause does not change volume or buffers',()=>{
 let reference;
 for(const hz of [30,45,60,120]){
  const water=new RainWater(ring({hill:true,bank:.15}));
  for(let i=0;i<hz*12;i++)water.update(1/hz,true);
  const values=Array.from(water.depthMM),wet=Array.from(water.wetness);
  if(reference){assert.deepEqual(values,reference.values);assert.deepEqual(wet,reference.wet);}
  else reference={values,wet};
  const version=water.version;water.update(0,true);water.update(NaN,true);
  assert.deepEqual(Array.from(water.depthMM),values);assert.equal(water.version,version);
  const before=total(water.depthMM);water.update(20,false);assert.ok(total(water.depthMM)<before);
 }
});

test('tunnels and upper decks intercept rain, while both tunnel mouths remain rainy',()=>{
 const t=ring({tunnel:true}),water=new RainWater(t,{cellLength:.5});water.update(40,true);
 assert.equal(water.depthAt(10,0),0);assert.equal(water.wetnessAt(10,1),0);assert.equal(water.gripAt(10,1),1);
 for(const s of [7.9,12.1]){const p=t.pose(s,1);assert.equal(water.isExposed(s,p.x,p.y,p.z),true);}
 for(const s of [8.1,11.9]){const p=t.pose(s,1);assert.equal(water.isExposed(s,p.x,p.y,p.z),false);}
 const deck={...t,tunnelAt:()=>null,sample:s=>({s,x:(s%20)*.5,y:0,z:s<20?0:1,tx:1,ty:0,nx:0,ny:1,bank:0,grade:0})};
 const exposed=createRainExposure(deck);
 assert.equal(exposed(10,5,0,0),false);assert.equal(exposed(30,5,0,1),true);
 const inverted={...t,tunnelAt:()=>null,sample:s=>({...t.sample(s),tunnel:null,loopMetric:1})};
 assert.equal(createRainExposure(inverted)(0,0,0,0),false);
});

test('wet grip grows gradually, is capped, and existing named hazards still combine with it',()=>{
 const t=ring({bank:.25});t.rainWater=new RainWater(t);
 assert.equal(surfaceGrip(t,20,3),1);t.rainWater.update(3,true);const early=surfaceGrip(t,20,3);
 assert.ok(early<1&&early>.75);t.rainWater.update(90,true);const soaked=surfaceGrip(t,20,3);
 assert.ok(soaked<early&&soaked>=.68);
 t.conditions=[{type:'leaves',start:18,length:4,lane:3,grip:.79}];
 assert.ok(surfaceGrip(t,20,3)<soaked);assert.ok(surfaceGrip(t,20,0)>surfaceGrip(t,20,3));
 t.rainWater.reset();assert.equal(t.rainWater.meanWetness,0);assert.ok(t.rainWater.depthMM.every(v=>v===0));
});

test('all puddles use one prepared reflective mesh and reuse buffers throughout growth and reset',()=>{
 const t=ring({hill:true,tunnel:true});t.rainWater=new RainWater(t);const surface=new RainWaterSurface(t),mesh=surface.mesh;
 const geometry=mesh.geometry,depth=surface.depth,wetness=surface.wetness;
 assert.equal(mesh.isMesh,true);assert.ok(geometry.attributes.position.count<=MAX_WATER_CELLS*40);
 assert.ok(geometry.attributes.position.array.every(Number.isFinite));assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
 assert.equal(mesh.material.isMeshPhysicalMaterial,true);assert.equal(mesh.material.metalness,0);assert.equal(mesh.material.clearcoat,1);assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.forceSinglePass,true);
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};mesh.material.onBeforeCompile(shader);
 assert.ok(shader.vertexShader.includes('vWaterDepth=waterDepth'));assert.ok(shader.fragmentShader.includes('float pool='));assert.ok(shader.uniforms.surfaceClock);
 assert.equal(surface.update(),false);t.rainWater.update(30,true);assert.equal(surface.update(),true);
 assert.ok(surface.depth.array.some(v=>v>0));assert.equal(surface.mesh.geometry,geometry);assert.equal(surface.depth,depth);assert.equal(surface.wetness,wetness);
 assert.equal(surface.update(),false);t.rainWater.reset();surface.update();assert.ok(depth.array.every(v=>v===0));
 let disposed=0;geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);
 const scene=new THREE.Scene();scene.add(mesh);surface.destroy();assert.equal(disposed,2);assert.equal(scene.children.length,0);
});
