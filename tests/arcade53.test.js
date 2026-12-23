import test from 'node:test';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';
import {CAPTAINS,PROLOGUE,VOICES} from '../src/game/story53.js';
import {POWERS,ENERGY,Energy53,absorbHit,ownedPowers} from '../src/game/powers53.js';
import {WORLD_GATES,raceScore,raceOpen,bossGate,arcadeWorld,nextArcadeRace,sanitizeArcade,freshArcade,LEVEL_FACTOR} from '../src/game/arcade53.js';
import {RaceSession} from '../src/game/session.js';import {Profile,ARCADE_BACKUP53} from '../src/game/profile.js';
const DT=1/120,KEY='slot08.profile.v2';
const store=(seed={})=>{const m=new Map(Object.entries(seed));return{m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,String(v));},removeItem:k=>m.delete(k)};};
const race=(id,{events=[],kit}={})=>{const s=new RaceSession({seed:9,onEvent:e=>events.push(e)});s.clubRound=id;if(kit)s.arcadeKit=kit;s.reset('campaign');return s;};

test('eight captains, one distinct reward each, and every voice has a portrait',()=>{
 assert.equal(CAPTAINS.length,8);assert.equal(new Set(CAPTAINS.map(c=>c.power)).size,8);
 for(const c of CAPTAINS){assert.ok(POWERS[c.power]);assert.equal(c.rage.length,3);assert.ok(c.plays.every(p=>POWERS[p].active));for(const k of ['intro','duel','win','lose'])for(const l of c[k])assert.ok(VOICES[l.who]&&l.text);for(const k of ['pass','passed','crash','taunt','rage'])assert.ok(c.radio[k]);}
 for(const l of PROLOGUE)assert.ok(VOICES[l.who]);
 for(const id of Object.keys(VOICES))assert.ok(existsSync(new URL('../assets/story53/'+id+'.webp',import.meta.url)),id);
});
test('score rewards place, driving, a clean race, cells and difficulty',()=>{
 const base=raceScore({rank:1,crashes:0,skillPoints:100,cells:10});assert.equal(base.total,1500+250+250+100);
 assert.ok(raceScore({rank:2,crashes:0,skillPoints:100,cells:10}).total<base.total);assert.ok(raceScore({rank:1,crashes:1,skillPoints:100,cells:10}).total<base.total);
 assert.equal(raceScore({rank:1,skillPoints:1e9}).driving,450);assert.ok(LEVEL_FACTOR.rookie<LEVEL_FACTOR.club&&LEVEL_FACTOR.pro<LEVEL_FACTOR.hyper);
});
test('points open the captain and only the captain opens the next world',()=>{
 const r=Array(80).fill(0),a=freshArcade();assert.equal(raceOpen(r,a,0),true);assert.equal(raceOpen(r,a,1),false);
 a.scores[0]=100;assert.equal(raceOpen(r,a,1),true,'finishing is enough');assert.equal(raceOpen(r,a,9),false);
 for(let i=0;i<9;i++){a.scores[i]=Math.ceil(WORLD_GATES[0]/9);r[i]=3;}
 assert.equal(bossGate(r,a,0).open,true);assert.equal(raceOpen(r,a,9),true);assert.equal(arcadeWorld(r,a),0);assert.equal(raceOpen(r,a,10),false);assert.equal(nextArcadeRace(3,r,a),9);
 r[9]=2;assert.equal(arcadeWorld(r,a),1);assert.equal(raceOpen(r,a,10),true);assert.equal(nextArcadeRace(9,r,a),10);assert.equal(raceOpen(r,a,20),false);
});
test('gates rise with the worlds and never exceed nine clean wins at the easiest level',()=>{
 WORLD_GATES.forEach((g,i)=>{if(i)assert.ok(g>WORLD_GATES[i-1]);assert.ok(g<=9*raceScore({rank:1,difficulty:'rookie'}).total,'mondo '+(i+1));});
});
test('short of points, the next race is the one with most to gain',()=>{
 const r=Array(80).fill(0),a=freshArcade();for(let i=0;i<9;i++)a.scores[i]=700;a.scores[4]=100;assert.equal(nextArcadeRace(8,r,a),4);assert.equal(nextArcadeRace(2,r,a),3);
});
test('damaged arcade data is repaired',()=>{
 const a=sanitizeArcade({opened:99,scores:{0:-4,1:'x',2:1200,999:5},seen:{intro0:true,evil:true},rivals:{sol:[1,2],ghost:[9,9]}});
 assert.equal(a.opened,7);assert.deepEqual(a.scores,{2:1200});assert.deepEqual(a.seen,{intro0:true});assert.deepEqual(a.rivals,{sol:[1,2]});assert.deepEqual(sanitizeArcade(null),freshArcade());
});
test('the new story starts from zero, keeps a copy, and both careers can be played',()=>{
 const old=new Profile(null).data;old.restartRevision=51;delete old.arcade53;old.credits=777;old.results[0]=3;old.upgrades.motor=6;old.records={x:12.5};
 const mem=store({[KEY]:JSON.stringify(old)}),p=new Profile(mem);assert.equal(p.beginArcade53(),true);
 assert.equal(p.data.credits,0);assert.equal(p.data.results.some(Boolean),false);assert.equal(p.data.upgrades.motor,0);assert.deepEqual(p.powers,['turbo']);
 assert.equal(JSON.parse(mem.getItem(ARCADE_BACKUP53)).credits,777);assert.equal(new Profile(mem).beginArcade53(),false,'once');
 p.data.credits=55;p.save();assert.equal(p.swapCareer53(),true);assert.equal(p.data.credits,777);assert.equal(p.data.upgrades.motor,6);
 const again=new Profile(mem);assert.equal(again.beginArcade53(),false,'the old career is not wiped again');assert.equal(again.data.credits,777);
 assert.equal(again.swapCareer53(),true);assert.equal(again.data.credits,55);assert.equal(again.data.results.some(Boolean),false);
});
test('a first-time player is not offered an empty previous career',()=>{const mem=store(),p=new Profile(mem);p.beginArcade53();assert.equal(p.hasOtherCareer53,false);assert.equal(p.data.restartRevision,53);});
test('without room for the copy nothing is erased',()=>{
 const old=new Profile(null).data;old.restartRevision=51;old.credits=420;const mem=store({[KEY]:JSON.stringify(old)});mem.setItem=()=>{throw Error('quota');};
 const p=new Profile(mem);assert.equal(p.beginArcade53(),false);assert.equal(p.freshStartFailed53,true);assert.equal(p.data.credits,420);
});
test('the tenth race is a duel with the captain; the others keep eight cars',()=>{
 for(const w of [0,4,7]){const s=race(w*10+9);assert.equal(s.cars.length,2);assert.equal(s.cars[1].name,CAPTAINS[w].name);assert.equal(s.boss.id,CAPTAINS[w].id);}
 const s=race(3);assert.equal(s.cars.length,8);assert.equal(s.boss,null);assert.ok(s.cars.some(c=>c.name==='Sol'));
});
test('the captain grows faster lap after lap and says so',()=>{
 const events=[],s=race(9,{events}),boss=s.cars[1];s.status='running';const pace=()=>s.drivers.get('ai-1').pace,first=pace();
 for(let i=0;i<120*150&&boss.laps<2;i++)s.update(DT,{throttle:0,brake:0});
 assert.equal(boss.laps,2);assert.ok(pace()>first);assert.deepEqual(events.filter(e=>e.type==='boss-phase').map(e=>e.phase),[1,2]);
});
test('winning the duel gives the power, opens the world and is worth two stars or three',()=>{
 const p=new Profile(null),s=race(9);s.status='finished';s.player.finishedAt=40;s.player.crashes=1;s.cars[1].finishedAt=null;s.elapsed=40;const r=p.complete(s);
 assert.equal(r.stars,2);assert.equal(r.arcade.firstWin,true);assert.equal(r.arcade.power,'scudo');assert.deepEqual(p.powers,['turbo','scudo']);assert.equal(p.data.arcade53.equipped,'scudo');assert.equal(arcadeWorld(p.data.results,p.data.arcade53),1);
 const q=new Profile(null),t=race(9);t.status='finished';t.player.finishedAt=41;t.cars[1].finishedAt=40;t.elapsed=41;const lost=q.complete(t);assert.equal(lost.stars,0);assert.equal(arcadeWorld(q.data.results,q.data.arcade53),0);assert.deepEqual(q.powers,['turbo']);
});
test('cells lie on every circuit, off stunts, and repeat with the seed',()=>{
 for(let id=0;id<80;id+=3){const s=race(id),e=s.energy;assert.ok(e.cells.length>=6,'gara '+id+': '+e.cells.length);for(const c of e.cells){assert.ok(c.lane>=0&&c.lane<s.track.laneCount);assert.ok(!s.track.sample(c.s).loopMetric);}}
 const a=race(12).energy.cells,b=race(12).energy.cells;assert.deepEqual(a,b);
});
test('a power needs energy, costs it, and refuses a wave with nobody ahead',()=>{
 const s=race(9),me=s.player,e=s.energy;me.energy=.2;assert.equal(e.use(me,s.cars,5),false);me.energy=1;assert.equal(e.use(me,s.cars,5),true);assert.ok(me.boost>0);assert.ok(Math.abs(me.energy-(1-POWERS.turbo.cost))<1e-9);
 me.power='onda';me.energy=1;s.cars[1].distance=me.distance-3;assert.equal(e.use(me,s.cars,5),false);assert.equal(me.energy,1,'nothing is spent');
});
test('a wave can be dodged with the lane or stopped by the shield, else it jams the motor',()=>{
 const run=change=>{const events=[],s=race(9,{events}),me=s.player,b=s.cars[1];me.distance=5;b.distance=8;me.power='onda';me.energy=1;assert.ok(s.energy.use(me,s.cars,1));change(b);s.energy.update(1+ENERGY.waveTime+.01);return [b,events.find(e=>e.type==='wave').result];};
 assert.equal(run(()=>{})[1],'hit');assert.ok(run(()=>{})[0].jam>0);assert.equal(run(b=>{b.lane=(b.lane+1)%4;})[1],'dodged');const [b,r]=run(b=>{b.shield=3;});assert.equal(r,'saved');assert.equal(b.jam,0);
});
test('the shield is spent once',()=>{const c={shield:2,speed:4,instability:1,driftAngle:.4};assert.equal(absorbHit(c),true);assert.equal(absorbHit(c),false);assert.equal(absorbHit({}),false);});
test('passive rewards follow the captains already beaten',()=>{const r=Array(80).fill(0);r[9]=r[19]=r[29]=r[39]=2;assert.deepEqual(ownedPowers(r,freshArcade()),['turbo','scudo','onda','magnete','riserva']);const s=race(40,{kit:{power:'turbo',passives:['riserva']}});assert.equal(s.player.energy,.5);});
test('single races and local play stay without powers',()=>{const s=new RaceSession({seed:2});s.reset('grandprix');assert.equal(s.energy.enabled,false);assert.equal(s.energy.cells.length,0);});
