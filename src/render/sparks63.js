import * as THREE from 'three';

/** The braid under every car scrapes a live rail: fast, turning or boosted cars
 * leave a trail of burning metal. One pool, one draw call, nothing allocated
 * while racing, and the simulation never reads this file. */
export const SPARKS63=Object.freeze({count:220,life:.46,gravity:3.6,reach:8});
/** Sparks a second for one car. Below walking pace the contact is clean. */
export function sparkRate63({speed=0,lateral=0,turbo=false,gas=1}){
 const t=Math.min(1,Math.max(0,(speed-1.7)/2.6)),fast=t*t*(3-2*t);
 return fast*(14+46*Math.min(1,Math.max(0,lateral)))*(.55+.45*gas)+(turbo?70*Math.min(1,speed/2.5):0);
}
export class Sparks63{
 constructor(scene){
  const n=SPARKS63.count,g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  this.at=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);this.go=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('at',this.at);g.setAttribute('go',this.go);g.instanceCount=0;
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'Scintille di spazzola 63',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,premultipliedAlpha:true,side:THREE.DoubleSide,uniforms:{pixel:{value:.0013}},
   vertexShader:`attribute vec4 at;attribute vec3 go;uniform float pixel;varying vec2 along;varying float heat;
   void main(){
    vec4 head=modelViewMatrix*vec4(at.xyz,1.),tail=modelViewMatrix*vec4(at.xyz-go*.011,1.);
    vec4 a=projectionMatrix*head,b=projectionMatrix*tail;float aspect=projectionMatrix[1][1]/projectionMatrix[0][0];
    vec2 d=(a.xy/a.w-b.xy/b.w)*vec2(aspect,1.);float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);
    vec4 p=mix(b,a,position.x);float wide=max(pixel,min(.0038,.00062*projectionMatrix[1][1]/p.w));
    p.xy+=(vec2(-d.y,d.x)*position.y+d*(position.x*2.-1.)*.6)*wide/vec2(aspect,1.)*p.w;
    along=vec2(position.x,position.y);heat=at.w;gl_Position=p;
   }`,
   fragmentShader:`varying vec2 along;varying float heat;
   void main(){
    vec3 c=mix(vec3(1.,.16,.02),mix(vec3(1.,.50,.12),vec3(1.,.86,.60),smoothstep(.62,1.,heat)),smoothstep(.08,.62,heat));
    float k=(1.-along.y*along.y)*mix(.12,1.,along.x*along.x)*smoothstep(0.,.25,heat);
    gl_FragColor=vec4(c*k*7.5,0.);
   }`}));
  this.mesh.name='Scintille di spazzola 63';this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=4;scene.add(this.mesh);
  this.pool=Array.from({length:n},()=>({life:0,span:1,p:new THREE.Vector3(),v:new THREE.Vector3(),n:new THREE.Vector3(),h:0}));
  this.debt=new Map();this.cursor=0;this.seed=7;this.time=0;this.glow=0;this.spot=new THREE.Vector3();this.f=new THREE.Vector3();this.u=new THREE.Vector3();this.s=new THREE.Vector3();this.o=new THREE.Vector3();
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 reset(){for(const s of this.pool)s.life=0;this.debt.clear();this.glow=0;this.mesh.visible=false;this.mesh.geometry.instanceCount=0;}
 emit(speed,turbo){
  const s=this.pool[this.cursor=(this.cursor+1)%this.pool.length],r=()=>this.random(),jet=r();
  s.span=s.life=SPARKS63.life*(.35+.65*r())*(turbo?1.15:1);s.n.copy(this.u);s.p.copy(this.o).addScaledVector(this.s,(r()-.5)*.02);s.h=s.n.dot(this.o)-.004;
  s.v.copy(this.f).multiplyScalar(speed*(.10+.42*r())).addScaledVector(this.s,(r()-.5)*(.5+1.1*jet)).addScaledVector(this.u,.18+1.15*jet*jet);
 }
 update(session,models,camera,dt,enabled){
  if(!enabled||session.status==='ready'){if(this.mesh.visible||this.debt.size)this.reset();return;}
  if(this.cars!==session.cars){this.cars=session.cars;this.reset();}
  const live=session.status==='running'&&dt>0;this.time+=dt;let mine=0;
  if(live)for(const [i,car] of session.cars.entries()){
   const m=models.get(car.id);if(!m?.visible||car.state!=='slotted'||car.crash||car.airborne)continue;
   const e=m.matrixWorld.elements;this.o.set(e[12],e[13],e[14]);if(this.o.distanceToSquared(camera.position)>SPARKS63.reach**2)continue;
   this.f.set(e[0],e[1],e[2]).normalize();this.u.set(e[4],e[5],e[6]).normalize();this.s.set(e[8],e[9],e[10]).normalize();
   const turbo=car.turbo>0,bend=Math.abs(session.track.sample(car.distance).curvature||0)*car.speed*car.speed*.16;
   // Contact comes in gusts: a clean stretch, then a crackling one.
   const gust=.5+.5*Math.sin(this.time*(7.3+i*.9)+i*2.1)*Math.sin(this.time*(3.1+i*.37)+i),rate=sparkRate63({speed:car.speed,lateral:bend,turbo,gas:car.throttle??1})*(.25+1.5*gust*gust);
   this.o.addScaledVector(this.f,.092);let debt=(this.debt.get(car.id)??0)+rate*Math.min(.05,dt);
   while(debt>=1){debt--;this.emit(car.speed,turbo);}this.debt.set(car.id,debt);
   if(car===session.player){mine=Math.min(1,rate/70);this.spot.copy(this.o);}
  }
  this.glow+=(mine-this.glow)*Math.min(1,dt*18);
  const at=this.at.array,go=this.go.array;let n=0;
  for(const s of this.pool){
   if(s.life<=0)continue;s.life-=dt;if(s.life<=0)continue;
   s.v.y-=SPARKS63.gravity*dt;s.v.multiplyScalar(1-1.5*dt);s.p.addScaledVector(s.v,dt);
   const sink=s.n.dot(s.p)-s.h,down=s.n.dot(s.v);if(sink<.002&&down<0){s.p.addScaledVector(s.n,.002-sink);s.v.addScaledVector(s.n,-down*1.42).multiplyScalar(.72);}
   at[n*4]=s.p.x;at[n*4+1]=s.p.y;at[n*4+2]=s.p.z;at[n*4+3]=s.life/s.span;go[n*3]=s.v.x;go[n*3+1]=s.v.y;go[n*3+2]=s.v.z;n++;
  }
  this.mesh.geometry.instanceCount=n;this.mesh.visible=n>0;if(n){for(const a of [this.at,this.go]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}}
 }
 destroy(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
