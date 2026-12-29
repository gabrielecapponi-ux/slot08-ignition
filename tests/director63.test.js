import test from 'node:test';
import assert from 'node:assert/strict';
import {race63,grid63,mean} from './helpers/race63.js';
import {DIRECTOR63,cruise63} from '../src/game/director63.js';
import {Profile} from '../src/game/profile.js';

// One race of six different worlds, no boss: the field the player meets most.
const RACES=[1,14,23,44,57,74];
test('three different drivers all get a contested race, and the better one still ends higher',()=>{
 const run=(kind,director=true)=>RACES.map(id=>race63(id,{kind,seed:2,director}));
 const slow=run('principiante'),fair=run('medio'),quick=run('bravo'),alone=run('principiante',false);
 for(const row of [slow,fair,quick,alone])assert.ok(row.every(r=>r.finished));
 const away=row=>mean(row.map(r=>Math.abs(r.gap))),place=row=>mean(row.map(r=>r.rank));
 assert.ok(away(slow)<away(alone)*.6,`beginner: ${away(slow).toFixed(1)} s from the front, ${away(alone).toFixed(1)} s without the director`);
 assert.ok(away(fair)<9&&away(quick)<6,`${away(fair).toFixed(1)} / ${away(quick).toFixed(1)}`);
 assert.ok(place(quick)<place(slow),`skill pays: ${place(quick).toFixed(1)} against ${place(slow).toFixed(1)}`);
 assert.ok(place(slow)<6.5&&place(fair)<5.5);
});
test('the director writes driving choices only, gently, and lets the last stretch go',()=>{
 const before=grid63(24,{director:false}),after=grid63(24);after.start();
 const machine=g=>g.cars.map(c=>JSON.stringify([c.setup,c.maxGrip,c.distance,c.lane,c.speed]));
 assert.deepEqual(machine(after),machine(before),'same cars on the same grid');
 const fresh=machine(after).map(s=>JSON.parse(s).slice(0,2));let last=null,free=null;
 const r=race63(24,{each(g){
  const d=g.director63,now=d.rivals.map(v=>v.pace),progress=(g.player.distance-d.from)/d.total;
  if(last)now.forEach((v,i)=>assert.ok(Math.abs(v-last[i])<=DIRECTOR63.slew*DIRECTOR63.every+1e-9,`step ${v-last[i]}`));
  last=now;const [low,high]=DIRECTOR63.pace.club;assert.ok(now.every(v=>v>=low-1e-9&&v<=high+1e-9));
  if(progress>DIRECTOR63.free+.01){free??=now;assert.deepEqual(now,free,'no steering at the end');}
 }});
 assert.ok(free,'the last stretch was reached');
 assert.deepEqual(r.g.cars.map(c=>JSON.parse(JSON.stringify([c.setup,c.maxGrip]))),fresh,'nobody was given grip or power');
 const goals=r.g.director63.rivals.map(v=>v.goal);assert.deepEqual([...goals].sort((a,b)=>b-a),goals);
 assert.equal(new Set(r.g.director63.rivals.map(v=>v.role)).size,4,'one to chase, one alongside, others who press');
});
test('same seed and same hands give the same race to the last thousandth',()=>{
 const line=()=>{const r=race63(24,{seed:4});return r.g.cars.map(c=>[c.name,c.laps,c.distance.toFixed(6),c.crashes,c.finishedAt]);};
 assert.deepEqual(line(),line());
});
test('difficulties stay in order for the same person',()=>{
 const P=DIRECTOR63.pace,S=DIRECTOR63.shift;
 for(const [a,b] of [['rookie','club'],['club','pro'],['pro','hyper']])assert.ok(P[a][0]<P[b][0]&&P[a][1]<P[b][1]&&S[a]<S[b]);
 assert.ok(cruise63(1)===1&&cruise63(.6)<.9&&cruise63(.1)>=.79);
 const place=difficulty=>mean([12,23,57].flatMap(id=>[1,2].map(seed=>race63(id,{difficulty,seed}).rank)));
 const easy=place('rookie'),hard=place('hyper');assert.ok(easy+1<hard,`rookie ${easy} hyper ${hard}`);
});
test('better parts move the goals of the rivals back, never past a couple of places',()=>{
 const none=grid63(24,{upgrades:{}}),full=grid63(24,{upgrades:Object.fromEntries(['motor','grip','brake','brush','gearing','diffuser'].map(k=>[k,15]))});
 for(const g of [none,full])g.start();
 const gain=none.director63.shift-full.director63.shift;assert.ok(gain>.6&&gain<8,`${gain.toFixed(2)} s at the flag`);
});
test('a dull race is woken up, a tight one is left alone, and a warning always comes first',()=>{
 const g=grid63(12);g.start();while(g.status==='countdown')g.update(1/60,{throttle:0});
 const c=g.chaos;c.nextAt=1e9;c.quiet63=0;c.mood63=null;for(let i=0;i<30;i++)c.update(1/60,20+i/60,g.cars,g.player,g.physics,true);assert.equal(c.active,null);
 c.mood63='piatta';for(let i=0;i<120&&!c.active;i++)c.update(1/60,21+i/60,g.cars,g.player,g.physics,true);
 assert.ok(c.active,'something happens');assert.equal(c.active.started&&c.active.warning>0&&c.active.at>c.time,false);
 for(const seed of [1,2])for(const [id,kind] of [[23,'medio'],[57,'principiante']]){
  const r=race63(id,{seed,kind}),t=r.g.track,route=t.routes49,open=new Map();
  for(const e of r.events){
   if(e.type==='chaos'&&e.phase==='warning')open.set(e.kind,e.at);
   if(e.type==='chaos'&&e.phase==='start'){assert.ok(open.has(e.kind),'announced');if(e.kind!=='olio')assert.ok(e.at-open.get(e.kind)>=.75,`${e.kind} ${e.at-open.get(e.kind)}`);}
  }
  for(const wall of r.g.smash.walls)assert.ok(!(route&&wall.s>route.start-2.5&&wall.s<(route.tail63??route.end)+1.5),'no wall where there is only one slot');
 }
});
test('helping a driver in trouble never means dropping blocks on him',()=>{
 const g=grid63(23);g.start();while(g.status==='countdown')g.update(1/60,{throttle:0});
 const c=g.chaos;c.time=20;c.mood63='aiuto';assert.equal(c.begin('blocchi',g.cars,g.player),false,'the leader is not away: nothing falls');
 g.cars[3].distance+=12;let from=null;for(let i=0;i<40&&from===null;i++)if(c.begin('blocchi',g.cars,g.player))from=c.active.from;
 if(from!==null)assert.ok(((from-g.player.distance)%g.track.length+g.track.length)%g.track.length>12);
});
test('without a career race the director stays out of the way',()=>{
 const g=grid63(1);g.reset('race');assert.equal(g.director63.enabled,false);g.reset('time');assert.equal(g.director63.enabled,false);assert.equal(g.rivalNote63,null);
 assert.equal(new Profile(null).data.director63,undefined);
});
