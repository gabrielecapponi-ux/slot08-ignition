import {satin63} from '../game/paints63.js';
import {shell63} from './grid63.js';
import * as THREE from 'three';
import {trackPoint} from './safety-rail.js';
import {BARRIER} from '../physics/barriers.js';
import {worldLook} from './world-look53.js';

const CARS=8;
/** Soft light pool: bright at the lamps, fading forward and at the sides. */
function poolTexture(){
 const w=64,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w*2-1,v=(y+.5)/h,spread=.20+.72*v,side=Math.max(0,1-(u/spread)**2),near=Math.min(1,v/.10),far=(1-v)**1.5;
  const k=4*(y*w+x),a=Math.round(255*side*side*near*far);data[k]=data[k+1]=data[k+2]=a;data[k+3]=a;
 }
 const t=new THREE.DataTexture(data,w,h);t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
function glowTexture(){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1),a=Math.round(255*Math.max(0,1-r)**2.4),k=4*(y*n+x);data[k]=data[k+1]=data[k+2]=a;data[k+3]=a;}
 const t=new THREE.DataTexture(data,n,n);t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
/** Continuous light tubes on both guard rails, plus the light they spill on
 * the ground outside. Two draw calls per circuit, built behind the loader. */
export function buildNeon(track,strength=1){
 const root=new THREE.Group();root.name='Neon di pista 54';
 const look=worldLook(track.theme)??{kerb:['#ff3527','#2f7bff'],line:'#9fe8ff'},edge=.49+(track.extraWidth??0);
 const colours=look.tubes?look.tubes.map(c=>new THREE.Color(c)):[new THREE.Color(look.kerb[0]),new THREE.Color(look.glow>.3?look.kerb[1]:look.shoulder??'#2f7bff')];
 const step=.12,count=Math.ceil(track.length/step),jump=track.jump;
 const tube={p:[],c:[],i:[]},spill={p:[],c:[],i:[]};
 for(const side of [-1,1]){
  const colour=colours[side<0?0:1],peak=Math.max(colour.r,colour.g,colour.b),bright=colour.clone().multiplyScalar(2.6*strength/peak).lerp(new THREE.Color(2.4,2.4,2.4).multiplyScalar(strength),.16);
  const a=tube.p.length/3,b=spill.p.length/3;let previous=false;
  // The light on the ground fades out before the rail opens, it is never cut.
  const isOpen=s=>{const q=track.sample((s+track.length)%track.length);return !(q.airGap||q.pitOpening&&(side<0||q.pitOpening===4));},rail=BARRIER.offset+(track.extraWidth??0);
  for(let n=0;n<=count;n++){
   const s=Math.min(track.length,n*step),p=track.sample(s);
   const gap=p.airGap||jump&&s>=jump.start-step&&s<=jump.start+jump.length+step||p.pitOpening&&(side<0||p.pitOpening===4),open=!gap;
   for(const [d,h] of [[rail+.002,.236],[rail+.018,.247],[rail+.033,.236]]){tube.p.push(...trackPoint(p,side*d,h,side));tube.c.push(bright.r,bright.g,bright.b);}
   let low=(p.z??0)<.35&&!p.loopMetric&&!p.stuntRoll?1:0;
   if(low)for(let k=5;k>=1;k--)if(!isOpen(s-k*step)||!isOpen(s+k*step))low=(k-1)/5;
   for(const [d,k] of [[edge+.02,1],[edge+.42,.30],[edge+1.15,0]]){const q=trackPoint(p,side*d,.034,side);q.y=Math.min(q.y,(p.z??0)+.036);spill.p.push(...q);const v=.17*strength*k*low;spill.c.push(colour.r*v,colour.g*v,colour.b*v);}
   if(n&&open&&previous){
    const i=a+(n-1)*3,j=b+(n-1)*3;
    for(let k=0;k<3;k++){const x=i+k,y=i+(k+1)%3;tube.i.push(x,y,x+3,y,y+3,x+3);}
    for(let k=0;k<2;k++){const x=j+k;spill.i.push(x,x+1,x+3,x+1,x+4,x+3);}
   }
   previous=open;
  }
 }
 const mesh=(data,material,name)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(data.c,3));g.setIndex(data.i);const m=new THREE.Mesh(g,material);m.name=name;m.matrixAutoUpdate=false;root.add(m);return m;};
 mesh(tube,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}),'Tubi luminosi 54');
 const ground=mesh(spill,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,forceSinglePass:true}),'Luce dei neon a terra 54');
 ground.renderOrder=1;return root;
}
/** Where the lamps really are on each body, measured on its own lenses:
 * front and rear, as x (nose positive), height and distance from the middle. */
const GT=[[.143,.044,.046],[-.142,.046,.050]],TARGA=[[.145,.044,.048],[-.138,.060,.052]];
export const CAR_LAMPS63=Object.freeze([[[.143,.044,.054],[-.143,.0568,.044]],[[.135,.059,.042],[-.136,.040,.049]],[[.150,.037,.057],[-.158,.060,.050]],[[.138,.048,.043],[-.117,.061,.048]],[[.130,.050,.045],[-.145,.057,.038]],[[.110,.052,.040],[-.110,.078,.030]],[[.130,.054,.037],[-.128,.069,.045]],[[.156,.069,.029],[-.159,.075,.040]],[[.150,.040,.050],[-.134,.060,.045]]]);
/** Headlights, tail lights and coloured underglow for the whole grid. */
export class CarLights54{
 constructor(scene){
  this.scene=scene;this.dummy=new THREE.Object3D();this.color=new THREE.Color();
  this.poolMap=poolTexture();this.glowMap=glowTexture();
  const additive={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,forceSinglePass:true};
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).rotateY(-Math.PI/2).translate(.5,0,0);
  this.beams=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({map:this.poolMap,...additive}),CARS);
  this.under=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:this.glowMap,...additive}),CARS);
  this.flares=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:this.glowMap,...additive}),CARS*4);
  this.meshes=[this.beams,this.under,this.flares];
  for(const mesh of this.meshes){mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=2;for(let i=0;i<mesh.instanceMatrix.count;i++)mesh.setColorAt(i,this.color.set('#ffffff'));mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);}
  this.beams.name='Fari 54';this.under.name='Luce sotto scocca 54';this.flares.name='Fanali 54';
  // One real lamp: the player's headlights shape rails, rivals and obstacles.
  this.lamp=new THREE.SpotLight('#e6efff',0,10,.52,.95,1.0);this.lamp.castShadow=false;scene.add(this.lamp,this.lamp.target);
  this.point=new THREE.Vector3();
 }
 update(session,models,camera,mood,visible){
  for(const mesh of this.meshes)mesh.visible=visible;
  if(!visible||!mood){this.lamp.intensity=0;return;}
  let n=0,f=0;const d=this.dummy;
  for(const car of session.cars){
   const model=models.get(car.id);if(!model||!model.visible||n>=CARS)continue;
   model.updateMatrixWorld();const upright=!car.crash,power=mood.head*(car===session.player?1:.72);
   d.position.copy(model.position);d.quaternion.copy(model.quaternion);d.scale.set(1,1,1);d.updateMatrix();
   // The model already stands on the road: heights below are above the asphalt.
   const place=(mesh,index,x,y,z,sx,sz,r,g,b)=>{d.position.set(x,y,z).applyMatrix4(model.matrixWorld);d.quaternion.copy(model.quaternion);d.scale.set(sx,1,sz);d.updateMatrix();mesh.setMatrixAt(index,d.matrix);mesh.setColorAt(index,this.color.setRGB(r,g,b));};
   place(this.beams,n,.13,.010,0,upright&&!car.airborne?2.5:0,1.5,(mood.film?.030:.050)*power,(mood.film?.034:.045)*power,(mood.film?.042:.036)*power);
   this.color.set(satin63(car.color??'#b7ff4a'));const {r,g,b}=this.color,glow=(mood.film?.03:.13)*mood.neon;
   place(this.under,n,0,.006,0,upright?.62:0,upright?.40:0,r*glow,g*glow,b*glow);
   const braking=upright&&car.state==='slotted'&&car.throttle<.15&&car.speed>.4;
   for(let k=0;k<4;k++){
    const front=k<2,side=k%2?1:-1,at=(CAR_LAMPS63[shell63(car)]??GT)[front?0:1];d.position.set(at[0],at[1],side*at[2]).applyMatrix4(model.matrixWorld);d.quaternion.copy(camera.quaternion);
    // A lamp is seen from its own side only: no glowing dots through the body.
    this.point.copy(camera.position).sub(d.position).normalize();const e=model.matrixWorld.elements,seen=(this.point.x*e[0]+this.point.y*e[1]+this.point.z*e[2])*(front?1:-1);
    // Close to the lens a lamp is a small burning point with a halo, not a white ball.
    const near=front?Math.min(1,Math.max(.34,camera.position.distanceTo(d.position)/1.9)):1,size=near*(mood.flare??1)*(front?.052:braking?.12:.075)*Math.min(1,Math.max(0,seen*1.8+.12));d.scale.set(size,size,size);d.updateMatrix();this.flares.setMatrixAt(f,d.matrix);
    if(front)this.color.setRGB((mood.film?4.0:4.6)*power,(mood.film?4.5:4.2)*power,(mood.film?5.4:3.5)*power);else this.color.setRGB((braking?2.6:1.1)*(.5+.5*mood.head),braking?.22:.06,braking?.10:.05);
    this.flares.setColorAt(f++,this.color);
   }
   if(car===session.player){
    this.lamp.intensity=upright?(mood.film?3.4:1.6)*mood.head:0;
    this.lamp.position.set(-.10,.52,0).applyMatrix4(model.matrixWorld);this.lamp.target.position.set(2.4,.02,0).applyMatrix4(model.matrixWorld);this.lamp.target.updateMatrixWorld();
   }
   n++;
  }
  this.beams.count=this.under.count=n;this.flares.count=f;
  for(const mesh of this.meshes){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
 }
 destroy(){for(const mesh of this.meshes){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}this.poolMap.dispose();this.glowMap.dispose();this.lamp.removeFromParent();this.lamp.target.removeFromParent();this.lamp.dispose();}
}
