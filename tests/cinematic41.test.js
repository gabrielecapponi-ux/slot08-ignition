import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {PhysicsEngine} from '../src/physics/engine.js';
import {createCar} from '../src/physics/car.js';
import {createTrack} from '../src/track/catalog.js';
import {collideBarriers} from '../src/physics/barriers.js';
import {impactContact,fragmentFlight,debrisOrigin} from '../src/render/impact-response.js';
import {appendImpactChips} from '../src/render/impact-canvas.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {ImpactEffects}=await import('../src/render/impact.js');
const {SkidEffects,tyreWetness}=await import('../src/render/skid-effects.js');
const {TyreParticles}=await import('../src/render/tyre-particles.js');

const contact=(material='road',part='underbody',speed=2)=>({serial:1,x:0,y:0,z:.02,floorZ:0,speed,material,part});

test('real recovery contacts identify deck, terrain and exposed part without changing forces',()=>{
 const track=createTrack(0),engine=new PhysicsEngine(track);
 for(const [material,roll,part] of [['road',0,'rubber'],['road',Math.PI/2,'underbody'],['road',Math.PI,'body'],['earth',Math.PI/2,'underbody']]){
  const car=createCar({lane:0,start:1});car.pose=track.pose(1,0);engine.derail(car,car.pose);
  const c=car.crash;Object.assign(c,{z:1,vx:0,vy:0,vz:-1,roll,rollSpeed:0,spin:0});
  if(material==='earth'){c.x=track.bounds.maxX+20;c.y=track.bounds.maxY+20;}
  assert.equal(c.lastContact,undefined);
  for(let n=0;n<240&&!c.contacts;n++)engine.step(car,0,1/120);
  assert.equal(c.lastContact.material,material);assert.equal(c.lastContact.part,part);
  assert.equal(c.lastContact.serial,c.contacts);assert.ok(c.lastContact.speed>.28);assert.ok(c.vz>0);
  assert.ok(c.z>=c.lastContact.floorZ);
 }
});

test('guardrail metadata measures incoming normal speed and separates plastic from exposed chassis',()=>{
 for(const [roll,part] of [[0,'body'],[Math.PI/2,'underbody']]){
  const c={x:.02,y:.39,z:.09,vx:1,vy:3,vz:0,spin:8,rollSpeed:5,roll};
  assert.ok(collideBarriers(c,{x:0,y:.30,z:.09},[{x:0,y:0,z:0,tx:1,ty:0,nx:0,ny:1,bank:0}]));
  assert.equal(c.lastContact.speed,3);assert.equal(c.lastContact.material,'metal');assert.equal(c.lastContact.part,part);
  assert.equal(impactContact({crash:c}).sparks,part==='underbody');
 }
});

test('metal sparks require a real new chassis contact; air, plastic, rubber and earth never spark',()=>{
 assert.equal(impactContact({crash:{contacts:0}}),null);
 for(const [material,part,allowed] of [['road','underbody',true],['metal','underbody',true],['metal','body',false],['road','rubber',false],['earth','underbody',false]]){
  const c={contacts:1,lastContact:contact(material,part)};
  assert.equal(impactContact({crash:c}).sparks,allowed);assert.equal(impactContact({crash:c},1),null);
 }
 assert.equal(impactContact({crash:{contacts:1,vx:3}}).sparks,false,'unknown legacy contacts cannot imply metal');
});

test('impact pause and reduced-motion transitions do not replay a past burst or mutate GPU data',()=>{
 const load=THREE.TextureLoader.prototype.load;THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
 const scene=new THREE.Scene(),fx=new ImpactEffects(scene);
 try{
  const car={recoverIn:3,color:'#ff5000',crash:{x:0,y:0,z:.02,angle:0,contacts:1,lastContact:contact()}};
  fx.update([car],true);car.recoverIn=2.88;fx.update([car],true);
  const e=fx.emitters[0],version=e.chips.instanceMatrix.version,points=e.mesh.geometry.attributes.position.version;
  fx.update([car],true);assert.equal(e.chips.instanceMatrix.version,version);assert.equal(e.mesh.geometry.attributes.position.version,points);
  fx.update([car],false);car.recoverIn=2.8;fx.update([car],true);
  assert.equal(e.mesh.visible,false);assert.equal(e.chips.visible,false);
  car.crash.contacts=2;car.crash.lastContact={...contact(),serial:2};fx.update([car],true);assert.ok(e.mesh.visible);
  fx.reset();assert.ok(fx.emitters.every(e=>!e.mesh.visible&&!e.chips.visible));
 }finally{fx.destroy();THREE.TextureLoader.prototype.load=load;}
 assert.equal(scene.children.length,0);
});

test('fragments rotate, land above the actual floor and share bounded behavior with Canvas2D',()=>{
 const car={recoverIn:3,color:'#ff5000',crash:{x:0,y:0,z:.2,angle:0,contacts:0}};
 const project=(x,y,z)=>({x,y,z,depth:y});let shapes=[];
 appendImpactChips(shapes,car,project);assert.equal(shapes.length,0);
 car.crash.contacts=1;car.crash.lastContact={...contact('metal','body',3),z:.2};
 appendImpactChips(shapes,car,project);assert.ok(shapes.length>0&&shapes.length<=7);
 const origin=debrisOrigin(impactContact(car),car.crash,0,car.color);
 for(let i=0;i<7;i++)for(let age=0;age<.96;age+=1/120){
  const p=fragmentFlight(i,age,origin,{});assert.ok(p.y>=0&&Number.isFinite(p.rotation));
 }
 const at0=fragmentFlight(0,0,origin,{}),at1=fragmentFlight(0,.1,origin,{});assert.equal(at0.y,.2);assert.notEqual(at1.rotation,at0.rotation);
 car.recoverIn=2;shapes=[];appendImpactChips(shapes,car,project);assert.equal(shapes.length,0);
});

test('tyre spray follows accumulated water, stays bounded and does not appear on dry ice/oil',()=>{
 const fx=new SkidEffects(new THREE.Scene()),camera=new THREE.PerspectiveCamera();let wetness=0,depth=0;
 const track={length:20,conditions:[],rainWater:{wetnessAt:()=>wetness,depthAt:()=>depth}};
 const car={id:'player',state:'slotted',speed:3,skid:0,lane:0,distance:1,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
 fx.update([car],1/60,camera,true,false,track);assert.equal(fx.spray.cursor,0,'rain cannot create instant water before accumulation');
 for(const type of ['ice','oil']){track.conditions=[{type,start:0,length:4,lane:0}];assert.equal(tyreWetness(track,car,true),0);}
 wetness=.8;depth=2;for(let frame=0;frame<100;frame++){car.pose.x+=.1;fx.update([car],1/60,camera,true,false,track);}
 assert.ok(fx.spray.cursor>80);assert.equal(fx.spray.pool.length,80);assert.ok(fx.spray.mesh.instanceMatrix.array.every(Number.isFinite));
 const matrix=Array.from(fx.spray.mesh.instanceMatrix.array),clock=fx.clock;fx.update([car],0,camera,true,false,track);
 assert.deepEqual(Array.from(fx.spray.mesh.instanceMatrix.array),matrix);assert.equal(fx.clock,clock);
 fx.update([car],1/60,camera,true,true,track);assert.equal(fx.spray.mesh.visible,false);assert.ok(fx.spray.pool.every(p=>!p.life));
 fx.reset();assert.equal(fx.spray.cursor,0);fx.destroy();
});

test('ballistic tyre particles agree at 30/60/120Hz and scrub kick occurs only at actual slip onset',()=>{
 const positions=[];
 for(const hz of [30,60,120]){
  const fx=new TyreParticles(new THREE.Scene(),null);fx.emit(0,.1,0,.4,.8,.2,.6);
  for(let n=0;n<hz*.1;n++)fx.update(1/hz,null);
  const matrix=new THREE.Matrix4();fx.mesh.getMatrixAt(0,matrix);positions.push(matrix.elements.slice(12,15));fx.destroy();
 }
 for(const p of positions)for(let k=0;k<3;k++)assert.ok(Math.abs(p[k]-positions[0][k])<1e-6);
 const fx=new SkidEffects(new THREE.Scene()),camera=new THREE.PerspectiveCamera(),car={id:'p',state:'slotted',speed:3,skid:0,driftAngle:0,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
 fx.update([car],1/60,camera);assert.equal(fx.spray.cursor,0);
 car.skid=.4;car.driftAngle=.2;car.pose.x=.1;fx.update([car],1/60,camera);assert.equal(fx.spray.cursor,2);
 car.pose.x=.2;fx.update([car],1/60,camera);assert.equal(fx.spray.cursor,2);fx.destroy();
});
