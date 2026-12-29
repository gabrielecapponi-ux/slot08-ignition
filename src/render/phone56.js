import * as THREE from 'three';
import {clusterGeometry63} from './detail63.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A phone's processor pays for every separate object it hands to the GPU.
// These joins keep each triangle and finish, and remove most of the errands.
const local=(root,node)=>new THREE.Matrix4().multiplyMatrices(root.matrixWorld.clone().invert(),node.matrixWorld);

/** Everything on a car that casts a shadow becomes one invisible caster. */
export function joinShadows56(root,cell=.0075){
 root.updateMatrixWorld(true);const casters=[],parts=[];
 root.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.castShadow&&!Array.isArray(o.material))casters.push(o);});
 if(casters.length<3)return null;
 for(const o of casters){
  const g=new THREE.BufferGeometry(),p=o.geometry.attributes.position,range=o.geometry.drawRange,index=o.geometry.index;
  if(range.start||Number.isFinite(range.count)&&range.count<(index?.count??p.count))continue;
  const points=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)points.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);
  g.setAttribute('position',new THREE.BufferAttribute(points,3));
  const list=new Uint32Array(index?.count??p.count);for(let i=0;i<list.length;i++)list[i]=index?index.getX(i):i;
  g.setIndex(new THREE.BufferAttribute(list,1));
  const m=local(root,o);g.applyMatrix4(m);
  if(m.determinant()<0)for(let i=0;i<list.length;i+=3)[list[i],list[i+1]]=[list[i+1],list[i]];
  parts.push(g);o.castShadow=false;
 }
 const whole=parts.length?mergeGeometries(parts,false):null;parts.forEach(g=>g.dispose());if(!whole)return null;
 // One texel of a phone's shadow map is nine millimetres: finer steel cannot be seen in it.
 const merged=clusterGeometry63(whole,cell);whole.dispose();
 const mesh=new THREE.Mesh(merged,new THREE.MeshBasicMaterial({name:'Ombra unica 56',colorWrite:false,depthWrite:false,opacity:0}));
 mesh.name='Ombra unica 56';mesh.castShadow=true;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);return mesh;
}
/** Four lamp glasses and four rims of a tail share one draw each. */
export function joinLamps56(root){
 root.updateMatrixWorld(true);
 for(const name of ['Fanale tondo','Cornice fanale']){
  const list=[];root.traverse(o=>{if(o.isMesh&&o.name===name)list.push(o);});if(list.length<2||new Set(list.map(o=>o.material)).size>1)continue;
  const parts=list.map(o=>o.geometry.clone().applyMatrix4(local(root,o))),merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!merged)continue;
  const mesh=new THREE.Mesh(merged,list[0].material);mesh.name=name;mesh.userData={...list[0].userData,ownGeometry:true};root.add(mesh);
  for(const o of list){o.removeFromParent();o.geometry.dispose();}
 }
}
/** Rails of neighbouring lanes travel together, still split along the lap. */
export function joinRails56(root){
 const lanes=new Map(),sections=[];
 root.traverse(o=>{if(o.isMesh&&o.name==='Binario in acciaio spazzolato'&&o.geometry.index){const k=o.geometry.attributes.position;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(o);}});
 if(lanes.size<2)return 0;
 for(const list of lanes.values())list.forEach((o,i)=>(sections[i]??=[]).push(o));
 let saved=0;
 for(const list of sections){
  if(list.length<2||list.some(o=>o.parent!==list[0].parent||o.material!==list[0].material))continue;
  const parts=list.map(o=>{
   const from=o.geometry,seen=new Map(),order=[],index=new Uint32Array(from.index.count);
   for(let i=0;i<index.length;i++){const v=from.index.getX(i);if(!seen.has(v)){seen.set(v,order.length);order.push(v);}index[i]=seen.get(v);}
   const g=new THREE.BufferGeometry();
   for(const [name,a] of Object.entries(from.attributes)){const out=new a.array.constructor(order.length*a.itemSize);order.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)out[i*a.itemSize+k]=a.array[v*a.itemSize+k];});g.setAttribute(name,new THREE.BufferAttribute(out,a.itemSize,a.normalized));}
   g.setIndex(new THREE.BufferAttribute(index,1));o.updateMatrix();return g.applyMatrix4(o.matrix);
  });
  const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!merged)continue;
  merged.computeBoundingSphere();const mesh=new THREE.Mesh(merged,list[0].material);mesh.name=list[0].name;mesh.receiveShadow=list[0].receiveShadow;mesh.matrixAutoUpdate=false;list[0].parent.add(mesh);
  for(const o of list){o.removeFromParent();o.geometry.dispose();}saved+=list.length-1;
 }
 return saved;
}
const KEEP=/lime_enamel|shell63|smoked_glass|livery|fanale|targa|tail55|tail_lens|optical_lens|coral_marking|tyre_pad|print|Ombra/i;
// Steel stays steel when it shares a draw with carbon and cloth: how polished a
// point is travels as the fourth colour value (upper half metal, lower half not).
export const finish63=m=>((m.metalness??0)>.5?.5:0)+Math.min(.98,Math.max(.04,m.roughness??.6))*.5;
function trim63(){
 const m=new THREE.MeshStandardMaterial({name:'Meccanica unita 56',vertexColors:true,roughness:.5,metalness:.5});
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=step(.5,vColor.a)*.92;roughnessFactor=fract(vColor.a*2.);');};
 m.customProgramCacheKey=()=>'trim63';return m;
}
/** Small mechanical parts of a rival: one draw, each with its own colour. */
export function joinTrim56(root){
 root.updateMatrixWorld(true);const list=[],parts=[];
 root.traverseVisible(o=>{
  const m=o.material;if(!o.isMesh||o.isInstancedMesh||Array.isArray(m)||!m.color||m.transparent||m.alphaTest||m.transmission||o.renderOrder||KEEP.test(m.name)||KEEP.test(o.name)||['wheel','stop','headlight'].includes(o.userData.carSurface)||o.children.length)return;
  if(m.emissive&&m.emissiveIntensity>0&&m.emissive.getHex())return;
  // Wheels and rotors turn on their own: they stay separate.
  for(let p=o.parent;p&&p!==root;p=p.parent)if(!/^(PART|MECH)_(?!wheels|tyres|brake)/.test(p.name)&&p.name)return;else if(!p.name)return;
  if(o.parent!==root&&/wheel|tyre|rotor|brake/i.test(o.parent.name))return;list.push(o);
 });
 if(list.length<3)return 0;
 for(const o of list){
  const g=o.geometry.clone();for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);g.morphAttributes={};
  if(!g.attributes.normal)g.computeVertexNormals();const n=g.attributes.position.count;if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));
  const c=o.material.color,rgb=new Float32Array(n*4),finish=finish63(o.material);for(let i=0;i<n;i++)rgb.set([c.r,c.g,c.b,finish],i*4);g.setAttribute('color',new THREE.BufferAttribute(rgb,4));
  for(const k of ['position','normal']){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)){const f=new Float32Array(n*3);for(let i=0;i<n;i++)f.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);g.setAttribute(k,new THREE.BufferAttribute(f,3));}}
  parts.push(g.applyMatrix4(local(root,o)));
 }
 const whole=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!whole)return 0;const merged=clusterGeometry63(whole,.0020);whole.dispose();
 const mesh=new THREE.Mesh(merged,trim63());
 mesh.name='Meccanica unita 56';mesh.receiveShadow=true;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);
 for(const o of list){o.removeFromParent();if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial){let used=false;root.traverse(x=>{if(x.material===o.material)used=true;});if(!used)o.material.dispose();}}
 return list.length-1;
}
const WHEEL_FINISH=new THREE.MeshStandardMaterial({name:'Ruota unita 60',vertexColors:true,roughness:.42,metalness:.55});
// Rubber stays dull and rims stay bright: the finish travels with each vertex.
WHEEL_FINISH.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n float rim60=smoothstep(.05,.16,max(vColor.r,max(vColor.g,vColor.b)));metalnessFactor=mix(.02,.85,rim60);roughnessFactor=mix(.78,.30,rim60);');};
WHEEL_FINISH.customProgramCacheKey=()=>'wheel60';
/** Tyre, rim and hub of one rival wheel turn together: one draw instead of three. */
export function joinWheels60(root){
 const groups=new Map();let saved=0;
 root.traverseVisible(o=>{const m=o.material;if(!o.isMesh||o.isInstancedMesh||Array.isArray(m)||!m.color||m.map||m.transparent||o.children.length||!/wheel/i.test(o.name)||o.parent===root)return;(groups.get(o.parent)??groups.set(o.parent,[]).get(o.parent)).push(o);});
 for(const [parent,list] of groups){
  if(list.length<2)continue;for(const o of list)o.updateMatrix();
  const key=list.map(o=>o.geometry.uuid+o.material.color.getHexString()+o.matrix.elements.map(x=>x.toFixed(5)).join()).join('|'),shelf=list[0].geometry.userData.joined60??=new Map();
  let merged=shelf.get(key);
  if(!merged){
   const parts=list.map(o=>{
    const from=o.geometry,p=from.attributes.position,q=from.attributes.normal,n=p.count,g=new THREE.BufferGeometry(),at=new Float32Array(n*3),up=new Float32Array(n*3),rgb=new Float32Array(n*3),c=o.material.color;
    for(let i=0;i<n;i++){at.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);if(q)up.set([q.getX(i),q.getY(i),q.getZ(i)],i*3);rgb.set([c.r,c.g,c.b],i*3);}
    g.setAttribute('position',new THREE.BufferAttribute(at,3));g.setAttribute('normal',new THREE.BufferAttribute(up,3));g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    g.setIndex(from.index?Array.from({length:from.index.count},(_,i)=>from.index.getX(i)):Array.from({length:n},(_,i)=>i));if(!q)g.computeVertexNormals();return g.applyMatrix4(o.matrix);
   });
   merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!merged)continue;shelf.set(key,merged);
  }
  const mesh=new THREE.Mesh(merged,WHEEL_FINISH);mesh.name='Ruota unita 60';mesh.userData.sharedAssets=true;mesh.receiveShadow=true;parent.add(mesh);
  for(const o of list)o.removeFromParent();saved+=list.length-1;
 }
 return saved;
}
