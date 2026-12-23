import test from 'node:test';
import assert from 'node:assert/strict';
import {updateSlipstream} from '../src/physics/slipstream53.js';
import {rivalForm,RIVALS53,HAZARD_RHYTHM} from '../src/game/rivals53.js';
import {mergeSpeed51} from '../src/ai/merge51.js';
import {createTrack} from '../src/track/catalog.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {Obstacles51} from '../src/game/obstacles51.js';
import {AIDriver} from '../src/ai/driver.js';
import {RaceSession} from '../src/game/session.js';

const track=createTrack(3,{lanes:4});
const car=(distance,lane,speed=3,extra={})=>{const c=createCar({lane,start:distance,...extra});c.distance=distance;c.speed=speed;c.pose=track.pose(distance,lane);return c;};
const settle=(c,cars)=>{for(let i=0;i<240;i++)updateSlipstream(track,c,cars,1/120);return c.draft;};

test('the tow needs the same slot, a close car ahead and real speed',()=>{
 const lead=car(12,1),near=car(11.2,1),far=car(8,1),beside=car(11.2,3),slow=car(11.2,1,.6);
 assert.ok(settle(near,[lead,near])>.8);assert.equal(settle(far,[lead,far]),0);
 assert.equal(settle(beside,[lead,beside]),0);assert.equal(settle(slow,[lead,slow]),0);assert.equal(settle(lead,[lead,near]),0);
});

test('player and rival receive exactly the same tow, and it only removes drag',()=>{
 const gain=ai=>{const lead=car(14,1),me=car(13,1,3.6,{ai});me.ai=ai;const alone=car(13,1,3.6,{ai});alone.ai=ai;const physics=new PhysicsEngine(track);
  for(let i=0;i<120;i++){lead.distance=me.distance+.9;updateSlipstream(track,me,[lead,me],1/120);physics.step(me,1,1/120);physics.step(alone,1,1/120);}
  return [me.speed,alone.speed];};
 const [player,alone]=gain(false),[rival]=gain(true);
 assert.equal(player,rival);assert.ok(player>alone+.05,`${player} ${alone}`);assert.ok(player<alone*1.12);
});

test('form is repeatable, bounded, different between races and settled before the start',()=>{
 for(const name of Object.keys(RIVALS53)){
  assert.deepEqual(rivalForm(name,77),rivalForm(name,77));
  const paces=Array.from({length:60},(_,i)=>rivalForm(name,i*991).pace);
  assert.ok(new Set(paces).size>50);assert.ok(Math.max(...paces.map(Math.abs))<.035);
 }
 const winners=new Set(Array.from({length:40},(_,i)=>Object.keys(RIVALS53).map(n=>[rivalForm(n,i*6151).pace,n]).sort((a,b)=>b[0]-a[0])[0][1]));
 assert.ok(winners.size>=3,[...winners].join());
});

test('pressure builds only on nervous drivers and drains when the road is clear',()=>{
 const chased=car(20,1,3,{ai:true}),hunter=car(19.2,1);
 const nervous=new AIDriver(track,.95,{errorRate:.1,nerve:.3,racecraft:.8}),calm=new AIDriver(track,.95,{errorRate:.1,racecraft:.8});
 for(let i=0;i<300;i++){nervous.input(chased,1/120,[chased,hunter]);calm.input(chased,1/120,[chased,hunter]);}
 assert.equal(nervous.pressure,1);assert.equal(calm.pressure,0);
 for(let i=0;i<200;i++)nervous.input(chased,1/120,[chased]);assert.equal(nervous.pressure,0);
});

test('Pro and Hyper meet more obstacles with less warning than Club',()=>{
 const count=level=>{const session=new RaceSession({seed:5,hazards:true});session.difficulty=level;session.reset('campaign');
  const warnings=[];const system=new Obstacles51(session.track,{seed:9,rhythm:HAZARD_RHYTHM[level],onEvent:e=>e.phase==='warning'&&warnings.push(system.state.warningRemaining)});
  const me=session.player;me.speed=2;for(let t=0;t<180;t+=1/30){me.distance=8+(t*2)%session.track.length;me.pose=session.track.pose(me.distance,me.lane);me.rejoinUntil=1e9;system.update(1/30,[me],me,session.physics,t,true);}
  return [warnings.length,Math.min(...warnings)];};
 const [club,clubWarning]=count('club'),[pro]=count('pro'),[hyper,hyperWarning]=count('hyper');
 assert.ok(pro>club&&hyper>pro,`${club} ${pro} ${hyper}`);assert.ok(hyperWarning<clubWarning&&hyperWarning>1);
});

test('three cars almost level at the funnel always agree on who goes first',()=>{
 const session=new RaceSession();session.clubRound=1;session.reset('campaign');const t=session.track,r=t.routes49;
 const trio=[[r.start-2.551,0],[r.start-2.534,1],[r.start-2.502,2]].map(([d,lane],i)=>{const c=session.cars[i];c.distance=d;c.lane=lane;c.speed=0;c.pose=t.pose(d,lane);return c;});
 assert.equal(trio.filter(c=>mergeSpeed51(t,c,trio)>0).length,1);assert.equal(mergeSpeed51(t,trio[2],trio),Infinity);
});
