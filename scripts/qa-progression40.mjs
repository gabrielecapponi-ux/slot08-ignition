import fs from 'node:fs/promises';
import { createTrack } from '../src/track/catalog.js';
import { MEETINGS,raceId } from '../src/game/tour.js';
import { campaignKit } from '../src/game/campaign-development.js';
import { carSetup } from '../src/game/setup.js';
import { createCar } from '../src/physics/car.js';
import { PhysicsEngine } from '../src/physics/engine.js';
import { AIDriver } from '../src/ai/driver.js';
import { applyParts } from '../src/game/part-effects.js';
import { TECHNICAL_COURSES, TECHNICAL_COURSE_IDS } from '../src/track/technical-courses.js';

const dt=1/120;
function lap(id,upgrades){
 const track=createTrack(MEETINGS[id].level,{variant:id,lanes:4}),engine=new PhysicsEngine(track);
 const car=createCar({setup:carSetup('club',upgrades),lane:1});car.upgrades=upgrades;car.appearance={};car.pose=track.pose(car.distance,car.lane);applyParts(car);
 const start=car.distance,driver=new AIDriver(track,.96,{seed:40}),goal=start+track.length;
 let seconds=0,minSpeed=Infinity,maxSpeed=0;
 for(;seconds<480&&car.distance<goal;seconds+=dt){
  engine.step(car,driver.input(car,dt).throttle,dt);
  if(seconds>2){minSpeed=Math.min(minSpeed,car.speed);maxSpeed=Math.max(maxSpeed,car.speed);}
 }
 return {completed:car.distance>=goal,seconds:+seconds.toFixed(3),crashes:car.crashes,minSpeed:+minSpeed.toFixed(3),maxSpeed:+maxSpeed.toFixed(3)};
}
const development=[0,4,9].map(world=>{
 const id=raceId(world,1),kit=campaignKit(MEETINGS[id]);
 return {world,course:id,kit,stock:lap(id,{}),developed:lap(id,kit)};
});
const circuits=TECHNICAL_COURSE_IDS.map(id=>({id,name:TECHNICAL_COURSES[id].name,lap:lap(id,{motor:12,grip:12,brake:12,brush:8,gearing:8,diffuser:8})}));
const report={version:'40.0.0',method:'Deterministic solo one-lap driving at 120 Hz, same GT chassis and AI pace .96; no traffic or weather. This isolates hardware and circuit traversability, not guaranteed human results.',development,circuits};
await fs.writeFile(new URL('../docs/progression40.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(circuits.some(c=>!c.lap.completed))process.exitCode=1;
