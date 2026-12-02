import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAPHICS_PROFILES,profileFor,QualityGovernor,renderSize,measureDisplayRate} from '../src/render/quality.js';

test('every saved graphics preference stays adaptive at 60 fps within phone fill-rate limits',()=>{
 for(const id of Object.keys(GRAPHICS_PROFILES)){
  const profile=profileFor(id,{mobile:true});
  assert.equal(profile.fps,60,id);assert.equal(profile.adaptive,true,id);
  for(const [width,height] of [[390,844],[844,390],[430,932]]){
   const size=renderSize({width,height,dpr:3,mobile:true,profile:id});
   assert.ok(size.width*size.height<=1050000,id+' exceeds phone fill rate');
   assert.ok(size.ratio<=2,id+' exceeds phone sampling budget');
  }
 }
});

test('a legacy Ultra preference can reduce phone resolution under sustained load while desktop remains 4K',()=>{
 const mobile=new QualityGovernor('ultra',{mobile:true});
 for(let i=0;i<180;i++)mobile.sample(1/35,23);
 assert.ok(mobile.scale<1&&mobile.scale>=.55);
 const desktop=new QualityGovernor('ultra');
 for(let i=0;i<180;i++)desktop.sample(1/35,23);
 assert.equal(desktop.scale,1);assert.equal(desktop.profile.fps,120);
 assert.deepEqual(renderSize({width:1920,height:1080,profile:'ultra'}),{width:3840,height:2160,ratio:2});
});

test('a calibrated 30 Hz browser keeps sharp output while a 60 Hz device still responds to GPU misses',()=>{
 const capped=new QualityGovernor('photo',{mobile:true});capped.setDisplayRate(30);
 for(let i=0;i<600;i++)capped.sample(1/30,3);
 assert.equal(capped.scale,1);assert.equal(capped.observedHz,30);
 capped.setProfile('ultra');assert.equal(capped.observedHz,30);
 const saturated=new QualityGovernor('photo',{mobile:true});saturated.setDisplayRate(60);
 for(let i=0;i<180;i++)saturated.sample(1/30,3);
 assert.ok(saturated.scale<1,'GPU presentation misses must still reduce fill rate even with low CPU cost');
 for(let i=0;i<90;i++)capped.sample(1/15,30);
 assert.ok(capped.scale<1,'a calibrated 30 Hz device must still respond to overload below its display cadence');
});

test('display calibration accepts steady browser caps without mistaking isolated missed frames for a cap',async()=>{
 const measured=intervals=>{let i=0,time=0;return measureDisplayRate(callback=>{time+=intervals[i++%intervals.length];callback(time);});};
 assert.equal(await measured([1000/30]),30);
 assert.equal(await measured([1000/60]),60);
 assert.equal(await measured([1000/60,1000/30,1000/60]),60);
});
