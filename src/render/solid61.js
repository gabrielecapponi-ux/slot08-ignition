import * as THREE from 'three';
import {Solid61,loadJolt61,brickRest61,stackRest61,stackSites61} from '../physics/solid61.js';
import {createLandscape} from '../track/landscape.js';
import {SMASH61} from '../game/smash61.js';

const BRICKS=SMASH61.cols*SMASH61.rows,MAX=SMASH61.most*BRICKS+48,STACK=.1;
const METAL=['orbital','underwater','arcade','paddock'];
export const cratePhoto61=(name,colour)=>{if(typeof Image==='undefined')return null;const t=new THREE.TextureLoader().load(new URL('../../assets/effects61/'+name+'.webp',import.meta.url).href);if(colour)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
/** A box with worn, rounded edges: light must break along every corner. */
export function crate61(){
 const n=5,r=.045,g=new THREE.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,m=g.attributes.normal,uv=g.attributes.uv,v=new THREE.Vector3(),c=new THREE.Vector3();
 const at=k=>{const s=Math.round((k+.5)*n);return s===0?-.5:s===n?.5:s===1?-.5+r:s===n-1?.5-r:k;};
 for(let i=0;i<p.count;i++){v.set(at(p.getX(i)),at(p.getY(i)),at(p.getZ(i)));const nx=m.getX(i),ny=m.getY(i),nz=m.getZ(i);
  const u=[nx?v.z*-nx:v.x*(nz<0?-1:1),ny?v.z*-ny:v.y];uv.setXY(i,u[0]+.5,u[1]+.5);
  c.copy(v).clampScalar(-.5+r,.5-r);v.sub(c);if(v.lengthSq()>1e-9){v.normalize();m.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r);}else p.setXYZ(i,c.x,c.y,c.z);}
 return g;
}
/** Crates of the walls and of the corners. Jolt moves them; without Jolt they
 * keep a simpler flight, because a wall decides a lane and must be seen. */
export class SolidView61{
 constructor(scene){
  this.scene=scene;this.geometry=crate61();this.materials={};this.o=new THREE.Object3D();this.time=null;this.solid=null;this.smash=null;this.count=0;
  this.mesh=new THREE.InstancedMesh(this.geometry,new THREE.MeshStandardMaterial(),MAX);this.blank=this.mesh.material;this.mesh.name='Casse 61';this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colour=new THREE.Color();for(let i=0;i<MAX;i++)this.mesh.setColorAt(i,colour.setHSL(.08,.10,.74+(i*37%23)/100));scene.add(this.mesh);
 }
 material(theme){
  const metal=METAL.includes(theme),key=metal?'metallo':'legno';
  return this.materials[key]??=new THREE.MeshStandardMaterial({name:'Cassa di '+key+' 61',map:cratePhoto61('cassa-'+key,true),normalMap:cratePhoto61('cassa-'+key+'-n'),roughness:metal?.46:.82,metalness:metal?.22:0,envMapIntensity:metal?1.5:.7,emissive:metal?0xffd2a0:0xffe2b8,emissiveMap:cratePhoto61('cassa-'+key,true),emissiveIntensity:metal?.55:.22,emissiveIntensity:metal?.35:0});
 }
 async prepare(session){
  this.jolt??=await loadJolt61().catch(error=>{console.warn('Fisica degli oggetti semplificata',error);return null;});
  if(this.closed)return;this.bind(session);
 }
 bind(session){
  this.smash=session.smash;this.track=session.track;this.time=session.elapsed;this.mesh.material=this.material(session.track.theme);
  this.solid?.destroy();this.solid=null;
  try{if(this.jolt)this.solid=new Solid61(this.jolt,session.track,{walls:session.smash?.walls??[],stackSize:STACK,taken:this.taken??[]});}catch(error){console.warn('Fisica degli oggetti semplificata',error);this.jolt=null;}
  if(!this.solid){this.poses=(session.smash?.walls??[]).map(w=>session.track.pose(w.s,w.lane));this.sites=stackSites61(session.track,createLandscape(session.track),undefined,this.taken);}
  this.still=false;this.sign=null;
 }
 update(session,enabled){
  this.mesh.visible=enabled&&this.mesh.count>0;if(!enabled)return;
  if(!this.smash||session.smash!==this.smash)this.bind(session);
  const clock=session.elapsed+(session.celebration||0),dt=Math.min(.05,Math.max(0,clock-this.time));this.time=clock;
  if(dt===0&&this.still)return;this.still=true;
  if(this.solid){
   this.solid.update(session,dt);
   // Everything asleep and nothing raised or taken away: the picture is already right.
   let sign=0,awake=false;for(const w of this.solid.walls)sign+=1e4*w.serial+(w.live?1e8:0);
   for(const b of this.solid.bodies)if(b.on&&!b.kinematic)sign++;awake=!!this.solid.awake;
   const same=sign===this.sign&&!awake&&!this.awake;this.sign=sign;this.awake=awake;if(same)return;
  }
  let n=0;const o=this.o;
  const add=(size)=>{o.scale.setScalar(size);o.updateMatrix();this.mesh.setMatrixAt(n++,o.matrix);};
  if(this.solid){
   for(const w of this.solid.walls)for(const b of w.bricks)if(this.solid.read(b,o.position,o.quaternion))add(SMASH61.piece);
   for(const s of this.solid.stacks)for(const b of s.items)if(this.solid.read(b,o.position,o.quaternion))add(STACK);
  }else{
   const at={};
   this.smash.walls.forEach((w,k)=>{const p=this.poses[k],away=w.back>session.elapsed,t=away?session.elapsed-w.hit.at:0;if(t>2.5)return;
    for(let i=0;i<BRICKS;i++){brickRest61(p,i,at);const a=w.hit?.angle??0,v=away?w.hit.speed*(.4+(i*37%11)/20):0,side=(i%4-1.5)*.5*(away?1:0);
     o.position.set(at.x+(Math.cos(a)*v-Math.sin(a)*side)*t,Math.max(p.z+.0775+.022,at.z+(away?(.6+(i*13%7)*.2)*t-4.9*t*t:0)),at.y+(Math.sin(a)*v+Math.cos(a)*side)*t);o.rotation.set(t*(i%5-2)*4,-at.angle,t*(i%3-1)*5);add(SMASH61.piece);}});
   for(const s of this.sites)for(let i=0;i<10;i++){stackRest61(s,i,STACK,at);o.position.set(at.x,at.z,at.y);o.rotation.set(0,-at.angle,0);add(STACK);}
  }
  this.mesh.count=n;this.mesh.visible=n>0;this.mesh.instanceMatrix.needsUpdate=true;
 }
 destroy(){this.closed=true;this.solid?.destroy();this.solid=null;this.mesh.removeFromParent();this.mesh.dispose();this.geometry.dispose();this.blank.dispose();for(const m of Object.values(this.materials)){m.map?.dispose();m.normalMap?.dispose();m.dispose();}}
}
