import {satin63} from '../game/paints63.js';
import * as THREE from 'three';
import {smokePixels} from './smoke-profile.js';
import {tyreEmissionProfile} from './smoke-profile.js';
import {crate61,cratePhoto61} from './solid61.js';
import {CHAOS} from '../game/chaos54.js';

const SMOKE=210,INK=1500,SPARKS=260,PARTS=72,BLOCKS=16;
export const HAVOC54=Object.freeze({smoke:SMOKE,ink:INK,sparks:SPARKS,parts:PARTS});
const BLOCK_COLOURS=['#ff3b30','#ffcc00','#2f7bff','#35c759','#ff7a1a'];
/** Everything violent the eye must see: tyre smoke, rubber left on the road,
 * sparks, torn body parts, falling blocks and the giant marble. Pools only:
 * nothing is allocated during a race and no result depends on it. */
export class Havoc54{
 constructor(scene,{mobile=false}={}){
  this.scene=scene;this.mobile=mobile;this.dummy=new THREE.Object3D();this.color=new THREE.Color();this.turn=new THREE.Quaternion();this.axis=new THREE.Vector3(0,0,1);this.seed=1;this.cars=null;this.state=new Map();
  this.map=new THREE.DataTexture(smokePixels(),128,128);this.map.generateMipmaps=true;this.map.minFilter=THREE.LinearMipmapLinearFilter;this.map.magFilter=THREE.LinearFilter;this.map.needsUpdate=true;
  const plane=new THREE.PlaneGeometry(2,2);this.fade=new THREE.InstancedBufferAttribute(new Float32Array(SMOKE),1).setUsage(THREE.DynamicDrawUsage);plane.setAttribute('fade54',this.fade);
  const cloud=new THREE.MeshBasicMaterial({map:this.map,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  cloud.onBeforeCompile=shader=>{shader.vertexShader='attribute float fade54;varying float vFade54;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade54=fade54;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 lifted54=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+.28,-.06),1.);gl_Position.z=lifted54.z/lifted54.w*gl_Position.w;');shader.fragmentShader='varying float vFade54;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vFade54;');};cloud.customProgramCacheKey=()=>'havoc55-smoke';
  this.smoke=new THREE.InstancedMesh(plane,cloud,SMOKE);
  this.ink=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#07080b',transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),INK);
  this.parts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.38,metalness:.35}),PARTS);
  this.wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.031,.031,.024,16).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:'#15171b',roughness:.8}),12);
  this.blocks=new THREE.InstancedMesh(crate61().scale(2,2,2),new THREE.MeshStandardMaterial({name:'Blocco di legno verniciato 61',map:cratePhoto61('cassa-legno',true),normalMap:cratePhoto61('cassa-legno-n'),roughness:.5,metalness:.02}),BLOCKS);
  this.drops=new THREE.InstancedMesh(new THREE.RingGeometry(.72,1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff4a2f',transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide,fog:false}),BLOCKS);
  const lines=new THREE.BufferGeometry();lines.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SPARKS*6).fill(-50),3).setUsage(THREE.DynamicDrawUsage));
  this.sparks=new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:new THREE.Color(4.2,2.1,.75),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  this.marble=new THREE.Mesh(new THREE.SphereGeometry(CHAOS.ballRadius,40,26),new THREE.MeshPhysicalMaterial({map:this.marbleMap(),roughness:.08,metalness:.05,clearcoat:1,clearcoatRoughness:.05,emissive:'#1b3cff',emissiveIntensity:.25}));this.marble.castShadow=true;
  this.flash=new THREE.PointLight('#ffb066',0,4.5,1.6);
  for(const mesh of [this.smoke,this.ink,this.parts,this.wheels,this.blocks,this.drops]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<mesh.instanceMatrix.count;i++)mesh.setColorAt(i,this.color.set('#ffffff'));mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);}
  this.parts.castShadow=this.blocks.castShadow=true;this.sparks.frustumCulled=false;this.smoke.renderOrder=4;this.sparks.renderOrder=5;this.ink.renderOrder=1;
  this.meshes=[this.smoke,this.ink,this.parts,this.wheels,this.blocks,this.drops,this.sparks,this.marble];scene.add(...this.meshes,this.flash);
  this.puffs=Array.from({length:SMOKE},()=>({life:0}));this.marks=0;this.bits=Array.from({length:SPARKS},()=>({life:0}));this.debris=Array.from({length:PARTS+12},()=>({life:0}));
  this.names=['Fumo di gomme 54','Gomma sull’asfalto 54','Pezzi di carrozzeria 54','Ruote staccate 54','Blocchi 54','Avviso blocchi 54','Scintille 54','Biglia gigante 54'];this.meshes.forEach((m,i)=>{m.name=this.names[i];});
  this.reset();
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 marbleMap(){const w=128,h=64,data=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=x/w*Math.PI*2,b=y/h*Math.PI,s=Math.sin(a*3+Math.sin(b*4)*2.2+Math.cos(b*3)*1.5),k=4*(y*w+x),c=s>.35?[255,190,40]:s>-.1?[245,248,255]:[24,58,220];data.set([...c,255],k);}const t=new THREE.DataTexture(data,w,h);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t;}
 reset(){
  this.state.clear();this.puff=this.bit=this.piece=this.wheel=0;this.marks=0;this.glow=0;for(const p of [...this.puffs,...this.bits,...this.debris])p.life=0;this.fade.array.fill(0);this.fade.needsUpdate=true;
  this.dummy.position.set(0,-60,0);this.dummy.scale.setScalar(0);this.dummy.updateMatrix();for(const mesh of [this.smoke,this.ink,this.parts,this.wheels,this.blocks,this.drops]){for(let i=0;i<mesh.instanceMatrix.count;i++)mesh.setMatrixAt(i,this.dummy.matrix);mesh.instanceMatrix.needsUpdate=true;}
  this.blocks.count=this.drops.count=0;this.ink.count=0;this.marble.visible=false;this.flash.intensity=0;this.sparks.visible=false;
 }
 cloud(x,y,z,vx,vz,{size=.07,grow=.30,time=1.7,alpha=.5,lift=.16,tint='#c9d3ea'}={}){
  const i=this.puff++%SMOKE,p=this.puffs[i];Object.assign(p,{x,y,z,vx,vz,size,grow,life:time,time,alpha,lift,spin:(this.random()-.5)*1.1,turn:this.random()*6.3});this.smoke.setColorAt(i,this.color.set(tint));this.smoke.instanceColor.needsUpdate=true;
 }
 spray(x,y,z,heading,force,count){for(let n=0;n<count;n++){const p=this.bits[this.bit++%SPARKS],a=heading+(this.random()-.5)*2.6,v=force*(.35+this.random()*1.1);Object.assign(p,{x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:.5+this.random()*1.9*Math.min(1.4,force),life:.35+this.random()*.55});}this.glow=Math.max(this.glow,Math.min(1,count/36));this.flash.position.set(x,y+.16,z);}
 tear(car,x,y,z,heading,force,count){
  for(let n=0;n<count;n++){
   const wheel=n<1&&force>2.2,slot=wheel?PARTS+this.wheel++%12:this.piece++%PARTS,p=this.debris[slot],a=heading+(this.random()-.5)*2.4,v=force*(.25+this.random()*.55);
   Object.assign(p,{body:-1,x,y:y+.05,z,floor:y,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1.1+this.random()*1.7,life:7,rx:this.random()*6,ry:this.random()*6,sx:(this.random()-.5)*22,sy:(this.random()-.5)*16,w:.018+this.random()*.055,h:.004+this.random()*.008,d:.014+this.random()*.034});
   if(!wheel&&this.solid)p.body=this.solid.throwPiece(x,y+.05,z,[p.vx,p.vy,p.vz],()=>this.random());
   if(!wheel){this.parts.setColorAt(slot,this.color.set(n%3===2?'#1c2026':satin63(car.color||'#b7ff4a')));this.parts.instanceColor.needsUpdate=true;}
  }
 }
 event(e){
  if(!this.enabled)return;
  if(e.type==='smash'){const p=e.car.pose,a=p.angle??0;for(let i=0;i<7;i++)this.cloud(p.x+Math.cos(a)*.16,(p.z||0)+.12,p.y+Math.sin(a)*.16,Math.cos(a)*e.speed*.3+(this.random()-.5)*.9,Math.sin(a)*e.speed*.3+(this.random()-.5)*.9,{size:.07,grow:.34,time:1.1,alpha:.42,lift:.10,tint:'#c9b79a'});this.spray(p.x,(p.z||0)+.12,p.y,a,1.2,e.pushed?16:7);}
  if(e.type==='chaos-ball-end')for(let i=0;i<10;i++)this.cloud(e.x,e.z+.2,e.y,(this.random()-.5)*1.4,(this.random()-.5)*1.4,{size:.16,grow:.5,time:1.3,alpha:.5});
  if(e.type==='thud'){for(let i=0;i<4;i++)this.cloud(e.x,e.z-.04,e.y,(this.random()-.5)*.9,(this.random()-.5)*.9,{size:.06,grow:.26,time:.8,alpha:.34,lift:.06,tint:'#d8c8b0'});this.spray(e.x,e.z,e.y,this.random()*6,.7,6);}
  if(e.type==='contact'){const a=e.car.pose,b=e.other.pose;this.spray((a.x+b.x)/2,(a.z||0)+.12,(a.y+b.y)/2,a.angle??0,1+e.speed*.5,8+Math.round(Math.min(20,e.speed*8)));if(e.speed>1)this.tear(e.car,(a.x+b.x)/2,(a.z||0)+.08,(a.y+b.y)/2,a.angle??0,e.speed,3);}
  if(e.type==='obstacle-contact'||e.type==='chaos-hit'){const p=e.position??e.car.crash??e.car.pose;this.spray(p.x,(p.z||0)+.1,p.y,e.car.pose.angle??0,2,30);}
 }
 skid(car,dt,track){
  let s=this.state.get(car.id);if(!s)this.state.set(car.id,s={left:null,right:null,debt:0,contacts:0,crash:null});
  const p=car.pose,crash=car.crash;
  if(crash){
   if(s.crash!==crash){s.crash=crash;s.contacts=0;s.left=s.right=null;for(let i=0;i<6;i++)this.cloud(crash.x,crash.z,crash.y,crash.vx*.2+(this.random()-.5)*.8,crash.vy*.2+(this.random()-.5)*.8,{size:.09,grow:.30,time:1.5,alpha:.36});}
   const n=crash.contacts||0;if(n>s.contacts){const c=crash.lastContact,v=c?.speed??1.2,h=Math.atan2(crash.vy,crash.vx);s.contacts=n;this.spray(crash.x,crash.z,crash.y,h,.8+v*.8,Math.min(46,10+Math.round(v*13)));if(v>.7)this.tear(car,crash.x,crash.z-.05,crash.y,h,Math.max(1,v),n===1?9:4);if(v>.5)for(let i=0;i<2;i++)this.cloud(crash.x,crash.z,crash.y,(this.random()-.5)*.8,(this.random()-.5)*.8,{size:.07,grow:.26,time:1.1,alpha:.32,tint:'#b8b2ac'});}
   const sliding=Math.hypot(crash.vx,crash.vy);if(sliding>.7&&crash.z<(crash.lastContact?.floorZ??-9)+.20){s.debt+=dt*sliding*13;while(s.debt>1){s.debt--;this.spray(crash.x,crash.z-.05,crash.y,Math.atan2(crash.vy,crash.vx),sliding*.7,2);}}
   s.smoke=(s.smoke??0)+dt;if(s.smoke>.12){s.smoke=0;this.cloud(crash.x,crash.z+.05,crash.y,.05,.05,{size:.05,grow:.22,time:1.5,alpha:.34,lift:.34,tint:'#6d7079'});}
   return;
  }
  s.crash=null;
  if(car.state!=='slotted'||!p||car.airborne){s.left=s.right=null;return;}
  const profile=tyreEmissionProfile(track,car),slide=Math.max(0,Math.min(1,(Math.abs(car.driftAngle||0)-.045)/.34)),spin=car.speed<1.7&&car.throttle>.7&&car.speed>.05?1-car.speed/1.7:0,brake=car.throttle<.1&&car.speed>3.4?.22:0,power=Math.max(slide,spin*.9,brake);
  const angle=p.angle+(car.driftAngle||0),tx=Math.cos(angle),ty=Math.sin(angle),flat=!p.loopMetric&&!p.stuntRoll;
  if(car.smoking>0){s.smoke=(s.smoke??0)+dt;if(s.smoke>.05){s.smoke=0;this.cloud(p.x-tx*.12,(p.z||0)+.16,p.y-ty*.12,-tx*.2,-ty*.2,{size:.07,grow:.34,time:1.5,alpha:.62,lift:.34,tint:'#23262d'});}}
  if(power<.05||!flat){s.left=s.right=null;return;}
  for(const [key,side] of [['left',-1],['right',1]]){
   const x=p.x+.105*p.tx-tx*.198-ty*side*.060,z=p.y+.105*p.ty-ty*.198+tx*side*.060,y=(p.z||0)+.0795-side*.060*Math.sin(p.bank||0),old=s[key];
   if(old){const dx=x-old.x,dz=z-old.z,d=Math.hypot(dx,dz);if(d>.05){if(d<.6&&profile.marks){const i=this.marks++%INK,o=this.dummy;o.position.set((x+old.x)/2,(y+old.y)/2,(z+old.z)/2);o.rotation.set(0,-Math.atan2(dz,dx),0);o.scale.set(d*1.12,1,.018+.012*power);o.updateMatrix();this.ink.setMatrixAt(i,o.matrix);this.ink.count=Math.min(INK,this.marks);this.ink.instanceMatrix.needsUpdate=true;}s[key]={x,y,z};}}
   else s[key]={x,y,z};
  }
  if(!profile.smoke&&!profile.dust)return;
  s.debt+=dt*(this.mobile?13:22)*Math.min(1,power*1.7+.12);
  while(s.debt>1){s.debt--;const side=this.random()<.5?-1:1;this.cloud(p.x-tx*.10-ty*side*.06,(p.z||0)+.10,p.y-ty*.10+tx*side*.06,-tx*.28*power+(this.random()-.5)*.25,-ty*.28*power+(this.random()-.5)*.25,{size:.045+.05*power,grow:.20+.30*power,time:1.1+1.1*power,alpha:.20+.48*power,tint:profile.dust?'#c7ae88':'#cbd5ec'});}
 }
 update(session,dt,camera,enabled,{reduced=false}={}){
  this.enabled=enabled;for(const mesh of this.meshes)if(mesh!==this.marble&&mesh!==this.sparks)mesh.visible=enabled;
  if(!enabled){this.marble.visible=this.sparks.visible=false;this.flash.intensity=0;return;}
  if(this.cars!==session.cars){this.cars=session.cars;this.reset();}
  const live=['running','finished','countdown'].includes(session.status)?dt:0,o=this.dummy;
  if(live&&!reduced)for(const car of session.cars)this.skid(car,live,session.track);
  let any=false;
  if(live)for(let i=0;i<SMOKE;i++){const p=this.puffs[i];if(!p.life)continue;any=true;p.life=Math.max(0,p.life-live);const t=1-p.life/p.time,damp=Math.exp(-1.6*live);p.vx*=damp;p.vz*=damp;p.x+=p.vx*live;p.z+=p.vz*live;p.y+=p.lift*live*(1-t*.5);const r=p.life?p.size+p.grow*Math.sqrt(t):0;const near=Math.min(1,Math.max(0,(Math.hypot(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z)-.45)/.8));this.fade.array[i]=near*p.alpha*Math.min(1,t/.07)*(1-t)**1.35;o.position.set(p.x,p.y+r*.35,p.z);o.quaternion.copy(camera.quaternion).multiply(this.turn.setFromAxisAngle(this.axis,p.turn+t*p.spin));o.scale.set(r*1.15,r,r);o.updateMatrix();this.smoke.setMatrixAt(i,o.matrix);}
  if(any){this.smoke.instanceMatrix.needsUpdate=true;this.fade.needsUpdate=true;}
  if(live){
   const data=this.sparks.geometry.attributes.position;let lit=false;
   for(let i=0;i<SPARKS;i++){const p=this.bits[i];if(!(p.life>0)){continue;}lit=true;p.life-=live;p.vy-=6*live;p.x+=p.vx*live;p.y+=p.vy*live;p.z+=p.vz*live;const k=p.life>0?.030:0,y=p.life>0?p.y:-50;data.setXYZ(i*2,p.x,y,p.z);data.setXYZ(i*2+1,p.x-p.vx*k,y-p.vy*k,p.z-p.vz*k);}
   this.sparks.visible=lit;if(lit)data.needsUpdate=true;this.glow*=Math.exp(-7*live);this.flash.intensity=this.glow*5;
   let moved=false;
   this.debris.forEach((p,i)=>{if(!p.life)return;moved=true;p.life=Math.max(0,p.life-live);const body=p.body>=0?this.solid?.debris[p.body]:null;if(body?.on&&p.life&&this.solid.read(body,o.position,o.quaternion)){const k=Math.min(1,p.life/.6);o.scale.set(p.w*k,p.h*k,p.d*k);o.updateMatrix();this.parts.setMatrixAt(i,o.matrix);return;}p.vy-=8*live;p.x+=p.vx*live;p.y+=p.vy*live;p.z+=p.vz*live;const low=p.floor+.008;if(p.y<low){p.y=low;p.vy=p.vy<-.5?-p.vy*.38:0;p.vx*=.7;p.vz*=.7;p.sx*=.5;p.sy*=.6;}p.rx+=p.sx*live;p.ry+=p.sy*live;const wheel=i>=PARTS,k=Math.min(1,p.life/.6);o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx,p.ry,p.rx*.4);if(wheel)o.scale.setScalar(k);else o.scale.set(p.w*k,p.h*k,p.d*k);o.updateMatrix();(wheel?this.wheels:this.parts).setMatrixAt(wheel?i-PARTS:i,o.matrix);});
   if(moved){this.parts.instanceMatrix.needsUpdate=true;this.wheels.instanceMatrix.needsUpdate=true;}
  }
  const chaos=session.chaos,blocks=chaos?.blocks??[];this.blocks.count=Math.min(BLOCKS,blocks.length);let warn=0;
  for(let i=0;i<this.blocks.count;i++){const b=blocks[i];o.position.set(b.x,b.z,b.y);o.rotation.set(b.turn,b.turn*.7,0);o.scale.setScalar(b.size);o.updateMatrix();this.blocks.setMatrixAt(i,o.matrix);this.blocks.setColorAt(i,this.color.set(BLOCK_COLOURS[b.color%5]));if(b.z>b.floor+.3){o.position.y=b.floor-b.size+.006;o.rotation.set(0,0,0);o.scale.setScalar(b.size*(1.3+(b.z-b.floor)*.35));o.updateMatrix();this.drops.setMatrixAt(warn++,o.matrix);}}
  this.drops.count=warn;if(blocks.length){this.blocks.instanceMatrix.needsUpdate=this.blocks.instanceColor.needsUpdate=this.drops.instanceMatrix.needsUpdate=true;}
  const ball=chaos?.ball;this.marble.visible=!!ball;if(ball){const p=ball.pose;this.marble.position.set(p.x,(p.z||0)+.075+CHAOS.ballRadius,p.y);this.marble.rotation.set(0,-Math.atan2(p.ty,p.tx),-ball.roll,'YXZ');}
 }
 destroy(){for(const mesh of this.meshes){mesh.removeFromParent();mesh.dispose?.();mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}this.flash.removeFromParent();this.flash.dispose();}
}
