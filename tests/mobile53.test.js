import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {DriverInput} from '../src/input/state.js';
import {SwipeLane53} from '../src/input/swipe53.js';
import {Haptics53,ScreenAwake53} from '../src/input/device53.js';
import {TURBO,launchGrade,turboForce} from '../src/physics/turbo53.js';

const DT=1/120;
function start(press){
 const events=[],s=new RaceSession({seed:5,onEvent:e=>events.push(e)});s.reset('race');s.start();let after=0;
 while(s.status==='countdown'){s.update(DT,{throttle:-s.countdown>=press?1:0,switchLane:false});}
 while(after<2){s.update(DT,{throttle:s.elapsed>=press?1:0,switchLane:false});after+=DT;}
 return{s,launch:events.filter(e=>e.type==='launch')};
}
test('only a press around the green light earns a launch, once, without penalising a held pedal',()=>{
 assert.equal(launchGrade(-.5),null);assert.equal(launchGrade(0),'perfect');assert.equal(launchGrade(.3),'good');assert.equal(launchGrade(.6),null);
 const held=start(-2),perfect=start(.1),good=start(.33),late=start(.8);
 assert.deepEqual([held,perfect,good,late].map(r=>r.launch.map(e=>e.grade)),[[],['perfect'],['good'],[]]);
 assert.ok(perfect.s.player.distance>held.s.player.distance-.02,'reacting well is at least as good as holding');
 assert.ok(late.s.player.distance<good.s.player.distance);
});
test('turbo raises torque, never the top speed rule, and ends by itself',()=>{
 assert.equal(turboForce({}),1);assert.equal(turboForce({turbo:1}),1+TURBO.force);
 const {s}=start(.05);for(let i=0;i<120;i++)s.update(DT,{throttle:0,switchLane:false});assert.equal(s.player.turbo,0);
 assert.ok(s.cars.slice(1).every(car=>!car.turbo));
});
test('a sideways flick books one lane change, an upward one asks for the power; slow drift, downward moves and the way back do nothing',()=>{
 const w=new SwipeLane53();w.down(1,100,500,0);
 assert.equal(w.move(1,120,502,40),false);assert.equal(w.move(1,140,504,80),'lane');
 assert.equal(w.move(1,100,500,200),false,'the thumb returning is ignored');
 let fired=false;for(let i=0;i<60;i++)fired||=!!w.move(1,100+i*2,500,1000+i*60);assert.equal(fired,false,'slow drift');
 w.down(2,100,500,0);assert.equal(w.move(2,140,600,80),false,'downward');w.up(2);w.down(3,100,500,2000);w.move(3,102,480,2040);assert.equal(w.move(3,104,440,2080),'power');w.up(3);assert.equal(w.move(2,300,500,90),false);
});
test('a flick never cancels a booked crossover, the button still does',()=>{
 const s=new RaceSession({seed:5});s.reset('race');s.status='running';const p=s.player,i=new DriverInput();
 i.bookSwitch();s.update(DT,i.read());assert.equal(p.switchQueued||!!p.change,true);
 if(!p.change){i.bookSwitch();s.update(DT,i.read());assert.equal(p.switchQueued,true);i.requestSwitch();s.update(DT,i.read());assert.equal(p.switchQueued,false);}
});
test('vibration is limited to supporting touch devices, the player and the saved choice',()=>{
 const calls=[],memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},nav={maxTouchPoints:5,vibrate:p=>{calls.push(p);return true;}},me={},other={};
 const h=new Haptics53({nav,storage});assert.equal(h.race({type:'derail',car:other},me),false);assert.equal(h.race({type:'contact',car:other,other:me},me),true);
 h.set(false);assert.equal(h.race({type:'derail',car:me},me),false);assert.equal(new Haptics53({nav,storage}).enabled,false);
 assert.equal(new Haptics53({nav:{maxTouchPoints:5},storage:null}).play('derail'),false,'iPhone Safari');
});
test('the screen lock is released if the race stops while it is being granted',async()=>{
 let released=0,grant;const nav={wakeLock:{request:()=>new Promise(r=>{grant=()=>r({released:false,release:async()=>{released++;}});})}};
 const a=new ScreenAwake53({nav,doc:{hidden:false}});const asking=a.keep(true);await a.keep(false);grant();await asking;assert.equal(released,1);assert.equal(a.lock,null);
 await new ScreenAwake53({nav:{},doc:{hidden:false}}).keep(true);
});
