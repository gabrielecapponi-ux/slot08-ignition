import test from 'node:test';
import assert from 'node:assert/strict';
import {SkillRun,SKILL_RULES} from '../src/game/skill-run.js';
const makeCar=(id,distance=0)=>({id,name:id,state:'slotted',distance,speed:2.6,laps:0,crashes:0,contactUntil:0,finishedAt:null,skid:0,instability:0,pose:{section:2,s:0,curvature:.2}});
function harness(hz=120){
 const player=makeCar('player'),rival=makeCar('rival',1),events=[];
 const skill=new SkillRun({length:100},{onEvent:event=>events.push(event)});let elapsed=3;
 const tick=(seconds,{skid=player.skid,instability=player.instability,active=true,cars=[player]}={})=>{
  const steps=Math.round(seconds*hz),dt=1/hz;player.skid=skid;player.instability=instability;
  for(let n=0;n<steps;n++){
   if(active){elapsed+=dt;for(const car of cars)if(car.state==='slotted')car.distance+=car.speed*dt;}
   skill.update(dt,{player,cars,elapsed,active});
  }
 };
 skill.update(1/hz,{player,cars:[player,rival],elapsed});
 return {skill,player,rival,events,tick,get elapsed(){return elapsed;}};
}

test('a moving rival must be passed and cleared without contact; repassing it cannot farm points',()=>{
 const h=harness();h.player.speed=3;h.rival.speed=2;
 h.tick(2.2,{cars:[h.player,h.rival]});assert.equal(h.skill.passes,1);assert.equal(h.events[0].kind,'pass');
 const before=h.skill.points;
 // A rival teleport/recovery cannot arm a second award; this opponent stays used.
 h.rival.distance=h.player.distance+1;h.tick(2.2,{cars:[h.player,h.rival]});assert.equal(h.skill.points,before);
 const other=harness();other.rival.state='derailed';other.tick(3,{cars:[other.player,other.rival]});assert.equal(other.skill.passes,0);
 const hit=harness();hit.player.speed=3;hit.rival.speed=2;hit.tick(1.7,{cars:[hit.player,hit.rival]});
 hit.player.contactUntil=hit.elapsed+.3;hit.tick(.8,{cars:[hit.player,hit.rival]});assert.equal(hit.skill.passes,0);
});

test('controlled slides score only after recovery, once per corner, at most three times per lap',()=>{
 const h=harness();h.tick(.6,{skid:.30});assert.equal(h.skill.drifts,0);
 h.tick(.4,{skid:.04});assert.equal(h.skill.drifts,1);
 h.tick(.6,{skid:.30});h.tick(.4,{skid:.04});assert.equal(h.skill.drifts,1,'wiggling in the same corner gives no new score');
 for(const section of [3,4,5]){h.player.pose.section=section;h.tick(.6,{skid:.30});h.tick(.4,{skid:.04});}
 assert.equal(h.skill.drifts,3);
 const bad=harness();bad.tick(.6,{skid:.35});bad.player.state='derailed';bad.player.crashes=1;bad.tick(.4);bad.player.state='slotted';bad.tick(.4,{skid:0});assert.equal(bad.skill.drifts,0);
 const stopped=harness();stopped.player.speed=0;stopped.tick(2,{skid:.5});stopped.tick(.4,{skid:0});assert.equal(stopped.skill.drifts,0);
});

test('race time, pause, clean laps, chain expiry and the final capped payment have explicit boundaries',()=>{
 const h=harness();h.tick(.6,{skid:.3});h.tick(.4,{skid:.04});
 const points=h.skill.points;h.tick(5,{active:false});assert.equal(h.skill.points,points);assert.equal(h.skill.chain,1);
 h.tick(SKILL_RULES.chainSeconds+.1,{skid:0});assert.equal(h.skill.chain,0);
 h.player.laps=1;h.tick(.1);assert.equal(h.skill.cleanLaps,1);
 h.player.contactUntil=h.elapsed+.3;h.tick(.1);h.player.laps=2;h.tick(.1);assert.equal(h.skill.cleanLaps,1,'contact makes this lap unclean');
 assert.equal(h.skill.finish(h.player).credits,0,'aborting never cashes a score');
 // The public score observer can receive many real events; the credit budget is fixed.
 for(let n=0;n<40;n++)h.skill.award('pass','SORPASSO PULITO',20,h.elapsed+n*.1);
 assert.equal(h.skill.credits,60);h.player.finishedAt=h.elapsed;
 const paid=h.skill.finish(h.player);assert.equal(paid.credits,60);assert.equal(h.skill.finish(h.player),paid);
 h.tick(2,{skid:.3});assert.equal(h.skill.points,paid.points,'completed run is sealed');
 const disabled=new SkillRun({length:100},{enabled:false});assert.equal(disabled.finish({...h.player}).credits,0);
});

test('the same controlled driving sequence scores identically at 30, 60 and 120Hz without changing physics state',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  const h=harness(hz);
  for(let section=0;section<3;section++){h.player.pose.section=section;h.tick(.6,{skid:.3});h.tick(.4,{skid:.04});}
  h.player.laps=1;h.tick(.1);h.player.finishedAt=h.elapsed;
  const before=JSON.stringify(h.player),result=h.skill.finish(h.player);assert.equal(JSON.stringify(h.player),before);results.push(result);
 }
 assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
});

test('a contact already resolved in the first tick invalidates the opening clean lap',()=>{
 const player=makeCar('player'),skill=new SkillRun({length:100});player.contactUntil=.31;
 skill.update(.01,{player,cars:[player],elapsed:.01});
 player.distance+=.026;player.laps=1;
 skill.update(.01,{player,cars:[player],elapsed:.02});
 assert.equal(skill.cleanLaps,0);assert.equal(skill.points,0);
});
