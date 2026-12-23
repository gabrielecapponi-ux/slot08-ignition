import assert from 'node:assert/strict';
import {ABSURD} from '../../src/track/absurd53.js';
import {RaceSession} from '../../src/game/session.js';
import {AIDriver} from '../../src/ai/driver.js';

const random=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
/** A full race with hazards: everyone finishes, nobody falls four times in one spot. */
export function absurdRace(index){
 const spec=ABSURD[index],session=new RaceSession({seed:index+1,hazards:true,surfaceRandom:random(index+1)}),last=new Map();
 session.onEvent=e=>{if(e.type!=='derail'||!e.car)return;const before=last.get(e.car.id);if(before&&Math.abs(before.at-e.car.distance)<1.5)before.n++;else last.set(e.car.id,{at:e.car.distance,n:1});assert.ok(last.get(e.car.id).n<4,spec.name+' traps '+e.car.name);};
 session.difficulty=['club','pro','hyper','rookie'][index%4];session.playgroundId=spec.id;session.weatherChoice='dry';session.reset('playground');session.status='running';
 const driver=new AIDriver(session.track,.93,{reaction:.12,errorRate:.05,seed:5,tactical:true,racecraft:.5});
 for(let i=0;i<120*330&&session.status!=='finished';i++)session.update(1/120,driver.input(session.player,1/120,session.cars));
 assert.equal(session.status,'finished',spec.name);assert.ok(session.recordKey.includes('world45-'+spec.id));
}
