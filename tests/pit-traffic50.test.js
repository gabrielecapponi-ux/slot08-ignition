import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {bodyContact,resolveContacts} from '../src/physics/contacts.js';
import {PitStops49} from '../src/game/pit-stop49.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function fixture(){
 const track=createTrack(0,{lanes:4}),events=[],pits=new PitStops49(track,{onEvent:e=>events.push({type:e.type,id:e.car.id,time:e.time})}),physics=new PhysicsEngine(track);
 const make=(id,lane,distance)=>{const c=createCar({id,lane,start:distance});pits.reset(c);c.pose=track.pose(c.distance,lane);return c;};
 const car=make('player',0,track.pitLane.entry-.1);car.crashes=3;pits.observe(car,0);
 const enter=cars=>{car.distance=car.pit.entryDistance;car.speed=1.5;car.pose=track.pose(car.distance,0);return pits.capture(car,car.distance-.01,0,0,cars);};
 return{track,pits,physics,make,car,events,enter};
}
function tick(f,cars,time,inputs=()=>1){
 for(const c of cars){if(f.pits.advance(c,1/120,time,cars))continue;const before=c.distance,input=f.pits.input(c,{throttle:inputs(c)},cars);f.physics.step(c,input.throttle,1/120);f.pits.constrain(c,before);f.pits.capture(c,before,1/120,time,cars);}
 resolveContacts(f.track,cars,f.physics,()=>{},time);
}
test('all80 career geometries reserve a real clear upright five-second service route',()=>{
 for(let career=0;career<80;career++){
  const track=createTrack(0,{career,lanes:4}),p=track.pitLane;assert.ok(p,`career ${career}`);
  for(let d=p.entry-2;d<=p.exit+.55;d+=.1){const q=track.sample(d);assert.ok(!q.tunnel&&!q.loopMetric&&!q.stuntRoll);assert.ok(Math.abs(q.curvature)<.001);assert.ok(!(q.route?.progress>0));assert.ok((q.fork?.offset??0)<.001);}
 }
});
test('a stopped human or a real wreck at the exit keeps the queue outside, without consuming its five seconds',()=>{
 for(const wreck of [false,true]){
  const f=fixture(),{car,pits,track}=f,other=f.make('obstruction',0,car.pit.exitDistance-.4);
  if(wreck){other.state='derailed';other.crash={...other.pose,z:other.pose.z+.077,vx:0,vy:0};}
  const cars=[car,other];assert.equal(f.enter(cars),false);assert.equal(car.state,'slotted');assert.equal(car.pit.phase,'requested');assert.equal(car.pit.remaining,5);
  assert.equal(car.pit.waitReason,wreck?'wreck':'traffic');assert.equal(f.events.filter(e=>e.type==='pit-enter').length,0);
  other.state='slotted';other.distance=car.pit.exitDistance+1;other.pose=track.pose(other.distance,0);other.crash=null;
  assert.equal(f.enter(cars),true);pits.advance(car,5,5,cars);near(f.events.find(e=>e.type==='pit-exit').time,5);assert.equal(car.pit.stops,1);
 }
});
test('a moving early crossing clears before the reserved exit even when the human releases the trigger',()=>{
 const f=fixture(),{car,pits}=f,other=f.make('human',0,car.pit.exitDistance-1);other.speed=1.7;other.throttle=.7;
 const cars=[car,other];assert.equal(f.enter(cars),true);assert.ok(other.pit.clearTo>other.distance);
 let crossedAt=null;
 for(let i=1;i<=600;i++){
  const before=other.distance;tick(f,cars,i/120,()=>0);assert.ok(other.distance>=before&&other.distance-before<.1);
  assert.equal(bodyContact(car,other),null,'no ghosting through the main-slot body');
  if(crossedAt===null&&other.distance>car.pit.exitDistance+.55)crossedAt=i/120;
 }
 assert.ok(crossedAt>0&&crossedAt<3.2);near(f.events.find(e=>e.type==='pit-exit').time,5);assert.equal(other.crashes,0);assert.equal(car.crashes,3);
});
test('late main-slot traffic brakes before the reserved merge and resumes after it, identically for AI and human',()=>{
 for(const ai of [false,true]){
  const f=fixture(),{car,pits}=f;assert.equal(f.enter([car]),true);pits.advance(car,3,3,[car]);
  const other=f.make('following',0,car.pit.exitDistance-2.2);other.ai=ai;other.speed=1.2;other.throttle=.1;const cars=[car,other];let held=false;
  for(let i=1;i<=360;i++){
   tick(f,cars,3+i/120);held ||= other.pit.stopAt!==null;
   assert.equal(bodyContact(car,other),null);assert.equal(other.crashes,0);assert.equal(car.crashes,3);
  }
  assert.ok(held);assert.ok(other.distance>car.pit.exitDistance);near(f.events.find(e=>e.type==='pit-exit').time,5);
 }
});
test('opposite sidings have independent reservations and simultaneous five-second completions',()=>{
 const f=fixture(),{car,pits,track}=f,other=f.make('ai-right',3,track.pitLane.entry-.1);other.ai=true;other.crashes=3;pits.observe(other,0);
 const cars=[car,other];assert.equal(f.enter(cars),true);other.distance=other.pit.entryDistance;other.speed=1.5;assert.equal(pits.capture(other,other.distance-.01,0,0,cars),true);
 for(let i=1;i<=600;i++){pits.advance(car,1/120,i/120,cars);pits.advance(other,1/120,i/120,cars);assert.equal(bodyContact(car,other),null);}
 for(const c of cars){assert.equal(c.pit.stops,1);near(f.events.find(e=>e.id===c.id&&e.type==='pit-exit').time,5);assert.equal(c.pit.remaining,0);}
});
test('a physically separated stopped follower cannot deadlock the head of the queue at the entry line',()=>{
 const f=fixture(),rear=f.make('rear',0,f.car.pit.entryDistance-.291);rear.speed=0;
 assert.equal(f.enter([f.car,rear]),true);
 const input=f.pits.input(rear,{throttle:1},[f.car,rear]);assert.equal(input.throttle,0);assert.equal(rear.pit.stopAt,rear.distance);
 f.pits.advance(f.car,5,5,[f.car,rear]);assert.equal(f.car.pit.stops,1);
});
test('a new real accident in any service phase cancels the reservation and cannot leave an exit HUD stuck after recovery',()=>{
 for(const seconds of [.8,2.4,4.2]){
  const f=fixture(),{car,pits,physics}=f;assert.equal(f.enter([car]),true);pits.advance(car,seconds,seconds,[car]);
  physics.derail(car,car.pose);pits.observe(car,seconds);
  assert.equal(car.state,'derailed');assert.equal(car.pit.phase,'requested');assert.equal(car.pit.remaining,5);assert.equal(car.pit.stops,0);assert.equal(car.crashes,4);
  assert.ok(car.pit.entryDistance>car.distance);assert.equal(f.events.filter(e=>e.type==='pit-exit').length,0);
  for(let i=0;i<361;i++)physics.step(car,0,1/120);
  assert.equal(car.state,'slotted');assert.equal(car.pit.phase,'requested');
 }
});

test('a damaged follower with residual bumper speed cannot deadlock the front service request',()=>{
 for(const hz of [30,60,120])for(const ai of [false,true]){
  const f=fixture(),rear=f.make('rear',0,f.car.pit.entryDistance-.371);rear.ai=ai;rear.crashes=3;rear.speed=.12;f.pits.observe(rear,0);
  assert.equal(f.enter([f.car,rear]),true,'front request owns the entry, not its stopped follower');
  const input=f.pits.input(rear,{throttle:1},[f.car,rear]);assert.equal(input.throttle,0);assert.equal(rear.pit.stopAt,rear.distance);
  for(let i=1;i<=5*hz;i++)f.pits.advance(f.car,1/hz,i/hz,[f.car,rear]);
  assert.equal(f.car.pit.stops,1);near(f.events.find(e=>e.type==='pit-exit').time,5);assert.equal(rear.pit.remaining,5);
 }
});
