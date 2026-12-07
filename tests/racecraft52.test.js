import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignDriving,campaignKit} from '../src/game/campaign-development.js';
import {DIFFICULTIES,carSetup} from '../src/game/setup.js';
import {AIDriver} from '../src/ai/driver.js';
import {crossoverCost52} from '../src/ai/racecraft.js';
import {createTrack} from '../src/track/catalog.js';
import {createCar} from '../src/physics/car.js';
import {getNextLaneGate} from '../src/track/lane-gate.js';

test('Rookie retains its learning margin while later competitive events improve decisions, not hardware',()=>{
 for(let id=0;id<80;id++){
  const m={world:Math.floor(id/10),round:id%10,worldCount:8},p=id/80,d=DIFFICULTIES.rookie,r=campaignDriving(m,d,'rookie');
  assert.equal(r.racecraft,0);assert.equal(r.pace,Math.min(.94,d.pace-.045+.065*p));assert.equal(r.reaction,d.reaction*(1.25-.45*p));assert.equal(r.errorRate,d.errorRate*(1.35-.7*p));
 }
 const first={world:0,round:0,worldCount:8},last={world:7,round:9,worldCount:8},a=campaignDriving(first,DIFFICULTIES.club),b=campaignDriving(last,DIFFICULTIES.club);
 assert.ok(b.pace>a.pace&&b.reaction<a.reaction&&b.errorRate<a.errorRate&&b.racecraft>a.racecraft);
 const kit=campaignKit(last,0,0,'club');assert.deepEqual(campaignKit({...last,playerUpgrades:{motor:30,grip:30}},0,0,'club'),kit);
});

test('a real crossover consumes measurable travel time and choices cannot mutate the car setup',()=>{
 const t=createTrack(0,{lanes:4}),car=createCar({setup:carSetup('club'),lane:0});car.pose=t.pose(car.distance,0);car.speed=2;
 const next=getNextLaneGate(t,car),cost=crossoverCost52(t,car,next);assert.ok(cost>0&&cost<3);
 const before=structuredClone(car.setup),driver=new AIDriver(t,1.02,{reaction:.08,errorRate:.01,racecraft:1,tactical:true,seed:52});
 for(let i=0;i<240;i++){const input=driver.input(car,1/120,[car]);assert.ok(input.throttle>=0&&input.throttle<=1);}
 assert.deepEqual(car.setup,before);
});
