import test from 'node:test';
import assert from 'node:assert/strict';
import {PreparationProgress} from '../src/ui/loading-session.js';
import {FixedLoop} from '../src/core/loop.js';

test('preparation reaches 100 only after every real stage, never from time or duplicate reports',()=>{
 const progress=new PreparationProgress();
 progress.update({stage:'assets',loaded:2,total:4});assert.equal(progress.percent,15);
 progress.update({stage:'assets',loaded:1,total:4});assert.equal(progress.percent,15);
 progress.update({stage:'assets',loaded:4,total:4});
 for(const stage of ['lighting','track','grid','shaders'])progress.update({stage,loaded:1,total:1});
 assert.equal(progress.percent,95);
 progress.update({stage:'ready',loaded:0,total:1});assert.equal(progress.percent,95);
 progress.update({stage:'ready',loaded:1,total:1});assert.equal(progress.percent,100);
});

test('a loader started inside a frame stops the RAF chain and resuming cannot replay loading time',()=>{
 const callbacks=new Map();let sequence=0,updates=0;
 globalThis.requestAnimationFrame=fn=>{callbacks.set(++sequence,fn);return sequence;};
 globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
 let shouldLoad=true;
 const loop=new FixedLoop(()=>updates++,()=>{if(shouldLoad){shouldLoad=false;loop.stop();}});
 const tick=now=>{const [id,callback]=callbacks.entries().next().value;callbacks.delete(id);callback(now);};
 loop.start();tick(0);assert.equal(callbacks.size,0);assert.equal(loop.running,false);
 loop.start();loop.start();assert.equal(callbacks.size,1);
 tick(15_000);assert.equal(updates,0);assert.equal(callbacks.size,1);
 tick(15_017);assert.equal(updates,2);loop.stop();assert.equal(callbacks.size,0);
 delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;
});
