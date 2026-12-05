const root=process.cwd();const {createTrack}=await import(root+'/src/track/catalog.js'),{MEETINGS}=await import(root+'/src/game/tour.js');
const {createCar}=await import(root+'/src/physics/car.js'),{PhysicsEngine}=await import(root+'/src/physics/engine.js'),{carSetup}=await import(root+'/src/game/setup.js'),{AIDriver}=await import(root+'/src/ai/driver.js');
const {UPGRADE_PRICES}=await import(root+'/src/game/workshop.js');
const kits={stock:{},balanced:{motor:14,grip:14,brake:13,brush:5,gearing:6,diffuser:5},power:{motor:20,grip:2,brake:1,brush:10,gearing:10,diffuser:2}};
const tracks=['club0','club52','club67','playroom','garden','seaside','orbital','underwater'],rows=[];
for(const course of tracks)for(const [kit,upgrades]of Object.entries(kits))for(const style of ['precise','late']){
 const variant=course.startsWith('club')?Number(course.slice(4)):-1,t=createTrack(variant>=0?MEETINGS[variant].level:0,{lanes:4,variant,playground:variant<0?course:null});t.conditions=[];t.weather='dry';
 const c=createCar({setup:carSetup('club',upgrades),lane:1}),engine=new PhysicsEngine(t),d=new AIDriver(t,style==='precise'?.99:1.10,{reaction:style==='precise'?.05:.18,seed:46});c.pose=t.pose(c.distance,c.lane);
 let elapsed=0,drift=0,slide=0;
 for(;elapsed<420&&c.distance<t.length*3+.08;elapsed+=1/120){engine.step(c,d.input(c,1/120).throttle,1/120);drift=Math.max(drift,Math.abs(c.driftAngle));if(c.skid>.18)slide+=1/120;}
 rows.push({course,kit,style,seconds:+elapsed.toFixed(3),crashes:c.crashes,maxDriftDegrees:+(drift*180/Math.PI).toFixed(2),slideSeconds:+slide.toFixed(2),complete:c.distance>=3*t.length+.08});
}
const costs=Object.fromEntries(Object.entries(kits).map(([name,kit])=>[name,Object.values(kit).reduce((sum,level)=>sum+UPGRADE_PRICES.slice(0,level).reduce((a,b)=>a+b,0),0)]));
console.log(JSON.stringify({method:'Eight dry tracks, three laps, isolated cars, Club, fixed 120Hz, same AI policy for all hardware; precise pace .99/reaction .05, late pace1.10/reaction .18, seed46, no random error. This measures mechanical margins, not race placement against traffic.',kits,costs,rows},null,2));
