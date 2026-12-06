import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLDS,COURSE_GATE,STAR_GATE,raceId,openWorld,worldProgress,nextCampaignRace} from '../src/game/tour.js';
import {Profile} from '../src/game/profile.js';
import {RaceSession} from '../src/game/session.js';

test('six distinct qualified courses and eighteen stars are independent gates in every world',()=>{
 assert.equal(COURSE_GATE,6);assert.equal(STAR_GATE,18);
 for(let world=0;world<WORLDS.length-1;world++){
  const results=Array(100).fill(0);
  for(let prior=0;prior<world;prior++)for(let i=0;i<6;i++)results[raceId(prior,i)]=3;
  for(let i=0;i<5;i++)results[raceId(world,i)]=3;
  for(let i=5;i<10;i++)results[raceId(world,i)]=1;
  assert.equal(worldProgress(results,world).stars,20);
  assert.equal(openWorld(results),world,'five qualified courses cannot promote even with twenty stars');
  for(let i=0;i<10;i++)results[raceId(world,i)]=i<6?2:0;
  assert.equal(worldProgress(results,world).completed,6);
  assert.equal(openWorld(results),world,'six basic podiums do not satisfy the eighteen-star score');
  for(let i=0;i<6;i++)results[raceId(world,i)]=3;
  assert.equal(openWorld(results),world+1);
 }
});

test('repeating a victory pays a race reward but cannot farm course counts or promotion stars',()=>{
 const profile=new Profile(null),session=new RaceSession();
 for(let i=0;i<8;i++){
  session.clubRound=0;session.reset('campaign');session.status='finished';session.player.finishedAt=20;session.player.crashes=0;
  assert.equal(profile.complete(session).stars,3);assert.equal(profile.complete(session),null);
 }
 assert.deepEqual(worldProgress(profile.data.results,0),{stars:3,completed:1,eligible:false,missingStars:15,missingCourses:5});
 assert.equal(openWorld(profile.data.results),0);
});

test('continuation traverses all ten events in their stable order and applies the licence at the boundary',()=>{
 const results=Array(100).fill(0);
 for(let world=0;world<WORLDS.length;world++)for(let round=0;round<10;round++){
  const id=raceId(world,round);results[id]=2;
  assert.equal(nextCampaignRace(id,results),round<9?raceId(world,round+1):world<WORLDS.length-1?raceId(world+1,0):null);
 }
 results.fill(0);results[raceId(0,9)]=2;
 assert.equal(nextCampaignRace(raceId(0,9),results),raceId(0,0),'legacy holes send the player to a missing course');
});

test('licence migration preserves earned cars, money, parts and stars without grandfathering the old short route',()=>{
 const results=Array(100).fill(0);results[0]=results[1]=results[2]=3;
 let saved=JSON.stringify({season:14,results,credits:3210,car:1,upgrades:{motor:9,brake:7},appearance:{paint:'#ee4422'},owned:['wing:3'],vehicles:{1:{upgrades:{motor:9,brake:7},owned:['wing:3']}}});
 const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value;}};
 const profile=new Profile(storage);
 assert.equal(openWorld(profile.data.results),0);assert.equal(profile.data.car,1);assert.equal(profile.canDrive(1),true);
 assert.equal(profile.data.credits,3210);assert.equal(profile.data.upgrades.motor,9);assert.equal(profile.data.upgrades.brake,7);
 assert.deepEqual(profile.data.owned,['wing:3']);assert.deepEqual(profile.data.results,results);
 assert.equal(JSON.parse(saved).progressionRevision,46);
 const reload=new Profile(storage);assert.equal(reload.licenceMigrated,undefined);assert.equal(reload.data.car,1);
 const fresh=new Profile(null);fresh.data.results=results;fresh.save();
 const current=new Profile({getItem:()=>JSON.stringify(fresh.data)});
 assert.equal(current.canDrive(1),false,'a new revision46 account cannot obtain an old-rule unlock on reload');
});
