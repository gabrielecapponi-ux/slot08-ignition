import {MEETINGS as ARCHIVE_MEETINGS} from '../src/game/legacy-tour49.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../src/track/catalog.js';
import { TECHNICAL_COURSE_IDS } from '../src/track/technical-courses.js';
import { MEETINGS,WORLDS,raceId } from '../src/game/tour.js';
import { campaignKit,campaignDriving } from '../src/game/campaign-development.js';
import { DIFFICULTIES } from '../src/game/setup.js';
import { RaceSession } from '../src/game/session.js';
import { Profile } from '../src/game/profile.js';
import { UPGRADE_PRICES } from '../src/game/workshop.js';

test('featured tracks at the same level keep independent records',()=>{
 const session=new RaceSession(),keys=new Set();session.weatherChoice='rain';
 for(const id of [26,41]){session.level=MEETINGS[id].level;session.mixCourse=id;session.reset('grandprix');keys.add(session.recordKey);}
 assert.equal(keys.size,2);
 session.mixCourse=-1;session.archiveMode=true;session.reset('grandprix');assert.ok(session.recordKey.includes(':free:'));
});

test('all authored technical courses close all four lanes with finite curvature and continuous heights',()=>{
 const signatures=new Set();
 for(const id of TECHNICAL_COURSE_IDS){
  const t=createTrack(ARCHIVE_MEETINGS[id].level,{variant:id,lanes:4});
  assert.ok(t.length>100&&t.length<280);assert.ok(t.tunnels.length>=2);
  for(const lane of t.lanes){
   const a=t.pose(0,lane),b=t.pose(t.length,lane);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-8);
   for(let s=0;s<t.length;s+=.07){const p=t.pose(s,lane),q=t.pose(s+.001,lane);
    assert.ok(Number.isFinite(p.x+p.y+p.z+p.metric+p.curvature));assert.ok(p.metric>.4);
    assert.ok(Math.abs(q.z-p.z)<.002,'no step in the running surface');
   }
  }
  for(const gate of t.switches){
   assert.ok(!t.tunnels.some(v=>gate.start<v.end&&gate.end>v.start));
   if(t.jump)assert.ok(gate.end<t.jump.start-3||gate.start>t.jump.start+4);
  }
  signatures.add(Array.from({length:30},(_,i)=>{const p=t.sample(i*t.length/30);return [p.x,p.y,p.z].map(v=>v.toFixed(2)).join(',')}).join(';'));
 }
 assert.equal(signatures.size,TECHNICAL_COURSE_IDS.length);
});

test('descending helices keep deck clearance over both revolutions and end with zero slope',()=>{
 for(const id of [31,36]){
  const t=createTrack(ARCHIVE_MEETINGS[id].level,{variant:id,lanes:4}),base=t.base,arc=base.spiral,turn=2*Math.PI*arc.radius,end=arc.start+arc.length;
  assert.ok(base.sample(arc.start).z-base.sample(end).z>=6);
  for(let s=arc.start;s+turn<=end;s+=.1)assert.ok(base.sample(s).z-base.sample(s+turn).z>1.8,'stacked roads need clearance');
  for(const s of [arc.start,end])assert.ok(Math.abs(base.sample(s+.01).z-base.sample(s-.01).z)<.00001);
 }
});

test('rival hardware and driving develop across worlds without copying player upgrades',()=>{
 let previous=null;
 for(let world=0;world<WORLDS.length;world++){
  const meeting=MEETINGS[raceId(world,3)],kit=campaignKit(meeting),driving=campaignDriving(meeting,DIFFICULTIES.club);
  if(previous){for(const k of Object.keys(kit))assert.ok(kit[k]>=previous.kit[k]);assert.ok(driving.pace>previous.driving.pace);assert.ok(driving.reaction<previous.driving.reaction);assert.ok(driving.errorRate<previous.driving.errorRate);}
  previous={kit,driving};
 }
 for(const difficulty of ['club','hyper']){
  const s=new RaceSession();s.clubRound=45;s.difficulty=difficulty;s.upgrades={};s.reset('campaign');
  const kits=s.cars.slice(1).map(c=>({...c.upgrades})),stats=s.cars.slice(1).map(c=>c.setup.motorForce);
  s.upgrades={motor:30,grip:30,brake:30,brush:30,gearing:30,diffuser:30};s.reset('campaign');
  assert.deepEqual(s.cars.slice(1).map(c=>c.upgrades),kits);assert.deepEqual(s.cars.slice(1).map(c=>c.setup.motorForce),stats);
  for(const kit of kits)for(const level of Object.values(kit))assert.ok(level>=0&&level<=30);
 }
});

test('the story, captains included, funds a developed car even from third place, and last place never removes credits',()=>{
 const s=new RaceSession(),story=place=>{
  const p=new Profile(null);
  for(let world=0;world<WORLDS.length;world++)for(let round=0;round<10;round++){
   s.clubRound=raceId(world,round);s.reset('campaign');s.status='finished';s.player.finishedAt=10;s.player.crashes=0;
   if(round<9)s.cars.slice(1,place).forEach(c=>c.finishedAt=9);
   const reward=p.complete(s);if(round===9)assert.ok(reward.arcade.bossWon);
  }
  return p;
 },p=story(1),third=story(3);
 const developed=[20,18,16,10,12,10].reduce((sum,level)=>sum+UPGRADE_PRICES.slice(0,level).reduce((a,b)=>a+b,0),0);
 assert.ok(p.data.credits>=developed,'rising opponents must have an attainable upgrade budget');
 assert.ok(third.data.credits>=developed,'third place: '+third.data.credits+' of '+developed);
 s.reset('race');s.status='finished';s.player.finishedAt=15;s.player.crashes=3;s.cars.slice(1).forEach(c=>c.finishedAt=10);
 assert.ok(p.complete(s).credits>=0);
});
