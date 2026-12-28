import test from 'node:test';import assert from 'node:assert/strict';
import {SkillTrial52,sanitizeTrials52} from '../src/game/trials52.js';
import {Profile} from '../src/game/profile.js';
const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
function reaction(delay){const r=new SkillTrial52('reaction',{random:()=>0});r.start();r.tick(r.goAt+delay);r.press();return r;}
function brake(hz){const r=new SkillTrial52('braking');r.start();r.press();for(let i=0;i<Math.round(2.3*hz);i++)r.tick(1/hz);r.release();for(let i=0;i<4*hz;i++)r.tick(1/hz);return r;}
function switches(misses=0){let seed=17;const r=new SkillTrial52('switches',{random:()=>((seed=seed*16807%2147483647)/2147483647)});r.start();for(const g of r.gates){const desired=r.passed<misses?1-g.lane:g.lane;if(r.lane!==desired)r.press();r.tick(g.time-r.time+.002);}return r;}
test('reaction requires a visible green, detects false starts and assigns measured tiers',()=>{
 const early=new SkillTrial52('reaction',{random:()=>0});early.start();early.tick(2.7);early.press();assert.equal(early.result.medal,0);assert.match(early.result.message,/Falsa/);
 for(const [delay,medal]of [[.18,3],[.29,2],[.44,1],[.65,0]]){const r=reaction(delay);assert.equal(r.result.medal,medal);assert.ok(Math.abs(r.result.value-delay*1000)<.01);r.press();r.tick(30);assert.equal(r.result.medal,medal);}
 const timeout=new SkillTrial52('reaction');timeout.start();timeout.tick(10);assert.equal(timeout.result.medal,0);
});
test('braking has an actual stop distance, reproducible at 30/60/120Hz; early and late release fail',()=>{
 const runs=[30,60,120].map(brake);for(const r of runs){assert.equal(r.result.medal,3);assert.ok(r.result.value<.02);assert.equal(r.speed,0);}assert.ok(Math.abs(runs[0].x-runs[2].x)<.001);
 for(const t of [.5,4]){const r=new SkillTrial52('braking');r.start();r.press();r.tick(t);r.release();r.tick(10);assert.equal(r.result.medal,0);}
});
test('switches score the physical gate crossing, escalate rhythm and stop at three actual hits',()=>{
 for(const [misses,medal]of [[0,3],[1,2],[2,1],[3,0]]){const r=switches(misses);assert.equal(r.result.medal,medal);assert.equal(r.hits,misses);if(misses<3)assert.equal(r.passed,12);assert.ok(r.gates[11].time-r.gates[10].time<r.gates[1].time-r.gates[0].time);}
});
test('interruption never awards a medal or leaves an accelerator held',()=>{
 for(const id of ['reaction','braking','switches']){const r=new SkillTrial52(id);r.start();r.tick(.4);if(id==='braking')r.press();r.interrupt();assert.equal(r.result.medal,0);assert.equal(r.held,false);r.tick(20);assert.equal(r.time,.4);}
});
test('medals pay once, grant real garage ownership to all cars, survive reload and preserve career51',()=>{
 const store=memory(),p=new Profile(store);p.data.credits=700;p.data.results[0]=3;p.data.upgrades.motor=10;p.save();
 const bronze=reaction(.4),first=p.claimTrial52(bronze);assert.equal(first.credits,60);assert.equal(p.data.credits,760);assert.equal(p.owns('wheels',3),true);assert.equal(p.claimTrial52(bronze).credits,0);assert.equal(p.claimTrial52(reaction(.38)).credits,0);
 const gold=p.claimTrial52(reaction(.18));assert.equal(gold.credits,190);assert.equal(p.claimTrial52(reaction(.3)).credits,0);assert.equal(p.data.credits,950);
 const q=new Profile(store);assert.equal(q.beginFreshStart51(),false);assert.equal(q.data.results[0],3);assert.equal(q.data.upgrades.motor,10);assert.equal(q.owns('wheels',3),true);assert.equal(q.equip('wheels',3),true);assert.equal(q.data.credits,950);
 q.data.results.fill(3);assert.equal(q.selectCar(4),true);assert.equal(q.owns('wheels',3),true);assert.equal(q.equip('wheels',3),true);assert.equal(q.data.credits,950);assert.equal(q.data.upgrades.motor,10,'the team shares its parts');
 for(const r of [brake(120),switches()])assert.equal(q.claimTrial52(r).credits,250);assert.equal(q.owns('tyres',3),true);assert.equal(q.owns('wing',3),true);assert.equal(q.data.credits,1450);
 assert.equal(q.claimTrial52({status:'finished',result:{id:'reaction',medal:3,value:1}}),null);
});
test('failed award save is atomic and retryable; malformed stored claims cannot create NaN credits',()=>{
 const store=memory(),p=new Profile(store),r=reaction(.18);store.setItem=()=>{throw Error('quota')};assert.deepEqual(p.claimTrial52(r),{failed:true});assert.equal(p.data.credits,0);assert.equal(p.owns('wheels',3),false);store.setItem=()=>{};assert.equal(p.claimTrial52(r).credits,250);assert.equal(p.data.credits,250);
 assert.deepEqual(sanitizeTrials52({reaction:{medal:NaN,best:1},braking:{medal:3,best:-1},switches:{medal:2,best:1},other:{medal:3,best:1}}),{switches:{medal:2,best:1}});
});
test('real UI release accounts for acceleration until the input timestamp, between animation frames',async()=>{
 const {SkillGames52}=await import('../src/ui/trials52.js');
 const original=globalThis.performance;let now=2332;
 try{
  globalThis.performance={now:()=>now};
  const r=new SkillTrial52('braking');r.start();r.press();r.tick(2.3);
  const owner=Object.assign(Object.create(SkillGames52.prototype),{run:r,last:2300,completed(){}});
  owner.release();assert.equal(r.held,false);assert.ok(Math.abs(r.time-2.332)<1e-8);
  now=2333;owner.advance();r.tick(3);assert.equal(r.result.medal,2);assert.ok(r.result.value>.30&&r.result.value<.35,'the actual later lift must not incorrectly earn gold');
 }finally{globalThis.performance=original;}
});
