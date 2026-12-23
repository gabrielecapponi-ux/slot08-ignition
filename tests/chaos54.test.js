import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {Chaos54,CHAOS,CHAOS_EVENTS} from '../src/game/chaos54.js';
import {moodFor,MOODS} from '../src/render/mood54.js';
const race=(seed=5,extra={})=>{const events=[],s=new RaceSession({seed,hazards:true,surfaceRandom:()=>.9,onEvent:e=>events.push(e)});s.clubRound=extra.round??0;s.configure({difficulty:extra.difficulty??'club'});s.reset('campaign');events.length=0;s.status='running';return {s,events};};
const drive=(s,seconds,pedal=.7)=>{for(let i=0;i<seconds*60&&s.status==='running';i++)s.update(1/60,{throttle:pedal});};
test('the same race tells the same surprises; without hazards nothing happens',()=>{
 const log=seed=>{const {s,events}=race(seed);drive(s,45);return events.filter(e=>e.type==='chaos').map(e=>e.kind+e.phase).join();};
 const a=log(5);assert.equal(a,log(5));assert.ok(a.length>0);
 const calm=new RaceSession({hazards:false});calm.reset('campaign');assert.equal(calm.chaos.enabled,false);calm.status='running';drive(calm,30);assert.equal(calm.chaos.serial,0);
});
test('falling blocks always leave one lane free and hit whoever ignores them',()=>{
 for(let seed=1;seed<12;seed++){
  const {s}=race(seed);drive(s,4);const c=s.chaos;c.time=s.elapsed;if(!c.begin('blocchi',s.cars,s.player))continue;
  const {free,from}=c.active;c.start(c.active,s.cars);assert.ok(c.blocks.length>0);
  const p=s.track.sample(from+.95),lane=s.track.laneOffset(free);
  for(const b of c.blocks){const q=s.track.sample(from+Math.round(((b.x-s.track.sample(from).x)*p.tx+(b.y-s.track.sample(from).y)*p.ty)/.95)*.95);const off=(b.x-q.x)*q.nx+(b.y-q.y)*q.ny;assert.ok(Math.abs(off-lane)>b.size+.03,`seed ${seed}`);}
 }
 const {s,events}=race(3);drive(s,3);const car=s.cars[1],c=s.chaos;c.time=s.elapsed;car.speed=4;
 c.blocks=[{x:car.pose.x+car.pose.tx*.15,y:car.pose.y+car.pose.ty*.15,z:car.pose.z+.14,floor:car.pose.z+.14,vx:0,vy:0,vz:0,size:.08,spin:0,turn:0,until:99}];
 c.moveBlocks(1/60,[car],s.physics);assert.equal(car.state,'derailed');assert.ok(events.some(e=>e.type==='chaos-hit'));
});
test('the giant marble only catches cars that slow down, and a shield saves them',()=>{
 const {s}=race(3);drive(s,3);const c=s.chaos,me=s.player;c.time=s.elapsed;c.random=()=>.5;
 const ball=()=>({distance:me.distance-.4,speed:4,until:99,roll:0,pose:s.track.sample(me.distance)});
 me.speed=5;c.ball=ball();c.moveBall(1/60,[me],me,s.physics);assert.equal(me.state,'slotted');
 me.speed=1;me.shield=5;c.ball=ball();c.moveBall(1/60,[me],me,s.physics);assert.equal(me.state,'slotted');assert.equal(me.shield,0);
 me.rejoinUntil=0;c.ball=ball();c.moveBall(1/60,[me],me,s.physics);assert.equal(me.state,'derailed');
});
test('surge, blackout and oil end by themselves and leave no trace on the car',()=>{
 for(const kind of ['scossa','blackout','olio']){
  const {s}=race(7);drive(s,5);const c=s.chaos;c.time=s.elapsed;c.nextAt=1e9;if(!c.begin(kind,s.cars,s.player))continue;
  drive(s,CHAOS.blackout+4);assert.equal(c.active,null,kind);assert.ok(c.dark<.01);assert.ok(!(s.player.surge>0));assert.ok(CHAOS_EVENTS[kind].advice);
 }
});
test('each event keeps its own hour of the day',()=>{
 const seen=new Set();for(let round=0;round<10;round++){const m=moodFor({meeting:{round}});assert.ok(MOODS[m.id]);seen.add(m.id);}assert.equal(seen.size,6);for(let world=0;world<8;world++)assert.notEqual(moodFor({meeting:{world,round:1}}).id,moodFor({meeting:{world,round:2}}).id);assert.equal(moodFor({meeting:{round:0}}).id,'notte');
});
