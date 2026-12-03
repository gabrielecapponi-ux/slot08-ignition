import test from 'node:test';
import assert from 'node:assert/strict';
import {renderSize,QualityGovernor,mobileRaceContext} from '../src/render/quality.js';
import {FixedLoop} from '../src/core/loop.js';
import {racePose,angleMix} from '../src/render/race-pose.js';

test('4K is an actual bounded drawing buffer and adaptive mobile respects pixel budgets',()=>{
 assert.deepEqual(renderSize({width:1920,height:1080,profile:'ultra'}),{width:3840,height:2160,ratio:2});
 const native=renderSize({width:1920,height:1080,dpr:2,profile:'auto'});
 assert.deepEqual(native,{width:3840,height:2160,ratio:2});
 const portrait=renderSize({width:390,height:844,profile:'ultra',maxSize:4096});assert.equal(portrait.height,3840);assert.ok(portrait.width*portrait.height<=8294400);
 for(const w of [320,390,844,1920,3840])for(const h of [390,844,1080,2160]){const q=renderSize({width:w,height:h,dpr:3,mobile:true});assert.ok(q.width*q.height<=3200000);assert.ok(Math.max(q.width,q.height)<=8192);}
 const gpu=renderSize({width:1920,height:1080,profile:'ultra',maxSize:2048});assert.equal(gpu.width,2048);
});
test('adaptive quality detects 60 Hz pacing without endlessly degrading and responds to load',()=>{
 const q=new QualityGovernor();for(let i=0;i<720;i++)q.sample(1/60,2);assert.equal(q.scale,1);assert.equal(q.observedHz,60);
 for(let i=0;i<360;i++)q.sample(1/120,2);assert.equal(q.observedHz,120);
 for(let i=0;i<500;i++)q.sample(1/35,25);assert.ok(q.scale<1&&q.scale>=.55);
 const desk=new QualityGovernor('ultra');for(let i=0;i<360;i++)desk.sample(.010,4);assert.equal(desk.observedHz,100);
 const u=new QualityGovernor('ultra');for(let i=0;i<400;i++)u.sample(1/25,30);assert.ok(u.scale<1&&u.scale>=.4);
});
test('render rate scheduling does not change fixed 120 Hz simulation speed',()=>{
 globalThis.requestAnimationFrame=()=>1;
 for(const screen of [60,100,120,144])for(const render of [60,120]){
  let ticks=0,frames=0;const l=new FixedLoop(()=>ticks++,()=>frames++);l.setRenderRate(render);
  for(let i=0;i<=screen*3;i++)l.frame(i*1000/screen);
  assert.ok(Math.abs(ticks-360)<=1);assert.ok(Math.abs(frames-(Math.min(screen,render)*3+1))<=2,`${screen}/${render}: ${frames}`);
 }
 delete globalThis.requestAnimationFrame;
});
test('render interpolation removes angular wrap jumps and snaps respawns',()=>{
 assert.ok(Math.abs(angleMix(Math.PI-.01,-Math.PI+.01,.5)-Math.PI)<1e-8);
 const car={state:'slotted',previousState:'slotted',driftAngle:0,previousDrift:0,previousPose:{x:0,y:0,z:0,angle:Math.PI-.01,bank:.1,pitch:0},pose:{x:.1,y:0,z:.1,angle:-Math.PI+.01,bank:.2,pitch:.1}};
 const p=racePose(car,.5);assert.ok(Math.abs(p.x-.05)<1e-8);assert.equal(p.z,.05);assert.ok(Math.abs(p.bank-.15)<1e-8);
 car.previousState='derailed';assert.equal(racePose(car,.1).x,.1);
});

test('adaptive mobile quality recovers from sustained half-second frames and ignores one background gap',()=>{
 const q=new QualityGovernor('race60');
 q.sample(9,1);
 assert.equal(q.scale,1);
 q.sample(1/60,2);
 q.sample(.75,600);
 assert.equal(q.scale,1);
 for(let i=0;i<8;i++)q.sample(.7,620);
 assert.equal(q.scale,.55);
});

test('mobile auto mode keeps native and privacy-masked WebGL, and releases a software context',()=>{
 const make=(driver,visible=true)=>{
  const gl={released:false,getExtension(name){
   if(name==='WEBGL_lose_context')return {loseContext:()=>{gl.released=true;}};
   return visible?{UNMASKED_RENDERER_WEBGL:1}:null;
  },getParameter(){return driver;}};
  return {gl,getContext(kind,options){assert.equal(kind,'webgl2');assert.equal(options.failIfMajorPerformanceCaveat,true);return gl;}};
 };
 for(const name of ['Adreno (TM) 740','Apple GPU','Mali-G78']){
  const canvas=make(name);assert.equal(mobileRaceContext(canvas),canvas.gl);
 }
 const masked=make('',false);assert.equal(mobileRaceContext(masked),masked.gl);
 const software=make('ANGLE (Google, Vulkan 1.3.0 SwiftShader Device)');
 assert.equal(mobileRaceContext(software),null);assert.ok(software.gl.released);
 assert.equal(mobileRaceContext({getContext:()=>null}),null);
});
