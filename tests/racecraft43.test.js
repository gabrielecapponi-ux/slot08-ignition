import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {TECHNICAL_COURSES} from '../src/track/technical-courses.js';
import {MEETINGS} from '../src/game/legacy-tour49.js';
import {courseRevision} from '../src/track/arcade-layouts.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {carSetup} from '../src/game/setup.js';
import {getNextLaneGate} from '../src/track/lane-gate.js';
import {planSpeed} from '../src/ai/line-planner.js';
import {raceLaneClear,preferRacingLine} from '../src/ai/racecraft.js';
import {AIDriver} from '../src/ai/driver.js';
import {RaceSession} from '../src/game/session.js';
const ids=[52,58,62,67],dt=1/120;

test('four long S circuits retain campaign IDs and provide alternating bends, clear track beds and safe visible exchanges',()=>{
 for(const id of ids){
  const t=createTrack(MEETINGS[id].level,{variant:id,lanes:4}),arcs=t.segments.filter(s=>s.type==='arc');
  assert.equal(t.level.name,TECHNICAL_COURSES[id].name);assert.equal(courseRevision(id),43);
  assert.ok(t.length>200&&t.length<240);assert.equal(t.tunnels.length,2);
  let flips=0;for(let i=1;i<arcs.length;i++)if(arcs[i].sign!==arcs[i-1].sign)flips++;
  assert.ok(flips>=6);assert.ok(t.switches.length>=4);
  const points=Array.from({length:Math.ceil(t.length/.5)},(_,i)=>t.sample(i*.5));
  for(let i=0;i<points.length;i++)for(let j=i+8;j<points.length;j++){
   if(t.length-(j-i)*.5<4)continue;
   const a=points[i],b=points[j];
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>t.width+.25||Math.abs(a.z-b.z)>1.8,'separate nonadjacent road beds');
  }
  const s=new RaceSession();s.mixCourse=id;s.level=MEETINGS[id].level;s.weatherChoice='dry';s.reset('grandprix');assert.equal(s.track.variant,id);
  for(const g of s.track.switches)for(let d=g.start;d<=g.end;d+=.1){assert.equal(s.track.sample(d).curvature,0);assert.equal(s.track.tunnelAt(d),null);}
 }
 for(const id of [26,31,36,41,60,68])assert.equal(courseRevision(id),40,'existing featured records stay valid');
});

test('Rookie stock cars can learn the four long S courses at 65 percent without assistance',()=>{
 for(const id of ids){
  const t=createTrack(MEETINGS[id].level,{variant:id,lanes:4});t.conditions=[];t.weather='dry';
  const car=createCar({setup:carSetup('rookie'),lane:1}),engine=new PhysicsEngine(t);car.pose=t.pose(car.distance,car.lane);
  for(let n=0;n<120*360&&car.distance<3*t.length+.08;n++)engine.step(car,.65,dt);
  assert.ok(car.distance>=3*t.length+.08,id+' finishes');assert.equal(car.crashes,0,id+' keeps the guide');
 }
});

test('racecraft selects the actually connected gate and rejects fast closing target-lane traffic',()=>{
 const t=createTrack(0,{lanes:4});t.switches=[{id:1,start:1,activationEnd:1.5,end:4},{id:2,start:6,activationEnd:6.5,end:9}];
 const car=createCar({lane:0,setup:carSetup('club')});car.distance=4.5;car.speed=2;car.pose=t.pose(car.distance,car.lane);
 const next=getNextLaneGate(t,car);assert.equal(next.gate.id,2);assert.equal(next.to,1);
 const close=createCar({lane:1,start:car.distance-1.6});close.speed=4;close.pose=t.pose(close.distance,close.lane);
 assert.equal(raceLaneClear(t,car,[car,close],next),false,'fast car can reach the crossover before the lane request completes');
 close.speed=1;assert.equal(raceLaneClear(t,car,[car,close],next),true);
 car.distance=.5;car.pose=t.pose(car.distance,car.lane);assert.equal(getNextLaneGate(t,car).gate.id,2,'outer lane cannot use middle-only gate');
 car.switchQueued=true;assert.ok(Number.isFinite(planSpeed(t,car,.98,.15)));
});

test('racing line anticipates real wet grip and never switches into an occupied or wrecked lane',()=>{
 const t=createTrack(0,{lanes:4}),car=createCar({lane:0,setup:carSetup('club')});car.distance=.2;car.speed=2;car.pose=t.pose(car.distance,0);
 const next=getNextLaneGate(t,car),start=car.distance+next.distance+next.gate.end-next.gate.start;
 t.conditions=[{type:'water',start,length:14,lane:0,grip:.50,label:'ACQUA'}];
 assert.equal(preferRacingLine(t,car,[car],next),true,'clear dry lane saves real corner time');
 const other=createCar({lane:next.to,start:car.distance+.2});other.speed=2;
 assert.equal(preferRacingLine(t,car,[car,other],next),false);
 other.state='derailed';const hit=t.pose(car.distance+next.distance+(next.gate.end-next.gate.start)*.65,next.to);other.crash={x:hit.x,y:hit.y,z:hit.z+.077};
 assert.equal(preferRacingLine(t,car,[car,other],next),false);
});

test('advanced drivers produce identical bounded inputs and physical trajectories for humans and AI flags',()=>{
 const t=createTrack(0,{lanes:4});t.conditions=[];
 const setup=carSetup('pro',{motor:4,grip:3,brake:2}),human=createCar({setup}),bot=createCar({setup,ai:true}),engine=new PhysicsEngine(t);
 const drivers=[human,bot].map(()=>new AIDriver(t,1.015,{reaction:.08,errorRate:.03,seed:43,tactical:true,racecraft:1}));
 for(let tick=0;tick<2400;tick++){
  const input=[human,bot].map((c,i)=>{c.pose=t.pose(c.distance,c.lane);return drivers[i].input(c,dt);});assert.deepEqual(input[0],input[1]);
  assert.ok(Number.isFinite(input[0].throttle)&&input[0].throttle>=0&&input[0].throttle<=1);
  engine.step(human,input[0].throttle,dt);engine.step(bot,input[1].throttle,dt);assert.equal(human.speed,bot.speed);assert.equal(human.distance,bot.distance);assert.equal(human.state,bot.state);
 }
});
