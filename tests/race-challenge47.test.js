import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceChallenge,raceChallengeSpec,sanitizeChallengeClaims,CHALLENGE_REWARD} from '../src/game/race-challenge.js';
import {SkillRun} from '../src/game/skill-run.js';
import {RaceSession} from '../src/game/session.js';
import {Profile} from '../src/game/profile.js';
import {RACE} from '../src/core/config.js';
const player=()=>({id:'player',state:'slotted',distance:0,speed:2.6,laps:0,crashes:0,contactUntil:0,finishedAt:null,skid:0,instability:0,pose:{section:2,s:0,curvature:.2}});

test('one stable objective belongs to each circuit, with no reroll across retry, weather, hardware or mode',()=>{
 for(let variant=0;variant<100;variant++){
  const track={variant,index:0},a=raceChallengeSpec(track,'campaign'),b=raceChallengeSpec({...track,weather:'snow',theme:'alpine'},'grandprix');
  assert.deepEqual(a,b);assert.equal(a.key,'c:'+variant);assert.equal(a.reward,40);
 }
 assert.equal(raceChallengeSpec({index:0,variant:-1},'race').kind,'lap');
 assert.equal(raceChallengeSpec({index:0,playground:{id:'playroom'}},'playground').kind,'lap');
 assert.notEqual(raceChallengeSpec({index:0},'masone').key,raceChallengeSpec({index:0},'riviera').key);
 for(const mode of ['time','elimination','local2','local3'])assert.equal(raceChallengeSpec({index:0},mode),null);
 const s=new RaceSession();const key=s.challenge.key;s.reset();s.configure({difficulty:'rookie',assisted:true,upgrades:{motor:30},appearance:{hood:10}});assert.equal(s.challenge.key,key);
});

test('the objective uses validated drift recoveries and produces the same result at 30/60/120Hz',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  const p=player(),track={length:100,index:2},skill=new SkillRun(track),challenge=new RaceChallenge(track);let elapsed=3;
  const tick=(seconds,skid,active=true)=>{
   for(let n=0;n<Math.round(seconds*hz);n++){
    if(active){elapsed+=1/hz;p.distance+=p.speed/hz;}p.skid=skid;
    skill.update(1/hz,{player:p,cars:[p],elapsed,active});challenge.update(skill,active);
   }
  };
  skill.update(1/hz,{player:p,cars:[p],elapsed});
  tick(.6,.3);assert.equal(challenge.progress,0,'unrecovered slide is not a goal');
  tick(2,.3,false);assert.equal(challenge.progress,0);tick(.4,.04);assert.equal(challenge.progress,1);
  tick(.6,.3);tick(.4,.04);assert.equal(challenge.progress,1,'same corner cannot be farmed');
  p.pose.section=3;tick(.6,.3);tick(.4,.04);assert.equal(challenge.complete,true);
  assert.equal(challenge.finish(p).credits,0,'completion alone cannot pay before the finish');
  p.laps=3;p.finishedAt=elapsed;
  const before=JSON.stringify(p),result=challenge.finish(p);assert.equal(JSON.stringify(p),before);assert.equal(result.credits,CHALLENGE_REWARD);
  assert.equal(challenge.finish(p),result);results.push(result);
 }
 assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
});

test('aborted, qualifying, disabled and incomplete races never claim the reward',()=>{
 const challenge=new RaceChallenge({index:0});challenge.update({enabled:true,cleanLaps:1});
 for(const p of [{laps:3,finishedAt:null},{laps:2,finishedAt:20},{laps:3,finishedAt:NaN}])assert.equal(challenge.finish(p).credits,0);
 const profile=new Profile(null),s=new RaceSession();
 s.challenge.update({enabled:true,cleanLaps:1});s.player.laps=3;s.player.finishedAt=20;s.status='paused';assert.equal(profile.complete(s),null);assert.equal(profile.hasChallenge(s.challenge.key),false);
 s.status='finished';s.phase='qualifying';assert.equal(profile.complete(s).challengeBonus,0);assert.equal(profile.hasChallenge(s.challenge.key),false);
 for(const mode of ['time','local2','local3','elimination']){
  s.reset(mode);s.status='finished';s.player.laps=3;s.player.finishedAt=20;s.challenge.update({enabled:true,cleanLaps:10});
  const result=profile.complete(s);assert.equal(result?.challengeBonus??0,0);
 }
 s.beginTutorial();assert.equal(s.challenge.enabled,false);
});

test('a first conquest pays once, persists, and cannot be farmed through replay or a changed mode',()=>{
 let raw;const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
 const profile=new Profile(storage),s=new RaceSession();
 const finish=()=>{s.status='finished';s.player.laps=3;s.player.finishedAt=20;s.challenge.update({enabled:true,cleanLaps:1});return profile.complete(s);};
 const first=finish();assert.equal(first.challengeBonus,40);assert.equal(first.challenge.claimed,true);assert.equal(first.challenge.credits,40);
 assert.equal(profile.complete(s),null);assert.equal(new Profile(storage).hasChallenge(s.challenge.key),true);
 s.reset();const replay=finish();assert.equal(replay.challengeBonus,0);assert.equal(replay.challenge.complete,true);assert.equal(replay.challenge.claimed,true);
 s.reset('grandprix');const sameGeometry=finish();assert.equal(sameGeometry.challengeBonus,0);
 s.clubRound=0;s.reset('campaign');assert.equal(finish().challengeBonus,0,'the same career geometry cannot pay again in campaign');s.clubRound=3;s.reset('campaign');const different=finish();assert.equal(different.challengeBonus,40);assert.notEqual(s.challenge.key,first.challenge.key);
 const reloaded=new Profile(storage);assert.equal(reloaded.data.credits,profile.data.credits);assert.equal(Object.keys(reloaded.data.challengeClaims).length,2);
});

test('old saves keep licences and purchases; claim storage accepts only registered current and archived circuit keys',()=>{
 const raw={progressionRevision:46,season:14,credits:1234,results:Array(100).fill(2),car:0,upgrades:{motor:8},owned:['hood:4'],challengeClaims:{'f:0':true,'c:99':true,'p:garden':true,'s:masone':true,'c:100':true,'f:20':true,'c:0':'yes','unbounded-random-id':true}};
 const profile=new Profile({getItem:()=>JSON.stringify(raw)});
 assert.equal(profile.data.credits,1234);assert.equal(profile.data.upgrades.motor,8);assert.deepEqual(profile.data.owned,['hood:4']);assert.deepEqual(profile.data.results,raw.results);assert.equal(profile.data.progressionRevision,46);
 assert.equal(Object.keys(profile.data.challengeClaims).length,4);assert.equal(profile.hasChallenge('c:100'),false);
 delete raw.challengeClaims;assert.deepEqual(new Profile({getItem:()=>JSON.stringify(raw)}).data.challengeClaims,{});
 assert.deepEqual(sanitizeChallengeClaims(null),{});
});

test('session observes the final clean lap before finish and resets goal progress at the next grid',()=>{
 const events=[],s=new RaceSession({onEvent:event=>events.push(event)});s.status='running';s.hazards=false;
 const p=s.player;p.laps=2;p.distance=3*s.track.length+RACE.startDistance-.001;p.speed=1;p.pose=s.track.pose(p.distance,p.lane);
 s.skillRun.lastTime=0;s.skillRun.lastDistance=p.distance;s.skillRun.lastLap=2;s.skillRun.lastState='slotted';
 s.update(1/120,{throttle:0});assert.equal(s.status,'finished');assert.equal(s.skillRun.cleanLaps,1);assert.equal(s.challenge.complete,true);
 assert.equal(events.filter(e=>e.type==='challenge').length,1);const snapshot=events.find(e=>e.type==='challenge').challenge;assert.equal(snapshot.progress,1);
 s.update(1,{throttle:0});s.status='paused';s.update(1,{throttle:0});assert.equal(events.filter(e=>e.type==='challenge').length,1);
 const key=s.challenge.key;s.reset();assert.equal(events.filter(e=>e.type==='challenge').length,1);assert.equal(snapshot.complete,true,'event owns its snapshot');assert.equal(s.challenge.key,key);assert.equal(s.challenge.progress,0);
 s.reset('grandprix');s.beginQualifying();s.skillRun.cleanLaps=2;s.challenge.update(s.skillRun,s.phase==='race');assert.equal(s.challenge.progress,0);
 s.status='qualified';s.grid=s.cars.map((c,i)=>({id:c.id,position:i+1}));s.startGrid();assert.equal(s.phase,'race');assert.equal(s.challenge.progress,0);
});
