import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';
import {createTrack} from '../src/track/catalog.js';
import {RaceSession} from '../src/game/session.js';
import {Profile} from '../src/game/profile.js';

test('eight side events keep four usable lanes, closed finite paths and gates clear of their stunts and portals',()=>{
 const lengths=new Set();
 for(const spec of PLAYGROUNDS){
  const track=createTrack(0,{playground:spec.id,lanes:4});lengths.add(track.length.toFixed(2));
  assert.equal(track.theme,spec.id);assert.equal(track.playground,spec);assert.equal(track.laneCount,4);assert.ok(track.switches.length>0);
  for(let i=0;i<1000;i++)for(const lane of track.lanes){const p=track.pose(track.length*i/1000,lane);for(const field of ['x','y','z','bank','grade','curvature'])assert.ok(Number.isFinite(p[field]),spec.id+': '+field);}
  const a=track.sample(0),b=track.sample(track.length-.001);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.02);
  for(const gate of track.switches)assert.ok(!track.tunnels.some(t=>gate.start<t.end+.35&&gate.end>t.start-.35));
  if(track.jump)assert.ok(track.switches.every(g=>g.end<track.jump.start-3||g.start>track.jump.start+track.jump.length+3));
 }
 assert.equal(lengths.size,8);
});

test('world selection survives garage-style resets, creates an eight-car grid and isolates records',()=>{
 const s=new RaceSession(),keys=new Set();s.level=14;s.playgroundId='missing';s.reset('playground');assert.equal(s.level,0);assert.equal(s.playgroundId,'playroom');assert.equal(s.track.playground.id,'playroom');
 for(const spec of PLAYGROUNDS){s.playgroundId=spec.id;s.reset('playground');assert.equal(s.cars.length,8);assert.equal(s.track.theme,spec.id);s.configure({upgrades:{motor:3},appearance:{paint:'#ff3c09'}});assert.equal(s.track.theme,spec.id);keys.add(s.recordKey);}
 assert.equal(keys.size,8);s.reset('grandprix');assert.equal(s.track.career.id,0);assert.equal(s.track.playground.id,'playroom');assert.ok(!keys.has(s.recordKey),'a career course has its own record namespace');s.archiveMode=true;s.reset('grandprix');assert.equal(s.track.playground,undefined);
});

test('finished world rewards include bounded skill credit once and preserve campaign progression',()=>{
 const s=new RaceSession(),p=new Profile(null);s.reset('playground');s.status='finished';s.player.finishedAt=45;s.player.laps=3;
 s.skillRun.points=1200;s.skillRun.cleanLaps=3;const before={unlocked:p.data.unlocked,results:[...p.data.results],medals:[...p.data.medals]};
 const reward=p.complete(s);assert.ok(reward);assert.equal(reward.skillBonus,60);assert.equal(reward.skills.points,1200);
 const credits=p.data.credits;assert.equal(p.complete(s),null);assert.equal(p.data.credits,credits);
 assert.deepEqual(p.data.results,before.results);assert.deepEqual(p.data.medals,before.medals);assert.equal(p.data.unlocked,before.unlocked);
});
