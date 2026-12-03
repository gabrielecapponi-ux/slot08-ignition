// CPU-only replay: node scripts/simulate-racecraft43.mjs > /tmp/racecraft43.json
// Baseline driver/planner come from v42. Both use the current course geometry,
// physical engine and hardware; this comparison isolates driving decisions.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createTrack} from '../src/track/catalog.js';
import {MEETINGS} from '../src/game/tour.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {carSetup,DIFFICULTIES} from '../src/game/setup.js';
import {RaceSession} from '../src/game/session.js';
import {AIDriver as Current} from '../src/ai/driver.js';

const baseline='5829743',root=fileURLToPath(new URL('../',import.meta.url));
const temporary=mkdtempSync(join(tmpdir(),'slot08-racecraft43-'));
const dt=1/120,seeds=[11,88],kit={motor:10,grip:8,brake:8,brush:5,gearing:6,diffuser:5};
function legacySource(path){
  const source=execFileSync('git',['show',baseline+':'+path],{cwd:root,encoding:'utf8'});
  return source.replace(/from (['"])(\.[^'"]+)\1/g,(match,quote,relative)=>{
    const url=relative==='./line-planner.js'?pathToFileURL(join(temporary,'line-planner.mjs')):new URL(relative,pathToFileURL(join(root,path)));
    return 'from '+quote+url.href+quote;
  });
}
try{
  writeFileSync(join(temporary,'line-planner.mjs'),legacySource('src/ai/line-planner.js'));
  writeFileSync(join(temporary,'driver.mjs'),legacySource('src/ai/driver.js'));
  const {AIDriver:Legacy}=await import(pathToFileURL(join(temporary,'driver.mjs')));
  const isolated=[],traffic=[];
  for(const variant of [52,58,62,67,68,26])for(const difficulty of ['club','pro'])for(const seed of seeds){
    const track=createTrack(MEETINGS[variant].level,{variant,lanes:4});track.conditions=[];track.weather='dry';
    const standard=DIFFICULTIES[difficulty];
    for(const [name,Driver]of [['before',Legacy],['after',Current]]){
      const car=createCar({lane:1,setup:carSetup(difficulty)});car.pose=track.pose(car.distance,car.lane);
      const physics=new PhysicsEngine(track),driver=new Driver(track,standard.pace+.032,{reaction:standard.reaction*.78,errorRate:standard.errorRate*.55,seed,tactical:true,racecraft:1});
      let time=0;
      for(;time<420&&car.distance<3*track.length+.08;time+=dt){
        const input=driver.input(car,dt,[]);
        if(input.switchLane)car.switchQueued=!car.switchQueued;
        if(car.switchQueued&&physics.changeLane(car))car.switchQueued=false;
        physics.step(car,input.throttle,dt);
      }
      isolated.push({variant,difficulty,seed,name,seconds:+time.toFixed(3),crashes:car.crashes,complete:car.distance>=3*track.length+.08});
    }
  }
  for(const round of [0,52,67])for(const seed of seeds)for(const style of ['assist-stock','clean-stock','clean-tuned'])for(const version of ['before','after']){
    const session=new RaceSession({seed});session.clubRound=round;session.difficulty='club';session.weatherChoice='dry';
    session.assisted=style.startsWith('assist');session.upgrades=style.endsWith('tuned')?kit:{};session.reset('campaign');
    if(version==='before')for(const [id,driver]of session.drivers){
      const rivalSeed=id==='ai-1'?seed+session.raceNumber*7919:id==='ai-2'?seed+session.raceNumber*3571+17:id==='ai-3'?seed+session.raceNumber*2357:seed+session.raceNumber*179+Number(id.slice(3));
      session.drivers.set(id,new Legacy(session.track,driver.pace,{reaction:driver.reaction,errorRate:driver.errorRate,seed:rivalSeed,tactical:true}));
    }
    const player=new Legacy(session.track,.98);session.status='running';
    for(let i=0;i<120*450&&session.status!=='finished';i++)session.update(dt,session.assisted?{throttle:1}:player.input(session.player,dt,session.cars));
    const bots=session.cars.slice(1),order=session.standings();
    traffic.push({round,seed,style,version,seconds:+session.elapsed.toFixed(3),rank:order.indexOf(session.player)+1,crashes:session.player.crashes,botCrashes:bots.reduce((sum,car)=>sum+car.crashes,0),leader:order[0].id,botBestFinished:Math.min(...bots.map(car=>car.finishedAt??Infinity)),complete:session.status==='finished',rivalKits:bots.map(car=>car.gridKit)});
  }
  console.log(JSON.stringify({baseline,fixedStep:dt,seeds,weather:'dry',kit,isolated,traffic},null,2));
}finally{rmSync(temporary,{recursive:true,force:true});}
