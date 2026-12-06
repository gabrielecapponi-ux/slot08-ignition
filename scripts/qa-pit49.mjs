import {RaceSession} from '../src/game/session.js';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';

const results=[];
for(const world of PLAYGROUNDS){
 const events=[],s=new RaceSession({onEvent:event=>{if(event.type.startsWith('pit-'))events.push({type:event.type,id:event.car.id,time:event.time});}});
 s.playgroundId=world.id;s.assisted=true;s.weatherChoice='dry';s.reset('playground');s.status='running';
 // All eight cars start with the same three prior serious accidents. This is a
 // service-traffic stress fixture, not a claim about natural accident frequency.
 for(const car of s.cars)car.crashes=3;
 let invalid=false;
 for(let i=0;i<120*360&&s.status==='running';i++){
  s.update(1/120,{throttle:1});
  invalid ||= s.cars.some(c=>!Number.isFinite(c.distance)||!Number.isFinite(c.pose.x)||c.laps>3);
 }
 const durations=[];
 for(const car of s.cars){const own=events.filter(e=>e.id===car.id);let begin=null;for(const e of own){if(e.type==='pit-stop')begin=e.time;if(e.type==='pit-repaired'&&begin!==null){durations.push(e.time-begin);begin=null;}}}
 const row={world:world.id,status:s.status,time:+s.elapsed.toFixed(3),rank:s.standings().indexOf(s.player)+1,player:{stops:s.player.pit.stops,crashes:s.player.crashes-3,laps:s.player.laps},rivals:s.cars.slice(1).map(c=>({id:c.id,stops:c.pit.stops,phase:c.pit.phase,crashes:c.crashes-3,laps:c.laps})),repairSeconds:durations.map(n=>+n.toFixed(9)),invalid};
 results.push(row);console.error(world.id,s.status,row.time,'s',row.player.stops,'player pit stops');
}
console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.invalid||r.status!=='finished'||r.player.stops<1||r.repairSeconds.some(s=>s!==5)))process.exitCode=1;
