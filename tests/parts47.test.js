import test from 'node:test';
import assert from 'node:assert/strict';
import {carSetup} from '../src/game/setup.js';
import {applyParts,describePart,partMultipliers,functionalPartKey} from '../src/game/part-effects.js';
import {PARTS,UPGRADE_LIMIT,hardwareName,effectiveParts} from '../src/game/workshop.js';
import {RaceSession} from '../src/game/session.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';
import {Profile} from '../src/game/profile.js';
const KEYS=['motor','grip','brake','brush','gearing','diffuser'];
const road=curvature=>({length:100,weather:'dry',conditions:[],pose:d=>({s:d,x:d,y:0,z:0,tx:1,ty:0,nx:0,ny:1,angle:0,metric:1,curvature})});
function probe(key,level){
 const c=createCar({setup:carSetup('club',{[key]:level}),start:0}),engine=new PhysicsEngine(road(key==='grip'?.55:0));
 if(key==='grip'){c.speed=2.6;c.throttle=.7;engine.step(c,.7,1/120);return 1/c.gripRatio;}
 if(key==='brake'){c.speed=4;c.throttle=1;for(let n=0;n<600&&c.speed>.1;n++)engine.step(c,0,1/120);assert.ok(c.speed<=.1);return -c.distance;}
 for(let n=0;n<240;n++)engine.step(c,1,1/120);
 return c.distance;
}
const runningGear=car=>({grip:car.maxGrip,drive:car.setup.motorForce,drag:car.setup.aerodynamicDrag,speed:car.setup.maxSpeed,brake:car.setup.engineBrake});
const installed=appearance=>{const car=createCar({setup:carSetup()});car.appearance=appearance;applyParts(car);return runningGear(car);};

test('all 180 paid mechanical increments change actual acceleration, corner margin or braking, with no dead levels',()=>{
 let count=0;
 for(const key of KEYS){
  let previous=probe(key,0);
  for(let level=1;level<=UPGRADE_LIMIT;level++){
   const next=probe(key,level);assert.ok(next>previous+1e-8,key+'/'+level+' has a measurable physical effect');previous=next;count++;
   assert.ok(hardwareName(key,level)&&!hardwareName(key,level).includes('undefined'));
  }
 }
 assert.equal(count,180);assert.equal(KEYS.length*(UPGRADE_LIMIT+1),186);
});

test('the 60 exterior purchases have accurate categories: 50 functional variants and ten explicitly visual lights',()=>{
 const base=installed({});let functional=0,visual=0;
 const changes={wheels:['grip'],wing:['grip','drag'],hood:['drive'],aero:['drag'],exhaust:['speed'],lights:[]};
 for(const key of Object.keys(PARTS)){
  let previous=base;
  for(let level=1;level<PARTS[key].names.length;level++){
   const actual=installed({[key]:level});
   for(const stat of Object.keys(base)){
    if(changes[key].includes(stat))assert.notEqual(actual[stat],previous[stat],key+'/'+level+'/'+stat);
    else assert.equal(actual[stat],base[stat],key+'/'+level+' cannot silently alter '+stat);
   }
   if(key==='lights'){assert.match(describePart(key,level),/nessun effetto/);visual++;}
   else{assert.match(describePart(key,level),/%/);functional++;}
   previous=actual;
  }
 }
 assert.equal(functional,50);assert.equal(visual,10);
 const high=partMultipliers({wheels:10,wing:10,hood:10,aero:10,exhaust:10,lights:10});
 assert.ok(Math.abs(high.grip-1.11)<1e-12);assert.ok(Math.abs(high.drag-.97)<1e-12);assert.equal(high.drive,1.025);assert.equal(high.speed,1.02);
 assert.match(describePart('wing',10),/tenuta \+6%.*resistenza all’aria \+3%/);
 assert.match(describePart('aero',10),/−6%/);assert.match(describePart('exhaust',10),/regime massimo \+2%/);
});

test('automatic appearance follows real mechanics without a second hidden bonus; manual parts remain functional',()=>{
 for(const level of [0,1,6,15,30]){
  const upgrades=Object.fromEntries(KEYS.map(key=>[key,level])),car=createCar({setup:carSetup('club',upgrades)});car.upgrades=upgrades;car.appearance={};
  const before=runningGear(car);applyParts(car);assert.deepEqual(runningGear(car),before);
  const look=effectiveParts(car);if(level)for(const key of ['wheels','hood','aero','exhaust'])assert.ok(look[key]>0);
 }
 for(const key of ['wheels','hood','aero','exhaust'])assert.match(describePart(key,0),/nessun bonus esterno aggiuntivo/);
 assert.deepEqual(partMultipliers({hood:2.9}),partMultipliers({hood:2}),'description and application use the same validated integer level');
 assert.equal(functionalPartKey({lights:10,paint:'#ff300a'}),functionalPartKey({}));
});

test('every selected functional category survives purchase/reload and reaches the live race setup',()=>{
 let saved;const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value;}};
 const p=new Profile(storage);p.data.credits=10000;
 for(const key of Object.keys(PARTS))assert.equal(p.equip(key,10),true);
 const restored=new Profile(storage),s=new RaceSession();s.configure({upgrades:restored.data.upgrades,appearance:restored.data.appearance});
 assert.deepEqual(runningGear(s.player),installed(restored.data.appearance));
 for(const other of s.cars.slice(1))assert.deepEqual(runningGear(other),runningGear(s.player),'quick race opponents get the same selected hardware');
});

test('records separate every functional exterior and active tuning while cosmetic-only changes remain equivalent',()=>{
 const s=new RaceSession(),keys=new Set();s.configure({upgrades:{motor:20},appearance:{}});const base=s.recordKey;
 assert.match(base,/physics51:.*:parts47:/);keys.add(base);
 for(const key of ['wheels','wing','hood','aero','exhaust']){s.configure({appearance:{[key]:1}});assert.notEqual(s.recordKey,base,key);keys.add(s.recordKey);}
 assert.equal(keys.size,6);
 s.configure({appearance:{lights:10,paint:'#ff300a',decal:6,glass:'#486881',seat:'#a83232'}});assert.equal(s.recordKey,base);
 s.tuning='sprint';s.reset();assert.notEqual(s.recordKey,base);const sprint=s.recordKey;
 s.tuning='endurance';s.reset();assert.notEqual(s.recordKey,sprint);
 s.configure({upgrades:{motor:19}});const dormant=s.recordKey;s.tuning='balanced';s.reset();assert.equal(s.recordKey,dormant,'locked tuning has no effect and cannot split records');
 const p=new Profile({getItem:()=>JSON.stringify({season:14,progressionRevision:46,records:{'physics46:club14:legacy':27}})});
 assert.equal(p.data.records['physics46:club14:legacy'],27);
});
