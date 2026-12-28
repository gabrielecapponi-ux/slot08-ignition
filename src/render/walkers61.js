import * as THREE from 'three';
import {createLandscape} from '../track/landscape.js';
import {animateMaterial,fetchKind,motionTexture} from './living59.js';

// Animals that walk. Their routes were found by Recast & Detour on a map of the
// real obstacles of each circuit (scripts/nav61.mjs): road, props, crates and
// buildings. The legs follow the metres walked, so the feet never slide.
export const WORLDS61=Object.freeze({
 playroom:[{kind:'mouse',count:2,scale:.44,speed:.62,stride:.42,rest:2.2}],
 garden:[{kind:'hedgehog',count:2,scale:.50,speed:.30,stride:.17,rest:3.2}],
 seaside:[{kind:'crab',count:3,scale:.44,speed:.42,stride:.16,rest:2.6,sideways:true}],
 orbital:[{kind:'mouse',count:1,scale:.44,speed:.62,stride:.42,rest:2.2}],
 underwater:[{kind:'crab',count:3,scale:.60,speed:.34,stride:.21,rest:2.8,sideways:true}],
 arcade:[{kind:'mouse',count:2,scale:.44,speed:.70,stride:.42,rest:1.8}],
 paddock:[{kind:'mouse',count:2,scale:.44,speed:.66,stride:.42,rest:2.0}],
 galleon:[{kind:'crab',count:3,scale:.44,speed:.42,stride:.16,rest:2.6,sideways:true}]
});
let routes=null;
const loadRoutes=()=>routes??=fetch(new URL('../../assets/nav61/routes.json?v=61.0.0',import.meta.url).href).then(r=>{if(!r.ok)throw Error('Percorsi: '+r.status);return r.json();}).catch(error=>{routes=null;throw error;});
/** Closed route [x,y,x,y…] → corners rounded by at most 18 cm, walked by metres. */
export function route61(flat){
 const p=[];for(let i=0;i<flat.length;i+=2){const q=[flat[i],flat[i+1]],l=p.at(-1);if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>.05)p.push(q);}
 while(p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.05)p.pop();
 const out=[];p.forEach((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],toward=(q)=>{const d=Math.hypot(q[0]-b[0],q[1]-b[1]),k=Math.min(.18,d*.45)/d;return[b[0]+(q[0]-b[0])*k,b[1]+(q[1]-b[1])*k];},s=toward(a),e=toward(c);
  for(let k=0;k<=5;k++){const t=k/5,u=1-t;out.push([u*u*s[0]+2*u*t*b[0]+t*t*e[0],u*u*s[1]+2*u*t*b[1]+t*t*e[1]]);}});
 const at=[0];for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length];at.push(at[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
 const length=at.at(-1);
 return{length,place(d,o){d=((d%length)+length)%length;let lo=0,hi=out.length;while(hi-lo>1){const m=(lo+hi)>>1;if(at[m]<=d)lo=m;else hi=m;}const a=out[lo],b=out[(lo+1)%out.length],t=(d-at[lo])/((at[lo+1]-at[lo])||1);o.x=a[0]+(b[0]-a[0])*t;o.y=a[1]+(b[1]-a[1])*t;return o;}};
}
/** Seconds → metres: a walk of 1.6–3.4 m, a rest, another walk; no state. */
export function walk61(entry,length,seed=1){
 let s=seed*7919+31;const random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},legs=[];let time=0,far=0;
 while(far<length-.01){let d=Math.min(length-far,1.6+random()*1.8);if(length-far-d<.8)d=length-far;const move=d/entry.speed+.35,rest=entry.rest*(.4+1.1*random());legs.push({time,far,d,move});time+=move+rest;far+=d;}
 return{period:time,at(t){const laps=Math.floor(t/time);t-=laps*time;let leg=legs[0];for(const l of legs)if(l.time<=t)leg=l;const u=Math.min(1,(t-leg.time)/leg.move);
  // Constant pace in the middle, gentle at both ends.
  const a=.12,v=1/(1-a),q=u<a?v*u*u/(2*a):u>1-a?1-v*(1-u)*(1-u)/(2*a):v*(u-a/2);return laps*length+leg.far+leg.d*q;}};
}
function blob(){const n=32,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-15.5,y-15.5)/15.5;d[(y*n+x)*4+3]=Math.round(195*Math.max(0,1-r)**1.4);}const t=new THREE.DataTexture(d,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
export async function createWalkers61(track,{compact=false}={}){
 const entries=WORLDS61[track.theme],id=track.career?.id,root=new THREE.Group();root.name='Animali a terra 61';
 const list=entries&&id!=null?(await loadRoutes())[id]:null;if(!list?.length)return null;
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,field=createLandscape(track),marine=track.theme==='underwater',floor=(x,y)=>marine?-1.65:field.height(x,y)-.024;
 const packs=[],clock={value:0};let from=0,time=0,disposed=false;
 for(const entry of entries){
  const mine=list.slice(from,from+entry.count);from+=entry.count;if(!mine.length)continue;
  const asset=await fetchKind(entry.kind);let source=null;asset.scene.traverse(o=>{if(o.isMesh)source??=o;});if(!source)continue;
  const geometry=source.geometry,motion=motionTexture(geometry),material=animateMaterial(source.material,motion,clock,true);material.envMapIntensity=.8;geometry.computeBoundingBox();const foot=geometry.boundingBox.min.y,wide=geometry.boundingBox.getSize(new THREE.Vector3());
  const beat=new THREE.InstancedBufferAttribute(new Float32Array(mine.length*2),2);beat.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('beat59',beat);
  const mesh=new THREE.InstancedMesh(geometry,material,mine.length);mesh.name='Cammina '+entry.kind;mesh.frustumCulled=false;mesh.castShadow=!compact;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blob(),color:'#0b0c0e',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),mine.length);shade.name='Ombra '+entry.kind;shade.frustumCulled=false;shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(shade,mesh);packs.push({entry,mesh,shade,motion,beat,foot,wide,walkers:mine.map((flat,i)=>{const route=route61(flat);return{route,walk:walk61(entry,route.length,(id+1)*13+i),start:i*7.3+(id%7)*2.1};})});
 }
 const a={},b={},c={},o=new THREE.Object3D();
 const pose=()=>{for(const {entry,mesh,shade,beat,foot,wide,walkers} of packs){walkers.forEach((w,i)=>{const d=w.walk.at(time+w.start),k=entry.scale;w.route.place(d,a);w.route.place(d-.14,b);w.route.place(d+.14,c);
   const yaw=Math.atan2(c.x-b.x,c.y-b.y)+(entry.sideways?Math.PI/2:0),z=floor(a.x,a.y);
   o.rotation.set(0,yaw,0);o.position.set(a.x,z-foot*k,a.y);o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);beat.setXY(i,d/entry.stride,0);
   o.position.y=z+.003;o.scale.set(wide.x*k*1.15,1,wide.z*k*1.15);o.updateMatrix();shade.setMatrixAt(i,o.matrix);});mesh.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=beat.needsUpdate=true;}};
 pose();
 return{root,packs,update(dt,running){if(disposed||still||!running)return;time+=Math.min(.1,dt);pose();},
  destroy(){if(disposed)return;disposed=true;root.removeFromParent();for(const {mesh,shade,motion} of packs){motion.texture.dispose();for(const m of[mesh,shade]){m.geometry.dispose();for(const v of Object.values(m.material))if(v?.isTexture){v.image?.close?.();v.dispose();}m.material.dispose();m.dispose();}}root.clear();}};
}
