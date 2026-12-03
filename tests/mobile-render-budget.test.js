import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAPHICS_PROFILES,profileFor,QualityGovernor,renderSize,measureDisplayRate} from '../src/render/quality.js';
import {graphicsPreference} from '../src/ui/graphics.js';

test('release 42 adopts the requested maximum profile once, then preserves subsequent user choices',()=>{
 const data=new Map([['slot08-graphics','photo']]),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 assert.equal(graphicsPreference(storage),'ultra');assert.equal(data.get('slot08-graphics'),'ultra');
 data.set('slot08-graphics','performance');assert.equal(graphicsPreference(storage),'performance');
 assert.equal(graphicsPreference({getItem(){throw new Error('Storage disabled');}}),'ultra');
});

test('mobile preferences preserve their refresh targets and Ultra exposes a real bounded 4K buffer',()=>{
 for(const id of Object.keys(GRAPHICS_PROFILES)){
  const profile=profileFor(id,{mobile:true});
  assert.equal(profile.fps,GRAPHICS_PROFILES[id].fps,id);assert.equal(profile.adaptive,true,id);
  for(const [width,height] of [[390,844],[844,390],[430,932]]){
   const size=renderSize({width,height,dpr:3,mobile:true,profile:id});
   if(id==='ultra'){
    assert.equal(Math.max(size.width,size.height),3840);
    assert.ok(size.width*size.height<=8294400);
   }else{
    assert.ok(size.width*size.height<=1050000,id+' exceeds its conservative phone budget');
    assert.ok(size.ratio<=2,id+' exceeds its sampling budget');
   }
  }
 }
});

test('Ultra starts safely on mobile, can reach 4K, and backs off under sustained load on both platforms',()=>{
 const mobile=new QualityGovernor('ultra',{mobile:true});
 const initial=renderSize({width:390,height:844,mobile:true,profile:'ultra',scale:mobile.scale});
 assert.ok(initial.width*initial.height<1500000,'loading must not allocate a full 4K mobile buffer');
 mobile.setDisplayRate(120);
 for(let i=0;i<6000;i++)mobile.sample(1/120,2);
 assert.equal(mobile.scale,1,'headroom must allow full resolution');
 assert.equal(mobile.observedHz,120);
 for(let i=0;i<180;i++)mobile.sample(1/35,23);
 assert.ok(mobile.scale<1&&mobile.scale>=.28);
 const desktop=new QualityGovernor('ultra');
 for(let i=0;i<180;i++)desktop.sample(1/35,23);
 assert.ok(desktop.scale<1);assert.equal(desktop.profile.fps,120);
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
 assert.equal(await measured([1000/90]),90);
 assert.equal(await measured([1000/100]),100);
 assert.equal(await measured([1000/120]),120);
 assert.equal(await measured([8.2,8.4,8.3,16.7]),120);
 assert.equal(await measured([16.7,16.6,16.7,16.6,8.3,16.7]),60);
});

test('a known 120 Hz display does not disguise GPU misses as a lower refresh target',()=>{
 const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(120);q.scale=1;
 for(let i=0;i<360;i++)q.sample(1/60,2);
 assert.equal(q.observedHz,120);assert.ok(q.scale<.8);
 const size=renderSize({width:390,height:844,mobile:true,profile:'ultra',scale:0,maxSize:2048});
 assert.ok(size.height<=2048);assert.ok(size.height>500);
});
