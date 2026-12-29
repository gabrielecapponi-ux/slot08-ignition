import test from 'node:test';
import assert from 'node:assert/strict';
import {QualityGovernor} from '../src/render/quality.js';

test('mobile car detail recovers promptly with sustained measured headroom at 60 and 120Hz',()=>{
 for(const hz of [60,120]){
  const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(hz);assert.equal(q.scale,.4);
  for(let i=0;i<hz*8;i++)q.sample(1/hz,1);
  // 63: .58 of 4K is nine tenths of the glass of an iPhone; above it only heat grows.
  const top=q.profile.topScale;assert.ok(q.scale>=top*.88,'initial low resolution should not persist through a quarter of a short race');
  for(let i=0;i<hz*5;i++)q.sample(1/hz,1);
  assert.equal(q.scale,top);
  for(let i=0;i<80;i++)q.sample(1/30,15);
  assert.ok(q.scale<top*.8,'repeated missed frames must still lower GPU load');
 }
});

test('CPU pressure and missed GPU presentation prevent the faster resolution ramp',()=>{
 const cpu=new QualityGovernor('ultra',{mobile:true}),gpu=new QualityGovernor('ultra',{mobile:true});cpu.setDisplayRate(60);gpu.setDisplayRate(60);
 for(let i=0;i<720;i++){cpu.sample(1/60,12);gpu.sample(1/30,1);}
 assert.ok(cpu.scale<=.4);assert.ok(gpu.scale<=.4);
});
