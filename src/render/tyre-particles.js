import * as THREE from 'three';

/** One warmed draw call for short water fans and occasional rubber flecks. */
export class TyreParticles {
 constructor(scene,map){
  this.pool=Array.from({length:80},()=>({life:0}));this.cursor=0;
  this.transform=new THREE.Object3D();this.color=new THREE.Color();
  this.mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map,
   transparent:true,opacity:.58,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}),this.pool.length);
  this.mesh.frustumCulled=false;this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<this.pool.length;i++)this.mesh.setColorAt(i,this.color.set('#ffffff'));
  this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(this.mesh);this.reset();
 }
 reset(){
  this.cursor=0;this.mesh.visible=false;this.transform.scale.setScalar(0);this.transform.updateMatrix();
  for(let i=0;i<this.pool.length;i++){this.pool[i].life=0;this.mesh.setMatrixAt(i,this.transform.matrix);}
  this.mesh.instanceMatrix.needsUpdate=true;
 }
 emit(x,y,z,vx,vy,vz,strength,rubber=false){
  const serial=this.cursor++,i=serial%this.pool.length,p=this.pool[i];
  p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.rubber=rubber;
  p.life=p.duration=rubber?.32:.38;p.size=rubber?.004+.003*strength:.006+.005*strength;p.angle=serial*2.399963;
  this.mesh.visible=true;
  this.mesh.setColorAt(i,this.color.set(rubber?'#373a3c':'#dcebf0'));this.mesh.instanceColor.needsUpdate=true;
 }
 update(dt,camera){
  if(!(dt>0))return;
  let changed=false,active=0;
  for(let i=0;i<this.pool.length;i++){
   const p=this.pool[i];if(!p.life)continue;
   p.life=Math.max(0,p.life-dt);const age=p.duration-p.life;
   // The tyre/deck is the launch plane. A droplet ends at its first ground hit.
   const height=p.vy*age-3.9*age*age;if(height<-.012)p.life=0;
   if(p.life)active++;
   this.transform.position.set(p.x+p.vx*age,p.y+Math.max(-.012,height),p.z+p.vz*age);
   if(camera)this.transform.quaternion.copy(camera.quaternion);else this.transform.quaternion.identity();
   this.transform.rotateZ(p.angle+age*(p.rubber?9:1));
   const fade=Math.min(1,p.life/.09),size=p.life?p.size*fade:0;
   this.transform.scale.set(size*(p.rubber?1:.5),size*(p.rubber?.65:1.9),1);
   this.transform.updateMatrix();this.mesh.setMatrixAt(i,this.transform.matrix);changed=true;
  }
  this.mesh.visible=active>0;if(changed)this.mesh.instanceMatrix.needsUpdate=true;
 }
 destroy(){this.mesh.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
