import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {crashPose} from '../src/render/race-pose.js';
import {smokeOpacity,smokePixels} from '../src/render/smoke-profile.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {SkidEffects}=await import('../src/render/skid-effects.js');
const {ImpactEffects}=await import('../src/render/impact.js');

test('smoke density feathers the full silhouette and fades before a particle expires',()=>{
 const pixels=smokePixels(64),at=(x,y)=>pixels[(y*64+x)*4+3];
 for(let k=0;k<64;k++)for(const alpha of [at(k,0),at(k,63),at(0,k),at(63,k)])assert.ok(alpha<3,'no square sprite outline');
 assert.ok(at(32,32)>100);
 assert.equal(smokeOpacity(0,1.2),0);assert.equal(smokeOpacity(1.2,1.2),0);
 const a=smokeOpacity(.2,1.2),b=smokeOpacity(.6,1.2),c=smokeOpacity(1,1.2);
 assert.ok(a>b&&b>c&&c>0);
});

test('pooled smoke expands, dissolves, pauses and releases every GPU resource',()=>{
 const scene=new THREE.Scene(),fx=new SkidEffects(scene),camera=new THREE.PerspectiveCamera();
 const geometry=fx.smoke.geometry,color=fx.smoke.instanceColor,opacity=fx.opacity;
 const car={id:'player',state:'slotted',speed:2,skid:.8,driftAngle:.2,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
 const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),position=new THREE.Vector3(),q=new THREE.Quaternion();
 fx.update([car],1/60,camera);
 assert.ok(fx.puffCursor>0);assert.ok(color&&opacity);
 fx.smoke.getMatrixAt(0,matrix);matrix.decompose(position,q,scale);const initial=scale.y;
 const data=Array.from(fx.smoke.instanceMatrix.array),alphas=Array.from(opacity.array),clock=fx.clock;
 fx.update([car],0,camera);assert.deepEqual(Array.from(fx.smoke.instanceMatrix.array),data);assert.deepEqual(Array.from(opacity.array),alphas);assert.equal(fx.clock,clock);
 for(let i=0;i<30;i++)fx.update([],1/60,camera);
 fx.smoke.getMatrixAt(0,matrix);matrix.decompose(position,q,scale);assert.ok(scale.y>initial);assert.ok(position.y>.095);
 for(let i=0;i<60;i++)fx.update([],1/60,camera);
 assert.ok(opacity.array.every(a=>a===0));assert.ok(fx.puffs.every(p=>p.life===0));
 assert.equal(fx.smoke.geometry,geometry);assert.equal(fx.smoke.instanceColor,color);assert.equal(fx.opacity,opacity);
 fx.reset();car.pose.x=.2;fx.update([car],1/60,camera);fx.update([car],1/60,camera,false,true);
 assert.equal(fx.smoke.visible,false);assert.ok(opacity.array.every(a=>a===0));
 let disposed=0;for(const resource of [fx.smokeTexture,fx.smoke.geometry,fx.smoke.material,fx.ink.geometry,fx.ink.material,fx.spray.mesh.geometry,fx.spray.mesh.material])resource.addEventListener('dispose',()=>disposed++);
 fx.destroy();assert.equal(scene.children.length,0);assert.equal(disposed,7);
});

test('dust is emitted once at contact; eight-car smoke stays within its fixed pool',()=>{
 const scene=new THREE.Scene(),fx=new SkidEffects(scene),camera=new THREE.PerspectiveCamera();
 const car={id:'player',state:'derailed',crash:{x:1,y:2,z:.1,angle:0,contacts:0}};
 fx.update([car],1/60,camera);assert.equal(fx.puffCursor,0);
 car.crash.contacts=1;car.crash.lastContact={serial:1,x:1,y:2,z:0,speed:2.5,material:'earth',part:'body'};fx.update([car],1/60,camera);assert.equal(fx.puffCursor,5);
 fx.update([car],1/60,camera);assert.equal(fx.puffCursor,5);
 const cars=Array.from({length:8},(_,id)=>({id,state:'slotted',speed:3,skid:1,pose:{x:0,y:id*.1,z:0,angle:0,tx:1,ty:0}}));
 for(let frame=0;frame<240;frame++){for(const c of cars)c.pose.x=frame*.05;fx.update(cars,1/60,camera);}
 assert.equal(fx.smoke.count,128);assert.equal(fx.puffs.length,128);assert.ok(fx.puffCursor>128);
 assert.ok(fx.smoke.instanceMatrix.array.every(Number.isFinite));assert.ok(fx.opacity.array.every(a=>a>=0&&a<.62));
 fx.destroy();
});

test('impact colors are warmed before the first crash and skid rubber does not spark',()=>{
 const load=THREE.TextureLoader.prototype.load;THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
 const fx=new ImpactEffects(new THREE.Scene());
 try{
  assert.ok(fx.emitters.every(e=>e.chips.instanceColor));
  fx.update([{state:'slotted',skid:1,distance:.2,pose:{x:0,y:0,z:0,tx:1,ty:0,nx:0,ny:1}}],true);
  assert.ok(fx.emitters.every(e=>!e.mesh.visible));
  const car={recoverIn:3,crash:{x:0,y:0,z:.1,angle:0,contacts:1,lastContact:{serial:1,x:0,y:0,z:.1,speed:2,material:'metal',part:'underbody'}}};
  fx.update([car],true);const before=fx.emitters[0].lines.material.opacity;
  car.recoverIn=2.8;fx.update([car],true);assert.ok(fx.emitters[0].lines.material.opacity<before);
 }finally{fx.destroy();THREE.TextureLoader.prototype.load=load;}
});

test('crash interpolation preserves the physical path, full tumble direction and respawn discontinuity',()=>{
 const car={state:'derailed',previousState:'derailed',previousCrash:{x:1,y:2,z:.4,angle:Math.PI-.02,roll:6.25},crash:{x:1.04,y:2.02,z:.42,angle:-Math.PI+.02,roll:6.35,launchAngle:.3,contacts:1}};
 const snapshot=JSON.stringify(car),target={};
 assert.equal(crashPose(car,.5,target),target);assert.equal(target.x,1.02);assert.ok(Math.abs(target.z-.41)<1e-12);assert.equal(target.roll,6.3);assert.ok(Math.abs(target.angle-Math.PI)<1e-10);
 assert.equal(JSON.stringify(car),snapshot);
 for(let i=0;i<=100;i++){const p=crashPose(car,i/100);assert.ok(p.z>=.4&&p.z<=.42);assert.ok(p.roll>=6.25&&p.roll<=6.35);}
 car.previousState='slotted';assert.equal(crashPose(car,0).x,car.crash.x);
 car.previousState='derailed';car.crash.x=9;assert.equal(crashPose(car,.5).x,9);
 car.crash=null;assert.equal(crashPose(car,.5),null);
});

test('rubber marks overlap at the existing spacing, survive pause and clear without new geometry',()=>{
 const scene=new THREE.Scene(),fx=new SkidEffects(scene),camera=new THREE.PerspectiveCamera();
 const geometry=fx.ink.geometry,material=fx.ink.material;
 assert.equal(fx.ink.count,320);assert.equal(material.map,null);assert.ok(material.opacity<.5);
 const shader={vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader};
 material.onBeforeCompile(shader);
 assert.ok(shader.vertexShader.includes('vTyreUv = uv;'));
 assert.ok(shader.fragmentShader.includes('diffuseColor.a *= smoothstep'));
 const car={id:'player',state:'slotted',speed:2,skid:.15,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
 fx.update([car],1/60,camera);car.pose.x=.056;fx.update([car],1/60,camera);
 assert.equal(fx.cursor,4);
 const first=fx.marks[0],next=fx.marks[2];
 assert.ok(Math.hypot(next.x-first.x,next.z-first.z)<geometry.parameters.width);
 const matrices=Array.from(fx.ink.instanceMatrix.array);fx.update([car],0,camera);
 assert.deepEqual(Array.from(fx.ink.instanceMatrix.array),matrices);
 for(let frame=0;frame<13*60;frame++)fx.update([],1/60,camera);
 assert.ok(fx.marks.every(mark=>mark.life===0));
 assert.equal(fx.ink.geometry,geometry);assert.equal(fx.ink.material,material);fx.destroy();
});


test('dry tyre smoke has double the density with the same soft profile and bounded pool',()=>{
 const fx=new SkidEffects(new THREE.Scene());
 for(const strength of [.2,.5,1]){
  fx.puff(0,.1,0,0,0,strength);
  const p=fx.puffs[fx.puffCursor-1];assert.ok(Math.abs(p.density-2*(.22+strength*.14))<1e-12);
  assert.ok(p.density*smokeOpacity(.2,p.duration)<.55);
 }
 assert.equal(fx.puffs.length,128);fx.destroy();
});


test('wet spray follows a real puddle and its lane even when the circuit is otherwise dry',()=>{
 const fx=new SkidEffects(new THREE.Scene()),camera=new THREE.PerspectiveCamera();
 const track={length:20,conditions:[{type:'water',start:3,length:1,lane:1}]};
 const car={id:'player',state:'slotted',speed:2,skid:0,lane:0,distance:3.3,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
 fx.update([car],1/30,camera,false,false,track);assert.equal(fx.puffCursor,0);
 car.lane=1;fx.update([car],1/30,camera,false,false,track);assert.ok(fx.puffCursor>0);assert.equal(fx.marks.filter(m=>m.life).length,0);
 const count=fx.puffCursor;car.distance=4.2;car.pose.x=.3;fx.update([car],.1,camera,false,false,track);assert.equal(fx.puffCursor,count);
 fx.destroy();
});
