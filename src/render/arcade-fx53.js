import * as THREE from 'three';
import {photoWorld56} from './shelter56.js';
/** The energy of a real slot car: a worn AA cell, copper top and steel caps. */
function battery(){
 const rows=[[0,-.078,'#b9b6ae'],[.017,-.078,'#b9b6ae'],[.0215,-.074,'#8d8a83'],[.0225,-.072,'#121110'],[.0225,.030,'#121110'],[.0225,.0301,'#d9d4c6'],[.0225,.036,'#d9d4c6'],[.0225,.0361,'#a85a24'],[.0225,.070,'#b8672c'],[.0205,.073,'#8d8a83'],[.0085,.0735,'#b9b6ae'],[.008,.083,'#cfccc4'],[0,.083,'#cfccc4']];
 const g=new THREE.LatheGeometry(rows.map(r=>new THREE.Vector2(r[0],r[1])),20),c=new Float32Array(g.attributes.position.count*3),k=new THREE.Color();
 for(let i=0;i<g.attributes.position.count;i++){k.set(rows[i%rows.length][2]);c.set([k.r,k.g,k.b],i*3);}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
}
const LIMIT=8;
/** Energy cells, shields, turbo flames and the wave: four pooled draw calls. */
export class ArcadeFx53{
 constructor(scene){
  this.scene=scene;this.matrix=new THREE.Matrix4();this.quaternion=new THREE.Quaternion();this.up=new THREE.Vector3(0,1,0);this.position=new THREE.Vector3();this.scale=new THREE.Vector3();this.time=0;
  const glow={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false};
  const gem=new THREE.OctahedronGeometry(.062,0);gem.scale(.72,1.25,.72);
  this.cells=new THREE.InstancedMesh(gem,new THREE.MeshStandardMaterial({color:0xd5ff3f,emissive:0xa8f020,emissiveIntensity:1.5,roughness:.18,metalness:.1,flatShading:true}),96);
  this.halo=new THREE.InstancedMesh(new THREE.RingGeometry(.075,.115,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc8ff4a,opacity:.55,side:THREE.DoubleSide,...glow}),96);
  this.shields=new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,14),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:{value:0}},
   vertexShader:'varying vec3 n;varying vec3 v;varying vec3 c;varying vec3 l;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);l=position;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);c=instanceColor;gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec3 n;varying vec3 v;varying vec3 c;varying vec3 l;uniform float time;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float band=.5+.5*sin(l.y*26.-time*7.);gl_FragColor=vec4(c*(rim*1.5+band*.10),1.);}'}),LIMIT);
  this.gem=gem;this.gemMaterial=this.cells.material;this.battery=battery();this.batteryMaterial=new THREE.MeshStandardMaterial({name:'Pila stilo 56',vertexColors:true,roughness:.34,metalness:.35,envMapIntensity:1.5});
  const flame=new THREE.ConeGeometry(.027,.46,14,10,true);flame.rotateZ(Math.PI/2);flame.translate(-.40,0,0);
  // White-hot at the exhaust, orange in the middle, nothing at the tip.
  const at=flame.attributes.position,heat=new Float32Array(at.count*3);for(let i=0;i<at.count;i++){const t=Math.min(1,Math.max(0,(-.17-at.getX(i))/.46)),k=(1-t)**2.6;heat.set([2.6*k,(2.1-1.5*t)*k,(1.5*(1-t)**3)*k],i*3);}flame.setAttribute('color',new THREE.BufferAttribute(heat,3));
  this.flames=new THREE.InstancedMesh(flame,new THREE.MeshBasicMaterial({color:0xffffff,opacity:.85,side:THREE.DoubleSide,vertexColors:true,...glow}),LIMIT*2);
  this.waves=new THREE.InstancedMesh(new THREE.TorusGeometry(.26,.028,8,36).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({color:0x58b4ff,opacity:.95,...glow}),4);
  // Fire has no outline: it dissolves where the cone turns away from the lens.
  this.flames.material.onBeforeCompile=shader=>{shader.vertexShader='varying float vRim54;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRim54=abs(dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(mvPosition.xyz)));');shader.fragmentShader='varying float vRim54;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(.05,.95,vRim54);');};
  this.meshes=[this.cells,this.halo,this.shields,this.flames,this.waves];this.color=new THREE.Color();
  const white=new THREE.Color(1,1,1);for(let i=0;i<LIMIT;i++)this.shields.setColorAt(i,white);for(let i=0;i<LIMIT*2;i++)this.flames.setColorAt(i,white);
  for(const mesh of this.meshes){mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);}
  this.cells.name='Celle di energia 53';
 }
 put(mesh,x,y,z,angle,sx,sy=sx,sz=sx,color=null){const i=mesh.count++;this.position.set(x,y,z);this.quaternion.setFromAxisAngle(this.up,-angle);this.scale.set(sx,sy,sz);mesh.setMatrixAt(i,this.matrix.compose(this.position,this.quaternion,this.scale));if(color)mesh.setColorAt(i,color);}
 place(car,alpha){const a=car.previousPose,b=car.pose,k=a&&Math.hypot(b.x-a.x,b.y-a.y)<.5?alpha:1;return {x:a?a.x+(b.x-a.x)*k:b.x,y:a?a.y+(b.y-a.y)*k:b.y,z:(a?a.z+((b.z||0)-(a.z||0))*k:b.z)||0,angle:b.angle??0};}
 update(session,dt,enabled,alpha=1,calm=false){
  const energy=session.energy,on=enabled&&energy?.enabled&&session.status!=='ready';
  if(!on){if(this.on)for(const mesh of this.meshes)mesh.visible=false;this.on=false;return;}
  this.on=true;this.time+=dt;for(const mesh of this.meshes)mesh.count=0;
  if(this.track!==session.track){this.track=session.track;const real=photoWorld56(session.track.theme);this.cells.geometry=real?this.battery:this.gem;this.cells.material=real?this.batteryMaterial:this.gemMaterial;this.halo.material.color.set(real?0xffc27a:0xc8ff4a);this.halo.material.opacity=real?.26:.55;this.spots=energy.cells.map(cell=>session.track.pose(cell.s,cell.lane));}
  energy.cells.forEach((cell,i)=>{
   if(i>=96)return;const wait=cell.back-session.elapsed;if(wait>.35)return;
   const p=this.spots[i],grow=wait>0?1-wait/.35:1,lift=calm?0:Math.sin(this.time*3+i)*.012;
   this.put(this.cells,p.x,(p.z||0)+.125+lift,p.y,calm?0:this.time*2.4+i,grow);this.put(this.halo,p.x,(p.z||0)+.018,p.y,0,grow);
  });
  for(const car of session.cars){
   if(car.state!=='slotted'||!car.pose)continue;const p=this.place(car,alpha);
   const bubble=car.shield>0?'#7fd0ff':car.ghost>0?'#d9b8ff':car.magnet>0?'#c58bff':car.jam>0?'#ff6b5a':null;
   if(bubble&&this.shields.count<LIMIT)this.put(this.shields,p.x,p.z+.09,p.y,p.angle,.34,car.magnet>0&&!(car.shield>0)?.08:.18,.21,this.color.set(bubble));
   if(car.boost>0||car.turbo>0){const s=(calm?1:.85+.3*Math.sin(this.time*47+p.x*9))*(car.boost>0?1:.6),side=.045,cos=Math.cos(p.angle),sin=Math.sin(p.angle);this.color.set(car.boost>0?'#ff9a3c':'#ffd27a');
    for(const k of [-1,1])if(this.flames.count<LIMIT*2)this.put(this.flames,p.x-sin*side*k,p.z+.07,p.y+cos*side*k,p.angle,s,1,1,this.color);}
  }
  for(const wave of energy.waves){if(this.waves.count>=4)break;const a=this.place(wave.from,alpha),b=this.place(wave.to,alpha),t=Math.min(1,Math.max(0,(session.elapsed-wave.cast)/(wave.at-wave.cast)));this.put(this.waves,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t+.12,a.y+(b.y-a.y)*t,Math.atan2(b.y-a.y,b.x-a.x),.8+.5*t);}
  this.shields.material.uniforms.time.value=calm?0:this.time;
  for(const mesh of this.meshes){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 destroy(){for(const x of [this.gem,this.battery,this.gemMaterial,this.batteryMaterial])x.dispose();for(const mesh of this.meshes){this.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}}
}
