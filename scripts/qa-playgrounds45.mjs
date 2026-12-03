import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';
const results=[];
for(const spec of PLAYGROUNDS)for(const weather of ['dry','rain']){
 const session=new RaceSession({seed:808,hazards:true,surfaceRandom:()=>.37});
 session.playgroundId=spec.id;session.assisted=true;session.weatherChoice=weather;
 session.reset('playground');session.start();
 let steps=0;
 while(!['finished','tutorial-complete'].includes(session.status)&&steps++<120*600)session.update(1/120,{throttle:1,switchLane:false});
 assert.equal(session.status,'finished',`${spec.id}/${weather} must be finishable on stock running gear`);
 assert.equal(session.player.laps,3);
 results.push({world:spec.id,requestedWeather:weather,weather:session.track.weather,seconds:session.elapsed,laps:session.player.laps,crashes:session.player.crashes,rank:session.standings().indexOf(session.player)+1,skills:session.skillRun.finish(session.player)});
}
console.log(JSON.stringify({method:'Fixed 120 Hz, stock car, assisted throttle held, seven opponents, hazards enabled, deterministic surfaces. Three laps per event in dry and requested rain.',results},null,2));
