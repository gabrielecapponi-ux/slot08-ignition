import test from 'node:test';
import assert from 'node:assert/strict';
import { RaceSession } from '../src/game/session.js';
import { Profile } from '../src/game/profile.js';
import { MEETINGS,passingLaneClear,trafficAhead } from '../src/game/club.js';
import {raceId} from '../src/game/tour.js';
import { WEATHER } from '../src/track/weather.js';
import { MIN_WATER_GRIP } from '../src/track/rain-water.js';
const step=1/120;
test('season rewards, promotion and old wallets survive reload',()=>{
 let value=JSON.stringify({credits:50});
 const store={getItem:()=>value,setItem:(_,v)=>{value=v;}};
 const profile=new Profile(store),s=new RaceSession();profile.beginNewCareerOnce();assert.equal(profile.data.results.length,80);
 const order=Array.from({length:MEETINGS.length},(_,i)=>raceId(Math.floor(i/10),i%10));
 for (const [position,round] of order.entries()){
   const event=MEETINGS[round];
   s.clubRound=round;s.reset('campaign');s.status='finished';
   s.player.finishedAt=10;
   if(event.rank<3){
     s.cars.slice(1).forEach(c=>c.finishedAt=9);
     assert.equal(profile.complete(s).qualified,false);assert.equal(profile.data.clubWins,position);
     s.reset('campaign');s.status='finished';s.player.finishedAt=10;
   }
   const previous=profile.data.credits,bonus=profile.complete(s);
   assert.equal(bonus.qualified,true);assert.equal(profile.data.credits,previous+bonus.credits);
   assert.ok(bonus.credits>event.bonus);assert.equal(profile.complete(s),null);
   assert.equal(new Profile(store).data.clubWins,position+1);
 }
 assert.equal(profile.hardwareLevel('motor'),30,'eight worlds of prizes complete the motor');assert.equal(profile.upgrade('motor'),false);
});
test('a human can take an occupied crossover while AI checks its actual target lane',()=>{
 const s=new RaceSession();s.reset('campaign');s.status='running';
 const [p,r]=s.cars,entry=s.track.switches[0].start+.03;
 p.distance=s.track.length+entry;p.pose=s.track.pose(p.distance,p.lane);
 r.lane=s.track.switchTarget(s.track.switches[0],p.lane);r.distance=entry+.1;r.pose=s.track.pose(r.distance,r.lane);
 assert.equal(passingLaneClear(s.track,p,s.cars),false);
 s.update(step,{throttle:0,switchLane:true});assert.ok(p.change);assert.equal(p.switchQueued,false);
 r.lane=p.lane;r.distance=entry+.6;assert.ok(trafficAhead(s.track,p,s.cars)<1);
});
test('all club tracks have traversable X modules and the assisted car can finish three laps',()=>{
 for(const [round] of MEETINGS.entries()){
   const s=new RaceSession();s.clubRound=round;s.reset('campaign');s.assisted=true;
   // This checks the track: a slow, assisted car would rightly be sent out of an elimination.
   if(s.event62==='eliminazione')s.event62='gara';
   for(const gate of s.track.switches)for(let x=gate.start;x<=gate.end;x+=.10)assert.equal(s.track.sample(x).curvature,0);
   s.start();
   // Continuous rain lowers corner speed approximately with sqrt(grip).
   // Keep the dry six-minute bound; allow its physical wet equivalent rather
   // than failing a completed but slower stock-car run. Countdown is separate.
   const drivingBudget=360/Math.sqrt(Math.min(1,s.track.rainWater?MIN_WATER_GRIP:WEATHER[s.track.weather].grip));
   const maxSteps=Math.ceil((drivingBudget+s.countdown)/step);
   for(let i=0;i<maxSteps&&s.status!=='finished';i++)s.update(step,{throttle:1,switchLane:i%440===90});
   assert.equal(s.status,'finished',String(round));assert.equal(s.player.laps,3);
 }
});
