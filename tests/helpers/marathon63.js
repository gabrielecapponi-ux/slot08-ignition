import test from 'node:test';
import assert from 'node:assert/strict';
import {grid63} from './race63.js';
import {AIDriver} from '../../src/ai/driver.js';

/** Whole races, whole field: the player is driven like a rival and leaves the
 * road just before his own flag, which would end the race for everybody. */
export function marathon63(from,to){
 test(`races ${from+1}-${to}: every rival still running reaches the flag, nobody is stranded`,()=>{
  const slow=[];
  for(let id=from;id<to;id++){
   const g=grid63(id,{seed:1}),me=g.player,own=new AIDriver(g.track,.86,{reaction:.12,errorRate:.02,seed:id+5,tactical:true,racecraft:.5}),dt=1/60,L=g.track.length,flag=3*L;let t=0;
   const still=new Map(),here=g.cars.filter(c=>c.ai);g.start();
   const left=()=>here.filter(c=>c.finishedAt==null&&c.eliminatedAt==null);
   while(g.status!=='finished'&&t<330&&left().length){
    if(me.finishedAt==null&&me.laps===2&&me.distance>flag-.6){me.finishedAt=g.elapsed;me.speed=0;}
    g.update(dt,own.input(me,dt,g.cars));t+=dt;
    for(const c of left()){const s=still.get(c)??{d:c.distance,at:t};if(c.distance>s.d+.6||c.state!=='slotted'){s.d=c.distance;s.at=t;}still.set(c,s);assert.ok(t-s.at<22,`race ${id+1}: ${c.name} still for ${(t-s.at).toFixed(0)} s at ${(c.distance%L).toFixed(1)}`);}
   }
   const missing=left();assert.ok(g.status==='finished'||!missing.length,`race ${id+1}: ${missing.map(c=>c.name+' '+c.laps).join(', ')}`);
   const times=here.filter(c=>c.finishedAt!=null).map(c=>c.finishedAt);if(times.length)slow.push(Math.max(...times)/L);
  }
  assert.ok(slow.every(v=>v<3.1),`slowest rival, seconds per metre of course: ${Math.max(...slow).toFixed(2)}`);
 });
}
