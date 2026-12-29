import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAPHICS_PROFILES,profileFor,QualityGovernor,renderSize,outputSize,measureDisplayRate} from '../src/render/quality.js';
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
  assert.equal(profile.fps,id==='ultra'?60:GRAPHICS_PROFILES[id].fps,id);assert.equal(profile.adaptive,true,id);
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

test('Ultra starts safely on mobile, fills the glass of the phone, and backs off under sustained load on both platforms',()=>{
 const mobile=new QualityGovernor('ultra',{mobile:true});
 const initial=renderSize({width:390,height:844,mobile:true,profile:'ultra',scale:mobile.scale});
 assert.ok(initial.width*initial.height<1500000,'loading must not allocate a full 4K mobile buffer');
 mobile.setDisplayRate(120);
 for(let i=0;i<6000;i++)mobile.sample(1/120,2);
 assert.equal(mobile.scale,.58,'headroom must allow the best resolution the glass can show');
 const best=renderSize({width:852,height:393,dpr:3,mobile:true,profile:'ultra',scale:mobile.scale});assert.ok(best.width>=852*3*.85,'nearly every pixel of an iPhone 14 Pro');
 assert.equal(mobile.observedHz,120);
 for(let i=0;i<180;i++)mobile.sample(1/35,23);
 assert.ok(mobile.scale<.58&&mobile.scale>=.28);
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

test('a phone spends headroom on definition and never settles under 50 fps',()=>{
 // A 120 Hz screen presenting 60 steady frames keeps its full 4K scene.
 const steady=new QualityGovernor('ultra',{mobile:true});steady.setDisplayRate(120);steady.scale=1;
 for(let i=0;i<600;i++)steady.sample(1/60,2);assert.equal(steady.scale,1);assert.equal(steady.observedHz,120);
 // A modelled GPU: time grows with the scene's pixels plus a fixed share.
 for(const [full,fixed] of [[24,3],[45,4],[80,5]]){
  const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(60);const tail=[];
  for(let t=0;t<60;){const ms=Math.max(1000/60,full*q.scale**2+fixed);q.sample(ms/1000,3);t+=ms/1000;if(t>20)tail.push(ms);}
  const slow=tail.filter(ms=>ms>20).length/tail.length;assert.ok(slow<.13,full+' ms: '+slow);assert.ok(1000/(tail.reduce((a,b)=>a+b)/tail.length)>54);
 }
 // When the smallest scene still misses, the output itself comes down.
 const weak=new QualityGovernor('ultra',{mobile:true});weak.setDisplayRate(60);for(let i=0;i<300;i++)weak.sample(1/30,4);
 assert.equal(weak.relief,2);assert.ok(Math.abs(weak.scale-.28)<1e-9);
 const size=renderSize({width:390,height:844,mobile:true,profile:'ultra',scale:0,maxSize:2048});
 assert.ok(size.height<=2048);assert.ok(size.height>500);
});
// 63: a 4K picture on a 2556 x 1179 screen is thrown away by the screen itself.
test('the phone picture leaves with every pixel of its glass and only a struggling phone steps down',()=>{
 for(const [width,height] of [[390,844],[844,390],[430,932]]){
  const long=r=>{const s=outputSize({width,height,dpr:3,relief:r});return Math.max(s.width,s.height);};
  assert.equal(long(0),Math.max(width,height)*3);assert.ok(Math.abs(long(1)-Math.max(width,height)*2.4)<=1);assert.ok(Math.abs(long(2)-1680)<=1);
  assert.ok(outputSize({width,height,dpr:3}).width*outputSize({width,height,dpr:3}).height<=8294400);
 }
 assert.ok(outputSize({width:844,height:390,maxSize:2048}).width<=2048);
});
test('phone samples keep small scenes smooth and a 4K scene inside memory',async()=>{
 const {register}=await import('node:module');register('../scripts/three-test-loader.mjs',import.meta.url);const {phoneSamples56}=await import('../src/render/lens55.js');
 assert.equal(phoneSamples56(1536*709),4);assert.equal(phoneSamples56(2918*1348),2);assert.equal(phoneSamples56(3840*1774),0);
 for(const p of [1e6,2.6e6,4e6,5e6,8.3e6]){const n=phoneSamples56(p);assert.ok(p*(8+n*12+4)<200e6,p+' '+n);}
 const cpu=new QualityGovernor('ultra',{mobile:true});cpu.setDisplayRate(60);cpu.scale=.76;for(let i=0;i<400;i++)cpu.sample(1/40,20);assert.ok(cpu.scale>=.44,'a busy processor keeps its definition');
});
test('the 4K picture returns after a slow spell and backs off when it cannot hold',()=>{
 const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(60);const run=(fps,seconds,ms=6)=>{for(let i=0;i<fps*seconds;i++)q.sample(1/fps,ms);};
 run(35,20);assert.equal(q.relief,2);run(60,20);assert.equal(q.relief,0,'4K is back');
 const again=new QualityGovernor('ultra',{mobile:true});again.setDisplayRate(60);let changes=0,last=0;
 for(let i=0;i<60*120;i++){const slow=again.relief===0;again.sample(slow?1/35:1/60,6);if(again.relief!==last){changes++;last=again.relief;}}
 assert.ok(changes<16,'no endless switching: '+changes);
});
