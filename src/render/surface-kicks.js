import * as THREE from 'three';
import {environmentRules} from '../track/environment-rules.js';

const COLORS=['#916534','#bd843e','#c69b50','#75542f'];
/** Find an actual tyre/material intersection without copying the surface record. */
export function kickedSurface(track,car){
 if(!track?.length||car.state!=='slotted'||!car.pose||car.pose.tunnel||car.pose.loopMetric||Math.abs(car.pose.stuntRoll||0)>.05)return null;
 const rules=environmentRules(track);if(!rules.loose)return null;
 for(const zone of track.conditions??[]){
  if(zone.type!=='grit'&&zone.type!=='ice'&&!(zone.type==='leaves'&&rules.leaves))continue;
  if(zone.type==='ice'&&track.weather!=='snow')continue;
  if(zone.lane!==car.lane&&zone.lane!==car.change?.to)continue;
  const d=((car.distance-zone.start)%track.length+track.length)%track.length;
  if(d<=zone.length)return zone;
 }
 return null;
}

/** A single prewarmed draw call. Folded solid fragments, not smoke sprites.
 * Entry bursts only: lingering on a deposit cannot continuously produce debris. */
export class SurfaceKicks{
 constructor(scene){
  this.pool=Array.from({length:72},()=>({life:0}));this.cursor=0;this.last=new Map();
  this.matrix=new THREE.Object3D();this.color=new THREE.Color();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
   0,0,.16, 0,-1,0, -.40,-.48,0, -.50,.18,0, -.24,.65,0,
   0,1,0, .35,.50,0, .47,-.16,0, .25,-.68,0],3));
  geometry.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,8,0,8,1]);geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({roughness:.82,metalness:.04,side:THREE.DoubleSide});
  this.mesh=new THREE.InstancedMesh(geometry,material,this.pool.length);this.mesh.frustumCulled=false;
  this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<this.pool.length;i++)this.mesh.setColorAt(i,this.color.set('#ffffff'));
  this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(this.mesh);this.reset();
 }
 reset(){
  this.cursor=0;this.last.clear();this.mesh.visible=false;
  this.matrix.scale.setScalar(0);this.matrix.updateMatrix();
  for(let i=0;i<this.pool.length;i++){this.pool[i].life=0;this.mesh.setMatrixAt(i,this.matrix.matrix);}
  this.mesh.instanceMatrix.needsUpdate=true;
 }
 burst(car,zone,atmosphere){
  const pose=car.pose,leaf=zone.type==='leaves',ice=zone.type==='ice';
  const angle=pose.angle+(car.driftAngle||0),tx=Math.cos(angle),ty=Math.sin(angle),speed=Math.min(1,car.speed/4);
  for(let n=0;n<(leaf?6:4);n++){
   const serial=this.cursor++,i=serial%this.pool.length,p=this.pool[i],side=n%2?1:-1;
   const dx=-tx*.10-ty*side*.058,dy=-ty*.10+tx*side*.058;
   const slopeX=(pose.grade||0)*pose.tx-Math.sin(pose.bank||0)*(pose.nx??-pose.ty);
   const slopeZ=(pose.grade||0)*pose.ty-Math.sin(pose.bank||0)*(pose.ny??pose.tx);
   p.x=pose.x+dx;p.z=pose.y+dy;p.y=pose.z+.085+dx*slopeX+dy*slopeZ;
   p.vx=-tx*(.12+speed*.20)-ty*side*(.14+n*.018);p.vz=-ty*(.12+speed*.20)+tx*side*(.14+n*.018);
   p.vy=(leaf?.42:.48)+speed*.32+(n%3)*.07;p.gravity=atmosphere?(leaf?3.2:9.81):1.62;
   p.slopeX=slopeX;p.slopeZ=slopeZ;p.leaf=leaf;p.duration=p.life=leaf?.8:.52;
   p.size=leaf?.022:(ice?.013:.006);p.angle=serial*2.399963;p.spin=(serial%2?1:-1)*(leaf?9:15);
   this.mesh.setColorAt(i,this.color.set(leaf?COLORS[serial%COLORS.length]:ice?'#acd3dc':atmosphere?'#aaa18c':'#8c8984'));
  }
  this.mesh.instanceColor.needsUpdate=true;
 }
 update(cars,dt,track,reducedMotion=false){
  if(reducedMotion){
   if(!this.reduced)this.reset();
   for(const car of cars)this.last.set(car.id,kickedSurface(track,car));
   this.reduced=true;return;
  }
  this.reduced=false;if(!(dt>0)||!Number.isFinite(dt))return;
  const atmosphere=environmentRules(track).atmosphere;
  for(const car of cars){
   const zone=kickedSurface(track,car),previous=this.last.get(car.id);
   if(zone&&zone!==previous&&car.speed>.9)this.burst(car,zone,atmosphere);
   this.last.set(car.id,zone);
  }
  let changed=false,active=0;
  for(let i=0;i<this.pool.length;i++){
   const p=this.pool[i];if(!p.life)continue;
   p.life=Math.max(0,p.life-dt);const age=p.duration-p.life;
   const dx=p.vx*age,dz=p.vz*age,floor=p.y+p.slopeX*dx+p.slopeZ*dz;
   const height=p.vy*age-.5*p.gravity*age*age;
   if(height<0)p.life=0;
   if(p.life)active++;
   this.matrix.position.set(p.x+dx,floor+Math.max(0,height),p.z+dz);
   this.matrix.rotation.set(p.angle+age*p.spin,age*p.spin*.7,p.angle+age*(p.leaf?3:7));
   const size=p.life?p.size*Math.min(1,p.life/.12):0;
   this.matrix.scale.set(size,size,p.leaf?size:size*.6);this.matrix.updateMatrix();this.mesh.setMatrixAt(i,this.matrix.matrix);changed=true;
  }
  this.mesh.visible=active>0;if(changed)this.mesh.instanceMatrix.needsUpdate=true;
 }
 destroy(){this.last.clear();this.mesh.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
