import test from 'node:test';
import assert from 'node:assert/strict';
import {grid63,race63} from './helpers/race63.js';
import {Profile} from '../src/game/profile.js';
import {CAUSES63,cleanMemory63} from '../src/game/director63.js';
import {AIDriver} from '../src/ai/driver.js';

const KEY='slot08.profile.v2';
const disk=(start={})=>{const box={...start};return {box,getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v;}};};
test('an old save loads as it was, and gains nothing it did not have',()=>{
 const old=new Profile(null).data;Object.assign(old,{season:14,credits:480,clubWins:1});old.results[0]=3;const text=JSON.stringify(old);
 assert.equal(text.includes('director63'),false);
 const loaded=new Profile(disk({[KEY]:text}));assert.equal(JSON.stringify(loaded.data),text);assert.equal('director63' in loaded.data,false);
 loaded.save();const again=JSON.parse(loaded.storage.box[KEY]);assert.equal('director63' in again,false);assert.equal(again.credits,480);assert.equal(again.restartRevision,53);
});
test('a finished race leaves a few numbers, kept across a reload and cleaned when broken',()=>{
 const store=disk(),profile=new Profile(store);profile.data.season=14;const r=race63(1,{profile,kind:'bravo'});profile.complete(r.g);
 const m=profile.data.director63;assert.ok(m&&m.races===1&&m.skill>.5&&m.skill<1.16);
 assert.ok(JSON.stringify(m).length<420,'small');
 assert.deepEqual(new Profile(store).data.director63,m);
 assert.equal(cleanMemory63({skill:'x'}),undefined);assert.equal(cleanMemory63([1]),undefined);
 assert.deepEqual(cleanMemory63({skill:9,races:-4,edge:88,foes:{Volt:['turbo',40],Apex:['magia',1],'<b>':['turbo',1]}}),{skill:1.15,races:0,edge:2.2,foes:{Volt:['turbo',9]}});
});
test('a rival remembers how he was passed and says so on the grid',()=>{
 const g=grid63(1);g.start();while(g.status==='countdown')g.update(1/60,{throttle:0});
 const d=g.director63,me=g.player,row=d.rivals[0],rival=row.car;
 const pass=setup=>{Object.assign(d,{boostAt:-9,towAt:-9,moveAt:-9});Object.assign(me,{boost:0,turbo:0,draft:0,change:null});rival.distance=me.distance+1;d.watch(10);setup();d.watch(11);rival.distance=me.distance-1;d.watch(11.1);return row.cause;};
 assert.equal(pass(()=>{me.boost=1;}),'turbo');
 assert.equal(pass(()=>{me.draft=.8;}),'scia');
 assert.equal(pass(()=>{me.change={from:1,to:2,start:0,length:3};}),'scambio');
 me.change=null;const bend=Array.from({length:400},(_,i)=>g.track.pose(i*g.track.length/400,me.lane)).find(p=>Math.abs(p.curvature)>.2);
 assert.equal(pass(()=>{me.pose=bend;}),'curva');
 pass(()=>{me.boost=1;});
 me.finishedAt=100;rival.finishedAt=101;g.status='finished';g.elapsed=100;const memory=d.remember();assert.deepEqual(memory.foes[rival.name],['turbo',1]);
 const profile=new Profile(null);profile.data.director63=memory;const next=grid63(1,{profile});
 assert.equal(next.rivalNote63.name,rival.name);assert.match(next.rivalNote63.text,/RICORDA IL TUO TURBO/);assert.ok(next.rivalNote63.answer.length>10);
 next.start();assert.equal(next.notice,next.rivalNote63.text,'shown under the lights');
 const same=next.cars.find(c=>c.name===rival.name);assert.equal(same.wary63,true);assert.deepEqual(next.drivers.get(same.id).grudge63,{turbo:true});
 // Beaten back: the account is closed.
 const back=grid63(1,{profile});back.start();const s=back.director63;s.rivals.forEach(r=>{r.car.finishedAt=50;});back.player.finishedAt=60;back.status='finished';assert.deepEqual(s.remember().foes,{});
 for(const c of Object.values(CAUSES63))assert.ok(c.memory&&c.answer);
});
test('who lost to a turbo keeps his own for the answer',()=>{
 const g=grid63(12);g.start();while(g.status==='countdown')g.update(1/60,{throttle:0});
 const bot=g.cars[1],me=g.player,straight=Array.from({length:600},(_,i)=>i*g.track.length/600).find(s=>[0,1.5,3,4.5].every(m=>Math.abs(g.track.sample(s+m).curvature||0)<.05));
 bot.distance=straight;bot.pose=g.track.pose(straight,bot.lane);bot.speed=3;me.distance=straight-2;me.boost=0;Object.assign(bot,{power:'turbo',plays:null,energy:.8,wary63:true,thinkPower:0});
 g.energy.think(bot,1,g.cars,20);assert.equal(bot.boost||0,0,'he waits');
 me.boost=1;bot.thinkPower=0;g.energy.think(bot,1,g.cars,20);assert.ok(bot.boost>0,'and answers');
});
test('the door is closed only on the slot the player is about to use, once per crossover',()=>{
 const g=grid63(23);g.start();const bot=g.cars[1],me=g.player,driver=g.drivers.get(bot.id);assert.ok(driver instanceof AIDriver);
 driver.grudge63={scambio:true};driver.direct63={trim:0,defend:.7};bot.lane=1;me.lane=2;bot.distance=20;me.distance=18.6;bot.speed=3;me.speed=3.4;const next={to:2,distance:2,gate:{start:22,end:25}};
 assert.equal(driver.covers63(bot,g.cars,next),true);
 me.distance=15;assert.equal(driver.covers63(bot,g.cars,next),false,'too far to matter');
 me.distance=18.6;assert.equal(driver.covers63(bot,g.cars,{...next,to:0}),false,'not towards an empty slot');
 driver.grudge63={scia:true};driver.direct63={trim:0,defend:0};me.lane=1;me.draft=.8;assert.equal(driver.covers63(bot,g.cars,next),true,'the tow is broken');
});
