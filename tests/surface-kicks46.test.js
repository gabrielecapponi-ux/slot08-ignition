import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {SurfaceKicks,kickedSurface}=await import('../src/render/surface-kicks.js');
const fixture=()=>({track:{length:20,theme:'garden',weather:'dry',conditions:[{type:'leaves',start:2,length:2,lane:1}]},car:{id:'p',state:'slotted',lane:1,distance:2.1,speed:3,pose:{x:1,y:0,z:.2,angle:0,tx:1,ty:0,nx:0,ny:1,bank:.2,grade:.1}}});

test('debris requires actual lane/material contact and a coherent outdoor setting',()=>{
 const {track,car}=fixture();assert.equal(kickedSurface(track,car),track.conditions[0]);
 car.lane=0;assert.equal(kickedSurface(track,car),null);car.change={to:1};assert.equal(kickedSurface(track,car),track.conditions[0]);car.change=null;car.lane=1;
 for(const theme of ['playroom','underwater','orbital','seaside']){track.theme=theme;assert.equal(kickedSurface(track,car),null);}
 track.theme='alpine';track.conditions[0].type='ice';assert.equal(kickedSurface(track,car),null);
 track.weather='snow';assert.ok(kickedSurface(track,car));car.pose.tunnel=true;assert.equal(kickedSurface(track,car),null);car.pose.tunnel=false;
 car.pose.loopMetric=2;assert.equal(kickedSurface(track,car),null);car.pose.loopMetric=0;car.state='derailed';assert.equal(kickedSurface(track,car),null);
});

test('one entry makes one short burst; pause, motion preference and reset cannot replay old debris',()=>{
 const {track,car}=fixture(),scene=new THREE.Scene(),fx=new SurfaceKicks(scene);
 let disposed=0;for(const resource of [fx.mesh,fx.mesh.geometry,fx.mesh.material])resource.addEventListener('dispose',()=>disposed++);
 try{
  assert.ok(fx.mesh.instanceColor);assert.equal(fx.mesh.material.transparent,false);
  fx.update([car],1/60,track);assert.equal(fx.cursor,6);assert.ok(fx.mesh.visible);
  for(let n=0;n<20;n++)fx.update([car],1/60,track);assert.equal(fx.cursor,6);
  const matrix=Array.from(fx.mesh.instanceMatrix.array),life=fx.pool[0].life;
  fx.update([car],0,track);assert.equal(fx.pool[0].life,life);assert.deepEqual(Array.from(fx.mesh.instanceMatrix.array),matrix);
  fx.update([car],1/60,track,true);assert.equal(fx.mesh.visible,false);assert.equal(fx.cursor,0);
  fx.update([car],1/60,track);assert.equal(fx.cursor,0,'do not replay a deposit already crossed with reduced motion');
  car.distance=6;fx.update([car],1/60,track);car.distance=22.1;fx.update([car],1/60,track);assert.equal(fx.cursor,6);
  fx.reset();assert.equal(fx.cursor,0);assert.equal(fx.last.size,0);assert.ok(fx.pool.every(p=>!p.life));
 }finally{fx.destroy();}
 assert.equal(scene.children.length,0);assert.equal(disposed,3,'release the instance buffers, geometry and material');
});

test('bounded fragments use analytic flight at 30/60/120 Hz and end at their banked launch plane',()=>{
 const positions=[];
 for(const hz of [30,60,120]){
  const {track,car}=fixture(),fx=new SurfaceKicks(new THREE.Scene());fx.burst(car,track.conditions[0],true);
  for(let n=0;n<hz*.1;n++)fx.update([],1/hz,track);
  const matrix=new THREE.Matrix4();fx.mesh.getMatrixAt(0,matrix);positions.push(matrix.elements.slice(12,15));
  for(let n=0;n<hz;n++){
   fx.update([],1/hz,track);
   for(let i=0;i<6;i++)if(fx.pool[i].life){
    const p=fx.pool[i];fx.mesh.getMatrixAt(i,matrix);
    const floor=p.y+p.slopeX*(matrix.elements[12]-p.x)+p.slopeZ*(matrix.elements[14]-p.z);
    assert.ok(matrix.elements[13]>=floor-1e-6,'fragment centre stays above its local banked road');
   }
  }
  assert.ok(fx.pool.every(p=>!p.life));assert.equal(fx.mesh.visible,false);
  for(let n=0;n<40;n++)fx.burst(car,track.conditions[0],true);
  fx.update([],1/60,track);assert.equal(fx.pool.length,72);assert.equal(fx.mesh.count,72);assert.ok(fx.mesh.instanceMatrix.array.every(Number.isFinite));fx.destroy();
 }
 for(const p of positions)for(let k=0;k<3;k++)assert.ok(Math.abs(p[k]-positions[0][k])<1e-6);
});
