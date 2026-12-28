import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {parseCompressedKit} from './asset-kit.js';

// Animals and machines animated in Blender. Each file carries twelve shape keys
// that form one loop; they become a small texture, so every copy of a species
// moves on its own time and the whole flock is still one draw call.
export const LIVING59=Object.freeze({
 playroom:[{kind:'biplane',count:1,scale:1.05,path:'circuit',height:2.5,speed:2.3,beat:9}],
 garden:[{kind:'butterfly',count:7,compact:5,scale:.27,path:'flutter',height:.72,speed:.55,beat:3.1}],
 seaside:[{kind:'seagull',count:6,compact:4,scale:1.05,path:'glide',height:3.1,speed:2.5,beat:.95}],
 orbital:[{kind:'satellite',count:1,scale:2.3,path:'drift',height:5.6,speed:.5,beat:0}],
 underwater:[{kind:'blue_tang',count:11,compact:7,scale:.46,path:'school',height:1.5,speed:1.05,beat:1.5},{kind:'clownfish',count:6,compact:4,scale:.34,path:'school',height:.9,speed:.8,beat:1.9,shift:2.4},{kind:'turtle',count:2,compact:1,scale:1.5,path:'glide',height:2.7,speed:.7,beat:.42}],
 arcade:[{kind:'camera_drone',count:1,scale:.62,path:'circuit',height:2.1,speed:1.5,beat:11}],
 paddock:[{kind:'camera_drone',count:2,compact:1,scale:.72,path:'circuit',height:2.3,speed:2.1,beat:11}],
 galleon:[{kind:'seagull',count:7,compact:4,scale:1.0,path:'glide',height:3.3,speed:2.3,beat:.9}]
});
const fileOf=(kind,zip)=>zip?new URL('../../assets/living59/'+kind+'.glb.gz?v=59.0.0',import.meta.url).href:new URL('../../assets/living59/'+kind+'.glb?v=59.0.0',import.meta.url).href;
export async function fetchKind(kind){
 try{if(typeof DecompressionStream==='undefined')throw Error('gzip');const r=await fetch(fileOf(kind,true));if(!r.ok)throw Error('Creatura: '+r.status);return await parseCompressedKit(await r.arrayBuffer());}
 catch{return new GLTFLoader().loadAsync(fileOf(kind,false));}
}
/** Shape keys → one row per frame of absolute positions. */
export function motionTexture(geometry){
 const base=geometry.attributes.position,keys=geometry.morphAttributes.position??[],relative=geometry.morphTargetsRelative,frames=keys.length+1,data=new Uint16Array(base.count*frames*4),half=THREE.DataUtils.toHalfFloat;
 for(let f=0;f<frames;f++){const key=f?keys[f-1]:null;for(let i=0;i<base.count;i++){const at=(f*base.count+i)*4;
  for(let c=0;c<3;c++){const b=base.getComponent(i,c);data[at+c]=half(key?key.getComponent(i,c)+(relative?b:0):b);}data[at+3]=half(1);}}
 const t=new THREE.DataTexture(data,base.count,frames,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;t.name='Movimento 59';
 geometry.morphAttributes={};geometry.morphTargetsRelative=false;return{texture:t,frames};
}
/** Whirring blades jump from pose to pose; living bodies blend between them. */
export function animateMaterial(material,motion,clock,blend){
 material.onBeforeCompile=shader=>{
  shader.uniforms.motion59={value:motion.texture};shader.uniforms.clock59=clock;
  shader.vertexShader='uniform highp sampler2D motion59;uniform float clock59;attribute vec2 beat59;\n'+shader.vertexShader.replace('#include <begin_vertex>',`float at59=fract(clock59*beat59.y+beat59.x)*${motion.frames.toFixed(1)};
   int a59=int(at59),b59=(a59+1)%${motion.frames};
   vec3 transformed=mix(texelFetch(motion59,ivec2(gl_VertexID,a59),0).xyz,texelFetch(motion59,ivec2(gl_VertexID,b59),0).xyz,${blend?'fract(at59)':'0.'});`);
 };
 material.customProgramCacheKey=()=>'vivi59-'+motion.frames+blend;return material;
}
const wrap=(v,n)=>((v%n)+n)%n;
/** Where every animal is at a given time; no state, so a paused race is still. */
export function planLiving59(track,entry,count,seed=1){
 const b=track.bounds,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,hw=(b.maxX-b.minX)/2,hh=(b.maxY-b.minY)/2;let top=0;
 for(let i=0;i<200;i++)top=Math.max(top,track.sample(track.length*i/200).z);
 let s=(track.career?.round??track.index??0)*977+seed*131+7;const random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 const marine=track.theme==='underwater',dome=Math.hypot(hw,hh)+2.4,turn=random()<.5?-1:1;
 return Array.from({length:count},(_,i)=>{
  const r=[random(),random(),random(),random()];
  if(entry.path==='flutter'){
   const p=track.sample(track.length*((i+.15+r[0]*.5)/count)),side=r[1]<.5?-1:1,off=side*(1.55+(track.extraWidth??0)+r[2]*.9);
   return{phase:r[3],place(t,o){const w=t*entry.speed+r[0]*40;o.set(p.x+p.nx*off+Math.sin(w*.9)*.62+Math.sin(w*2.3)*.2,p.z+entry.height+r[1]*.4+Math.sin(w*1.7)*.18,p.y+p.ny*off+Math.cos(w*.7)*.62+Math.sin(w*1.9)*.22);}};
  }
  if(entry.path==='drift'){const a=r[0]*Math.PI*2;return{phase:0,drift:true,place(t,o){const w=a+t*.006*entry.speed;o.set(cx+Math.cos(w)*(hw+10),top+entry.height+4+Math.sin(t*.05)*.5,cy+Math.sin(w)*(hh+10));}};}
  // Rings stay clear of every loop: outside the course, or above the highest deck.
  const school=entry.path==='school',outside=marine?dome+1.7+(entry.shift??0)*.4:0;
  const rx=marine?outside+(school?r[1]*1.1:1.4+i*1.2):hw*(.55+.5*r[0]),ry=marine?rx:hh*(.55+.5*r[1]),height=marine?entry.height+(school?(r[2]-.5)*1.1:i*.8):top+entry.height+r[2]*1.6;
  const length=Math.PI*(3*(rx+ry)-Math.sqrt((3*rx+ry)*(rx+3*ry)))||1,start=(school?(entry.shift??0)+(i/count+r[3]*.06)*Math.min(2.2,count*1.0/rx*2):i/count*Math.PI*2+r[3]*.7);
  return{phase:r[3],place(t,o){const w=turn*(start+t*entry.speed*(school?1:.86+.28*r[2])*Math.PI*2/length);o.set(cx+Math.cos(w)*rx+(marine?0:Math.sin(w*3+i)*hw*.08),height+Math.sin(t*.45+i*1.7)*(school?.10:.28),cy+Math.sin(w)*ry+(marine?0:Math.cos(w*2+i)*hh*.08));}};
 });
}
export async function createLiving59(track,{compact=false}={}){
 const root=new THREE.Group();root.name='Creature 59';const clock={value:0},flocks=[];let time=0,disposed=false;
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 const loaded=await Promise.allSettled((LIVING59[track.theme]??[]).map(async(entry,index)=>({entry,index,asset:await fetchKind(entry.kind)})));
 for(const result of loaded){
  if(result.status!=='fulfilled')continue; // scenery that lives is a gift: a race never waits or fails for it
  const {entry,index,asset}=result.value;let source=null;asset.scene.traverse(o=>{if(o.isMesh)source??=o;});if(!source)continue;
  const count=compact?entry.compact??entry.count:entry.count,plans=planLiving59(track,entry,count,index+1),geometry=source.geometry,motion=motionTexture(geometry),material=animateMaterial(source.material,motion,clock,!['biplane','camera_drone'].includes(entry.kind));
  material.envMapIntensity=.85;const beat=new Float32Array(count*2);plans.forEach((p,i)=>{beat[i*2]=p.phase;beat[i*2+1]=entry.beat*(.92+.16*p.phase);});geometry.setAttribute('beat59',new THREE.InstancedBufferAttribute(beat,2));
  const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name='Vivo '+entry.kind;mesh.frustumCulled=false;mesh.castShadow=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(mesh);flocks.push({entry,plans,mesh,motion});
 }
 const at=new THREE.Vector3(),next=new THREE.Vector3(),o=new THREE.Object3D();o.rotation.order='YXZ';
 const pose=()=>{for(const {entry,plans,mesh} of flocks){plans.forEach((p,i)=>{
  p.place(time,at);p.place(time+.12,next);next.sub(at);const flat=Math.hypot(next.x,next.z)||1e-6,yaw=Math.atan2(next.x,next.z);p.place(time+.5,o.position);o.position.sub(at);
  const bend=wrap(Math.atan2(o.position.x,o.position.z)-yaw+Math.PI,Math.PI*2)-Math.PI;
  o.position.copy(at);o.scale.setScalar(entry.scale*(.88+.24*p.phase));
  if(p.drift)o.rotation.set(.35,time*.05,.25);else o.rotation.set(THREE.MathUtils.clamp(-Math.atan2(next.y,flat),-.4,.4),yaw,THREE.MathUtils.clamp(-bend*1.6,-.55,.55));
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.instanceMatrix.needsUpdate=true;}};
 pose();
 return{root,flocks,update(dt,running){if(disposed||still||!running)return;time+=Math.min(.1,dt);clock.value=time;pose();},
  destroy(){if(disposed)return;disposed=true;root.removeFromParent();for(const {mesh,motion} of flocks){motion.texture.dispose();mesh.geometry.dispose();for(const v of Object.values(mesh.material))if(v?.isTexture){v.image?.close?.();v.dispose();}mesh.material.dispose();mesh.dispose();}root.clear();}};
}
