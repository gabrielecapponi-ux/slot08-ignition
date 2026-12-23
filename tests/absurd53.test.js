import test from 'node:test';
import assert from 'node:assert/strict';
import {ABSURD,absurdSpec} from '../src/track/absurd53.js';
import {PLAYGROUNDS,playgroundSpec} from '../src/track/playgrounds.js';
import {CAREER_COURSES} from '../src/track/career50.js';
import {createTrack} from '../src/track/catalog.js';
import {stuntRange,cameraStunt} from '../src/track/stunt-zones53.js';
import {RaceSession} from '../src/game/session.js';
import {isChallengeKey} from '../src/game/race-challenge.js';

const tracks=ABSURD.map(spec=>[spec,createTrack(0,{playground:spec.id,lanes:4})]);

test('the absurd collection covers all eight worlds without touching career or world IDs',()=>{
 assert.equal(ABSURD.length,8);assert.equal(new Set(ABSURD.map(s=>s.theme)).size,8);assert.equal(new Set(ABSURD.map(s=>s.id)).size,8);
 assert.equal(PLAYGROUNDS.length,8);assert.equal(CAREER_COURSES.length,80);
 for(const spec of ABSURD){assert.ok(!PLAYGROUNDS.includes(spec));assert.equal(playgroundSpec(spec.id),spec);assert.ok(isChallengeKey('p:'+spec.id));}
 assert.equal(absurdSpec('playroom'),null);
});

test('every stunt fits on its own straight and stays clear of crossovers, pits and merges',()=>{
 for(const [spec,track] of tracks){
  const zones=track.base.stunts53;assert.ok(zones.length>0||spec.helix,spec.name);
  let last=0;
  for(const zone of zones){
   const [a,b]=stuntRange(zone);assert.ok(a>=last,spec.name+' overlaps '+zone.kind);last=b;
   for(let s=a;s<=b;s+=.2)assert.ok(Math.abs(track.base.sample(s).curvature)<1e-6,`${spec.name}: ${zone.kind} in a corner at ${s}`);
   for(const gate of track.switches)assert.ok(gate.end<a||gate.start>b,spec.name+' crossover inside '+zone.kind);
   const r=track.routes49,p=track.pitLane;
   if(r)assert.ok(r.end<=a||r.start>=b,spec.name+' merge inside '+zone.kind);
   if(p)assert.ok(p.exit<a||p.entry>b,spec.name+' pit lane inside '+zone.kind);
  }
 }
});

test('the road is continuous, closes on itself and never runs through another deck',()=>{
 for(const [spec,track] of tracks){
  const n=Math.ceil(track.length/.05);let before=track.pose(0,0);
  for(let i=1;i<=n;i++){const p=track.pose(i/n*track.length,0);if(!p.airGap&&!before.airGap&&!(track.jump&&Math.abs(p.s-track.jump.start-track.jump.length)<.1))assert.ok(Math.hypot(p.x-before.x,p.y-before.y,p.z-before.z)<.14,spec.name+' breaks at '+p.s);before=p;}
  const road=Array.from({length:Math.ceil(track.length/.25)},(_,i)=>track.sample(i*.25));
  for(let i=0;i<road.length;i++)for(let j=i+8;j<road.length&&road.length-j+i>=8;j++){
   const p=road[i],q=road[j];if(Math.abs(p.z-q.z)>.5||Math.hypot(p.x-q.x,p.y-q.y)>1.15)continue;
   assert.ok(track.base.stunts53.some(z=>z.kind==='loop'&&p.s>=z.start-1&&q.s<=z.end+1),`${spec.name}: decks touch at ${p.s} and ${q.s}`);
  }
 }
});

test('gravity alone never throws a parked car out of a banked corner',()=>{
 for(const [spec,track] of tracks){
  const session=new RaceSession();session.playgroundId=spec.id;session.weatherChoice='dry';session.reset('playground');
  for(let s=0;s<track.length;s+=.4)for(const lane of [0,3]){
   const car=session.player;Object.assign(car,{state:'slotted',distance:s,lane,speed:0,throttle:0,instability:0,driftAngle:0,airborne:null,change:null});car.pose=track.pose(s,lane);
   for(let i=0;i<4;i++)session.physics.step(car,0,1/120);
   assert.ok(car.gripRatio<1,`${spec.name}: lane ${lane} slides at rest near ${s}`);
  }
 }
});

test('after a short jump every difficulty can restart from rest and clear the gap',()=>{
 for(const [spec,track] of tracks)if(track.jump)for(const difficulty of ['rookie','club','pro','hyper']){
  const session=new RaceSession({seed:3});session.difficulty=difficulty;session.playgroundId=spec.id;session.weatherChoice='dry';session.reset('playground');
  const car=session.player,jump=track.jump;car.distance=jump.start-(jump.runUp??jump.approach+2.5);car.speed=0;car.pose=session.track.pose(car.distance,car.lane);
  let event=null;for(let i=0;i<2400&&event!=='landing'&&event!=='derail';i++)event=session.physics.step(car,1,1/120);
  assert.equal(event,'landing',spec.name+' '+difficulty);
 }
});

test('the camera follows the nearest loop or roll and ignores humps and jumps',()=>{
 for(const [,track] of tracks)for(const zone of track.base.stunts53){
  const middle=zone.start+(zone.end!=null?(zone.end-zone.start)/2:0),seen=cameraStunt(track,middle);
  if(zone.kind==='loop'||zone.kind==='roll')assert.equal(seen,zone);else assert.notEqual(seen,zone);
 }
});
