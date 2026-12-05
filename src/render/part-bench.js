import {texturePigment} from './texture-pigment.js';
import * as THREE from 'three';
import {effectiveParts} from '../game/workshop.js';
import {installHardware} from './atelier.js';
import {installedGroup,mechanicalView} from './installation.js';
import {rasterizeSmoothTriangles} from './software-raster.js';

const stockNames={
 wing:/^GT_(rear_wing|rear_spoiler|wing)/,hood:/^GT_(body$|bonnet)/,lights:/^GT_(headlight|LED|touring_lamp|touring_LED|classic_projector|stage_lamp|trident_light|auxiliary)/,
 wheels:/^GT_(tyre|alloy|wheel_spoke)/,exhaust:/^GT_tailpipe/,aero:/^GT_(splitter|side_skirt|diffuser)/
};
const absent={wing:'Di serie senza alettone separato',exhaust:'Scarico integrato nella carrozzeria'};
export const exactGarageModel=(fleet,id)=>fleet?.exact?fleet.exact(id):fleet?.forChassis?.(id);

// A depth-tested still of the same installed geometry. No second WebGL context.
// A structured result prevents an unavailable/blank frame becoming a cached thumbnail.
export function benchView(canvas,renderer,car,key){
 const ctx=canvas.getContext('2d');
 if(!ctx)return {status:'unavailable',reason:'Anteprima non disponibile',pixels:0};
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const studio=renderer.studio??renderer,group=new THREE.Group(),mechanical=mechanicalView(key);
 let source,select=()=>true,context=false,reason='';
 try{
  if(mechanical){
   if(!studio.kit?.items.has('MECH_'+key+'_'+Math.max(0,Math.min(30,car.upgrades?.[key]??0))))return {status:'loading',reason:'Caricamento del ricambio',pixels:0};
   installHardware(group,car,true,{kit:studio.kit});source=group;select=n=>installedGroup(n)===key;
  }else{
   const variant=effectiveParts(car)[key];
   source=variant?studio.kit?.items.get('PART_'+key+'_'+variant):exactGarageModel(studio.fleet,car.chassis);
   if(!variant)select=n=>stockNames[key]?.test(n.name);
   else if(key==='wheels'&&source?.children.length===4)source=source.children[0];
   if(source&&!variant){
    let found=false;source.traverse(n=>{if(n.isMesh&&select(n))found=true;});
    if(!found){context=true;reason=absent[key]??'Componente integrato nella carrozzeria';select=()=>true;}
   }
  }
  if(!source)return {status:'loading',reason:'Caricamento del modello selezionato',pixels:0};
  const pts=[],faces=[],v=new THREE.Vector3(),edge=new THREE.Vector3(),normal=new THREE.Vector3();
  const sun=new THREE.Vector3(.3,.8,.54).normalize(),softbox=new THREE.Vector3(.18,.50,.85).normalize(),white=new THREE.Color(0xfff6e8);
  const transform=new THREE.Matrix4().makeRotationY(-.55).premultiply(new THREE.Matrix4().makeRotationX(.36));
  source.updateWorldMatrix(true,true);
  source.traverse(node=>{
   if(!node.isMesh||!select(node))return;
   const geo=node.geometry,a=geo.attributes.position,idx=geo.index,offset=pts.length,mat=Array.isArray(node.material)?node.material[0]:node.material;
   const matrix=new THREE.Matrix4().multiplyMatrices(transform,node.matrixWorld),normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix),colors=[];
   const shade=(i,n)=>{
    const c=texturePigment(mat,geo.attributes.uv,i).clone().multiplyScalar(.48+.70*Math.max(0,n.dot(sun)));
    const metal=mat.metalness??0,rough=mat.roughness??.5;
    const highlight=Math.pow(Math.max(0,n.dot(softbox)),7+24*(1-rough));
    c.lerp(white,highlight*(.20+metal*.46));
    const hex=c.getHex();return [hex>>16&255,hex>>8&255,hex&255];
   };
   for(let i=0;i<a.count;i++){
    pts.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(matrix));
    if(geo.attributes.normal)colors.push(shade(i,normal.fromBufferAttribute(geo.attributes.normal,i).applyMatrix3(normalMatrix).normalize()));
   }
   for(let i=0;i<(idx?.count??a.count);i+=3){
    const ia=offset+(idx?idx.getX(i):i),ib=offset+(idx?idx.getX(i+1):i+1),ic=offset+(idx?idx.getX(i+2):i+2);
    let rgb;if(!colors.length)rgb=shade(ia-offset,v.subVectors(pts[ib],pts[ia]).cross(edge.subVectors(pts[ic],pts[ia])).normalize());
    faces.push({ia,ib,ic,colors:rgb?[rgb,rgb,rgb]:[colors[ia-offset],colors[ib-offset],colors[ic-offset]]});
   }
  });
  if(!pts.length)return {status:'unavailable',reason:'Geometria del ricambio non disponibile',pixels:0};
  const box=new THREE.Box3().setFromPoints(pts),size=box.getSize(v),scale=Math.min(w*.88/(size.x||1),h*.81/(size.y||1)),center=box.getCenter(new THREE.Vector3());
  for(const p of pts){p.x=(p.x-center.x)*scale+w/2;p.y=(center.y-p.y)*scale+h/2;p.z=-p.z;}
  const image=ctx.createImageData(w,h);rasterizeSmoothTriangles(image,pts,faces);
  let pixels=0;for(let i=3;i<image.data.length;i+=4)if(image.data[i])pixels++;
  if(!pixels)return {status:'unavailable',reason:'Anteprima del ricambio non disponibile',pixels:0};
  ctx.putImageData(image,0,0);return {status:context?'context':'ready',reason,pixels,source:source.uuid};
 }catch(error){return {status:'unavailable',reason:'Anteprima temporaneamente non disponibile',pixels:0,error};}
 finally{
  const geometries=new Set(),materials=new Set();
  group.traverse(n=>{if(n.userData.ownGeometry)geometries.add(n.geometry);if(n.userData.ownMaterial)for(const m of [].concat(n.material))materials.add(m);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }
}
