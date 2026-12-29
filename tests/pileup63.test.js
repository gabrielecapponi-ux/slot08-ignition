import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {createTrack} from '../src/track/catalog.js';
import {detourSign63} from '../src/ui/hud.js';
const tick=1/120;
/** Eight cars nose to tail on one slot, the first lying on its roof in the way. */
function queue(pusher=null){
 const g=new RaceSession();g.configure({level:0,assisted:false});g.status='running';
 for(const [i,c] of g.cars.entries()){c.lane=1;c.distance=48-i*.62;c.pose=g.track.pose(c.distance,1);c.speed=i?4:0;c.rejoinUntil=-1;}
 const first=g.cars[0];g.physics.derail(first,first.pose);Object.assign(first.crash,{roll:Math.PI,rollSpeed:0,vx:0,vy:0,vz:0,z:first.pose.z+.199,puntedBy:pusher===null?undefined:g.cars[pusher].id});
 return g;
}
test('a pileup takes three cars at most; the others shove the wreck away and lose speed',()=>{
 // A queue that cannot stop: everyone keeps coming on at the wreck.
 const g=queue(),down=new Set([g.cars[0]]);let shoved=0;g.onEvent=e=>{if(e.type==='derail'&&e.car.crash?.other!=null&&!e.car.crash.puntedBy)down.add(e.car);if(e.type==='contact'&&e.other.crash)shoved++;};
 for(let i=0;i<170;i++){for(const c of g.cars)if(c.state==='slotted')c.speed=Math.max(c.speed,1.5);g.update(tick,{throttle:0});}
 assert.ok(down.size>=2&&down.size<=3,`${down.size} cars down`);assert.ok(shoved>=2,`${shoved} shoved past`);
});
test('who pushed a rival out does not fall on him, but pays in speed',()=>{
 const g=queue(1),me=g.cars[1],wreck=g.cars[0];wreck.recoverIn=2;wreck.crash.puntedBy=me.id;for(const c of g.cars.slice(2)){c.distance-=20;c.pose=g.track.pose(c.distance,1);}
 let before=4;for(let i=0;i<40&&!wreck.crash.swept63;i++){before=me.speed;g.update(tick,{throttle:0});}
 assert.deepEqual(wreck.crash.swept63,[me.id]);assert.equal(me.state,'slotted');assert.ok(me.speed<before*.7);assert.ok(Math.hypot(wreck.crash.vx,wreck.crash.vy)>1);
});
test('a rebuilt road has its own record, an untouched one keeps the old',()=>{
 const g=new RaceSession();let changed=0;
 for(let id=0;id<80;id++){g.clubRound=id;g.reset('campaign');const t=createTrack(0,{career:id,lanes:4}),fresh=g.recordKey.includes('-road63');assert.equal(fresh,!!t.reshaped63,'race '+id);if(fresh)changed++;}
 assert.ok(changed>40&&changed<80);
});
test('the sign speaks plain words',()=>{
 assert.equal(detourSign63({distance:6.4,limit:2.6,kmh:170,ready:false}),'SCAMBIO TRA 6 M · SCENDI SOTTO 170 KM/H PER LA LINEA CORTA');
 assert.equal(detourSign63({distance:9,ready:false,side:'destra'}),'BIVIO TRA 9 M · CORTA A DESTRA · PRENOTA LO SCAMBIO');
 assert.match(detourSign63({distance:3,ready:true,side:'destra'}),/SEI SULLA LINEA CORTA/);
});
