import * as THREE from 'three';
import {earnsConfetti} from '../game/podium53.js';

export const RACE_FX53={streaks:44,sparks:72,confetti:190,sparkLife:.42,confettiSeconds:7};
/** 0 at cruising speed, 1 flat out; a tow makes the air visible sooner. */
export function windStrength(speed,draft=0){
 const t=Math.min(1,Math.max(0,(speed-3.1)/1.5));
 return Math.min(1,t*t*(3-2*t)*.75+Math.max(0,draft)*.45*Math.min(1,speed/3));
}
// Three pooled draw calls. Nothing is allocated while racing, and the race
// simulation never reads this file: switching it off cannot change a result.
export class RaceFx53{
 constructor(scene){
  const additive={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false};
  this.scene=scene;this.airborne=new Map();this.cursor=0;this.seed=1;this.wind=0;
  this.streaks=Array.from({length:RACE_FX53.streaks},()=>({x:0,y:0,z:0,ready:false}));
  const lines=new THREE.BufferGeometry();
  lines.setAttribute('position',new THREE.BufferAttribute(new Float32Array(RACE_FX53.streaks*6),3).setUsage(THREE.DynamicDrawUsage));
  const fade=new Float32Array(RACE_FX53.streaks*6);for(let i=0;i<RACE_FX53.streaks;i++)fade.fill(1,i*6+3,i*6+6);
  lines.setAttribute('color',new THREE.BufferAttribute(fade,3));
  this.air=new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0xdff3ff,vertexColors:true,opacity:0,...additive}));
  this.sparks=Array.from({length:RACE_FX53.sparks},()=>({life:0,x:0,y:-50,z:0,vx:0,vy:0,vz:0}));
  const points=new THREE.BufferGeometry();
  points.setAttribute('position',new THREE.BufferAttribute(new Float32Array(RACE_FX53.sparks*6).fill(-50),3).setUsage(THREE.DynamicDrawUsage));
  this.metal=new THREE.LineSegments(points,new THREE.LineBasicMaterial({color:0xffb45a,opacity:.95,...additive}));
  const paper=new THREE.InstancedBufferGeometry();paper.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));paper.setIndex([0,1,2,0,2,3]);
  paper.instanceCount=RACE_FX53.confetti;const seeds=new Float32Array(RACE_FX53.confetti*4);for(let i=0;i<seeds.length;i++)seeds[i]=this.random();
  paper.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
  this.paper=new THREE.Mesh(paper,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:{value:0}},toneMapped:false,
   vertexShader:`attribute vec4 seed;uniform float time;varying vec3 tint;varying float light;
   void main(){float t=max(0.0,time-seed.z*.7),a=seed.x*6.2832;
    float drop=.13+seed.y*.13;vec3 p=vec3(cos(a),0.0,sin(a))*(.12+seed.z*1.05)*(1.0-exp(-t*2.6));
    p.y=.05+(.22+seed.w*.62)*(1.0-exp(-t*3.6))-drop*max(0.0,t-.35);
    p.x+=sin(t*2.1+seed.w*9.0)*.07;p.z+=cos(t*1.8+seed.x*7.0)*.07;
    float s=t*(4.0+seed.z*6.0)+seed.x*6.0,c=t*(2.0+seed.y*5.0);
    vec3 q=vec3(position.x*.030,position.y*.017,0.0);
    q=vec3(q.x,q.y*cos(s),q.y*sin(s));q=vec3(q.x*cos(c)+q.z*sin(c),q.y,q.z*cos(c)-q.x*sin(c));
    light=.62+.38*abs(cos(s));float k=floor(seed.w*5.0);
    tint=k<1.0?vec3(.85,1.0,.29):k<2.0?vec3(1.0,.42,.18):k<3.0?vec3(.25,.72,1.0):k<4.0?vec3(1.0,.3,.72):vec3(1.0,.85,.25);
    float show=step(.0001,time-seed.z*.7)*step(.0,p.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*show,1.0);}`,
   fragmentShader:'varying vec3 tint;varying float light;void main(){gl_FragColor=vec4(tint*light,1.0);\n#include <colorspace_fragment>\n}'}));
  this.air.name='Aria in velocità 53';this.metal.name='Scintille di atterraggio 53';this.paper.name='Coriandoli 53';
  for(const mesh of [this.air,this.metal,this.paper]){mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);}
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 reset(){this.airborne.clear();this.wind=0;for(const s of this.sparks){s.life=0;s.y=-50;}for(const s of this.streaks)s.ready=false;this.air.visible=this.metal.visible=this.paper.visible=false;}
 burst(pose,speed){
  const heading=pose.launchAngle??pose.angle??0,cos=Math.cos(heading),sin=Math.sin(heading);
  for(let i=0;i<16;i++){
   const s=this.sparks[this.cursor=(this.cursor+1)%this.sparks.length],side=(this.random()-.5)*1.5,back=.25+this.random()*.5;
   s.life=RACE_FX53.sparkLife*(.55+this.random()*.45);s.x=pose.x-cos*.05;s.y=(pose.z||0)+.045;s.z=pose.y-sin*.05;
   s.vx=cos*speed*back-sin*side;s.vz=sin*speed*back+cos*side;s.vy=.35+this.random()*1.1;
  }
 }
 update(session,dt,enabled){
  if(!enabled){if(this.enabled!==false)this.reset();this.enabled=false;return;}
  this.enabled=true;
  if(this.cars!==session.cars){this.cars=session.cars;this.reset();}
  const running=session.status==='running',player=session.player,pose=player.pose;
  if(running)for(const car of session.cars){
   const flying=!!car.airborne;
   if(!flying&&this.airborne.get(car.id)&&car.state==='slotted')this.burst(car.pose,car.speed);
   this.airborne.set(car.id,flying);
  }
  this.updateSparks(running||session.status==='finished'?dt:0);
  const level=running&&!session.isLocal&&player.state==='slotted'&&pose.loopPitch==null&&!pose.stuntRoll?windStrength(player.speed,Math.max(player.draft??0,player.turbo>0?1:0)):0;
  this.wind+=(level-this.wind)*Math.min(1,dt*6);this.updateAir(pose,player.speed);
  this.paper.visible=earnsConfetti(session)&&(session.celebration??0)<RACE_FX53.confettiSeconds;
  if(this.paper.visible){this.paper.position.set(pose.x,pose.z||0,pose.y);this.paper.material.uniforms.time.value=session.celebration??0;}
 }
 updateSparks(dt){
  let alive=false;const data=this.metal.geometry.attributes.position;
  this.sparks.forEach((s,i)=>{
   if(s.life>0){alive=true;s.life-=dt;s.vy-=6.2*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.life<=0)s.y=-50;}
   const tail=s.life>0?.022:0;data.setXYZ(i*2,s.x,s.y,s.z);data.setXYZ(i*2+1,s.x-s.vx*tail,s.y-s.vy*tail,s.z-s.vz*tail);
  });
  this.metal.visible=alive;if(alive)data.needsUpdate=true;
 }
 // Streaks hang still in the world: the car driving past them is the motion.
 updateAir(pose,speed){
  this.air.visible=this.wind>.03;if(!this.air.visible)return;
  this.air.material.opacity=this.wind*.5;
  const heading=pose.angle??0,cos=Math.cos(heading),sin=Math.sin(heading),data=this.air.geometry.attributes.position,length=.10+speed*.10;
  this.streaks.forEach((s,i)=>{
   const dx=s.x-pose.x,dz=s.z-pose.y,along=dx*cos+dz*sin,across=dz*cos-dx*sin;
   if(!s.ready||along<-2.6||along>3.6||Math.abs(across)>2||Math.abs(s.y-(pose.z||0))>1.6){
    const ahead=s.ready?1.6+this.random()*1.8:-2+this.random()*5,side=(this.random()<.5?-1:1)*(.30+this.random()*.95);
    s.x=pose.x+cos*ahead-sin*side;s.z=pose.y+sin*ahead+cos*side;s.y=(pose.z||0)+.10+this.random()*.62;s.ready=true;
   }
   data.setXYZ(i*2,s.x-cos*length,s.y,s.z-sin*length);data.setXYZ(i*2+1,s.x,s.y,s.z);
  });
  data.needsUpdate=true;
 }
 destroy(){for(const mesh of [this.air,this.metal,this.paper]){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}}
}
