import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {Profile} from '../src/game/profile.js';
import {AIDriver} from '../src/ai/driver.js';
const rows=[];
for(const course of ['playroom','garden','seaside','orbital','underwater','club0','club1','club2'])for(const control of ['assisted','precise']){
 const events=[],session=new RaceSession({seed:47,hazards:true,surfaceRandom:()=>.37,onEvent:event=>{if(event.type==='challenge')events.push(event.challenge);}}),profile=new Profile(null);
 session.weatherChoice='dry';session.assisted=control==='assisted';
 if(course.startsWith('club')){session.clubRound=Number(course.slice(4));session.reset('campaign');}
 else{session.playgroundId=course;session.reset('playground');}
 const driver=new AIDriver(session.track,.99,{reaction:.05,seed:47,tactical:true,racecraft:.65});session.start();
 let steps=0;while(session.status!=='finished'&&steps++<120*500){
  const input=control==='assisted'?{throttle:1,switchLane:false}:driver.input(session.player,1/120,session.cars);
  session.update(1/120,input);
 }
 assert.equal(session.status,'finished',course+'/'+control);assert.equal(session.player.laps,3);
 const reward=profile.complete(session);assert.equal(profile.complete(session),null);assert.ok(events.length<=1);
 rows.push({course,control,seconds:+session.elapsed.toFixed(3),rank:reward.rank,crashes:session.player.crashes,skills:{passes:session.skillRun.passes,drifts:session.skillRun.drifts,cleanLaps:session.skillRun.cleanLaps},challenge:reward.challenge,challengeBonus:reward.challengeBonus,completionEvents:events.length});
}
console.log(JSON.stringify({method:'16 full three-lap races, stock car, Club, dry, seed47, deterministic hazards, seven rivals, fixed120Hz. Assisted held throttle compared with a synthetic precise driver pace.99/reaction.05 using normal racecraft and switches. Fresh profile per run; no human playtest or FPS claim.',rows},null,2));
