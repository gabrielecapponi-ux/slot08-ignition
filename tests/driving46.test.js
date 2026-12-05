import test from 'node:test';
import assert from 'node:assert/strict';
import {carSetup,setupBalance} from '../src/game/setup.js';
import {createCar} from '../src/physics/car.js';
import {updateGrip,bodyPose} from '../src/physics/grip.js';
import {PhysicsEngine} from '../src/physics/engine.js';

const balanced={motor:14,grip:14,brake:13,brush:5,gearing:6,diffuser:5};
const power={motor:20,grip:2,brake:1,brush:10,gearing:10,diffuser:2};
const pose=d=>({s:d,x:d,y:0,z:0,tx:1,ty:0,nx:0,ny:1,metric:1,angle:0,curvature:0});
const road={length:100,weather:'dry',conditions:[],pose,sample:pose};

test('throttle carries the tail and lifting recovers it before speed changes at 30/60/120 Hz',()=>{
 const states=[];
 for(const hz of [30,60,120]){
  const car=createCar({setup:carSetup()});car.speed=2;car.throttle=1;car.lateralForce=car.maxGrip*.92;
  for(let n=0;n<hz;n++)assert.equal(updateGrip(car,.5,1/hz),false);
  const loaded=car.driftAngle;assert.ok(loaded>.34&&loaded<.40);
  car.throttle=0;
  for(let n=0;n<hz*.2;n++)assert.equal(updateGrip(car,.5,1/hz),false);
  assert.equal(car.speed,2);assert.ok(car.driftAngle<loaded*.6);assert.equal(car.instability,0);
  const p=pose(0),body=bodyPose(p,car.driftAngle);
  assert.ok(Math.abs(body.x+.105*Math.cos(body.angle)-(p.x+.105*p.tx))<1e-12);
  assert.ok(Math.abs(body.y+.105*Math.sin(body.angle)-(p.y+.105*p.ty))<1e-12,'the front guide stays in its slot');
  states.push([loaded,car.driftAngle]);
 }
 for(const row of states)for(let k=0;k<2;k++)assert.ok(Math.abs(row[k]-states[0][k])<1e-12);
});

test('balanced brakes actually stop sooner; unsupported torque spends more grip but remains controllable',()=>{
 const results={};
 for(const [name,kit]of Object.entries({balanced,power})){
  const car=createCar({setup:carSetup('club',kit),start:0}),engine=new PhysicsEngine(road);
  car.speed=4;car.throttle=1;
  for(let n=0;n<600&&car.speed>.1;n++)engine.step(car,0,1/120);
  assert.ok(car.speed<=.1);assert.equal(car.state,'slotted');results[name]=car.distance;
 }
 assert.ok(results.balanced<results.power*.7,'same approach speed and release point, actual brake force');
 const loaded=createCar({setup:carSetup('club',power)});loaded.speed=3;loaded.lateralForce=loaded.maxGrip*.84;loaded.throttle=1;
 for(let n=0;n<60;n++)assert.equal(updateGrip(loaded,.3,1/120),false);
 const drift=loaded.driftAngle;loaded.throttle=0;
 for(let n=0;n<60;n++)assert.equal(updateGrip(loaded,.3,1/120),false);
 assert.ok(loaded.driftAngle<drift*.55);assert.equal(loaded.instability,0);
 assert.ok(carSetup('club',power).powerGripLoss>carSetup('club',balanced).powerGripLoss);
 assert.equal(setupBalance(power).status,'power');assert.equal(setupBalance({}).status,'balanced');
});

test('crash rotation responds to actual approach slip and speed, never adds race progress',()=>{
 const engine=new PhysicsEngine(road),slow=createCar({start:2}),fast=createCar({start:2});
 slow.speed=1;slow.driftAngle=.05;fast.speed=4;fast.driftAngle=-.55;
 engine.derail(slow,pose(2));engine.derail(fast,pose(2));
 assert.ok(Math.abs(fast.crash.rollSpeed)>Math.abs(slow.crash.rollSpeed)*2);
 assert.ok(Math.abs(fast.crash.spin)>Math.abs(slow.crash.spin)*4);
 assert.ok(fast.crash.vz>slow.crash.vz);assert.ok(fast.crash.rollSpeed<0);
 for(let n=0;n<360;n++){engine.step(slow,1,1/120);engine.step(fast,1,1/120);}
 assert.equal(slow.state,'slotted');assert.equal(fast.state,'slotted');
 assert.equal(slow.distance,2);assert.equal(fast.distance,2);assert.equal(fast.speed,0);
});

test('airborne translation, spin, roll and gravity agree at 30/60/120 Hz',()=>{
 const states=[];
 for(const hz of [30,60,120]){
  const car=createCar({start:2}),engine=new PhysicsEngine(road);car.speed=4;car.driftAngle=.5;engine.derail(car,pose(2));
  car.crash.z=10;
  for(let n=0;n<hz*.3;n++)engine.step(car,0,1/hz);
  assert.equal(car.crash.contacts,undefined);states.push(car.crash);
 }
 for(const state of states)for(const key of ['x','y','z','vx','vy','vz','angle','spin','roll','rollSpeed'])assert.ok(Math.abs(state[key]-states[0][key])<1e-11,key);
});
