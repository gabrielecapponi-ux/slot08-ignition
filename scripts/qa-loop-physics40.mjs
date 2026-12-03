import {createTrack} from '../src/track/catalog.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {carSetup} from '../src/game/setup.js';
import {writeFileSync} from 'node:fs';
const result=[];
for(const mode of ['masone','riviera'])for(const upgrades of [{},{motor:10,brush:10,gearing:10}])for(const throttle of [1,.75]){
 const track=createTrack(0,{stunt:mode,lanes:4}),zone=track.base.loopZone,setup=carSetup('club',upgrades),car=createCar({lane:0,start:zone.start-2,setup});car.pose=track.pose(car.distance,0);car.speed=3;car.throttle=throttle;const engine=new PhysicsEngine(track);const samples=[];let enteredAt=null,leftAt=null;
 for(let tick=0;tick<120*30;tick++){
  const time=tick/120;if(car.distance>=zone.start&&enteredAt===null)enteredAt=time;
  if(car.distance>=zone.end){leftAt=time;break;}
  engine.step(car,throttle,1/120);if(tick%12===0)samples.push({time,distance:car.distance,speed:car.speed,pitch:car.pose.pitch,metric:car.pose.metric,skid:car.skid,gripRatio:car.gripRatio,state:car.state});
 }
 const inZone=samples.filter(s=>s.distance>=zone.start&&s.distance<=zone.end);result.push({mode,upgrades,throttle,zone,entrySpeed:inZone[0]?.speed,minSpeed:Math.min(...inZone.map(s=>s.speed)),maxSpeed:Math.max(...inZone.map(s=>s.speed)),exitSpeed:car.speed,secondsInZone:leftAt===null?null:leftAt-enteredAt,crashes:car.crashes,maxSkid:Math.max(...inZone.map(s=>s.skid)),samples});
}
writeFileSync(new URL('../docs/loops40-physics.json',import.meta.url),JSON.stringify({environment:{stepHz:120,samplingHz:10,initialSpeed:3,startBeforeZoneMetres:2,difficulty:'club',hazards:false,note:'Pure physics, no render or cinematic time scale. Reported speed extrema sampled at 10 Hz.'},runs:result},null,2)+'\n');console.log(JSON.stringify(result.map(({samples,...summary})=>summary),null,2));
