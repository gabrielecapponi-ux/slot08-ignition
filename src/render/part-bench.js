import {texturePigment} from './texture-pigment.js';
import * as THREE from 'three';
import {effectiveParts} from '../game/workshop.js';
import {vividPaint} from './paint-finish.js';
import {installHardware} from './atelier.js';
import {installedGroup,mechanicalView} from './installation.js';
import {fitBrakeMounts} from './assembly48.js';
import {photographParts,studioEnvironment} from './studio60.js';
import {drawPartPhoto61} from './part-photos61.js';
import {rasterizeSmoothTriangles} from './software-raster.js';

const stockNames={
 wing:/^GT_(rear_wing|rear_spoiler|wing)/,hood:/^GT_(body$|bonnet)/,lights:/^GT_(headlight|LED|touring_lamp|touring_LED|classic_projector|stage_lamp|trident_light|auxiliary)/,
 wheels:/^GT_(tyre|alloy|wheel_spoke)/,exhaust:/^GT_tailpipe/,aero:/^GT_(splitter|front_splitter|side_skirt|diffuser)/
};
const absent={wing:'Di serie senza alettone separato',exhaust:'Scarico integrato nella carrozzeria'};
export const exactGarageModel=(fleet,id)=>fleet?.exact?fleet.exact(id):fleet?.forChassis?.(id);

// A still-only studio approximation. Conductors reflect their pigment; a
// copper winding must not turn white under the same box light as aluminium.
const keyLight=new THREE.Vector3(-.25,.78,.57).normalize();
const rimLight=new THREE.Vector3(.82,.24,.52).normalize();
export function studioPartShade(pigment,n,material){
 const rough=Math.max(.08,Math.min(.95,material.roughness??.5)),metal=Math.max(0,Math.min(1,material.metalness??0));
 const diffuse=.36+.64*Math.max(0,n.dot(keyLight))+.12*Math.max(0,n.dot(rimLight));
 const box=Math.pow(Math.max(0,1-Math.abs(n.y*.78+n.x*.22-.55)/(rough*.32+.08)),2);
 const strip=Math.pow(Math.max(0,1-Math.abs(n.x*.85-n.y*.12-.48)/(rough*.27+.06)),2);
 const view=Math.max(0,n.z),fresnel=.04+.96*(1-view)**5;
 const spec=(box*.50+strip*.24)*(1-rough*.65),base=diffuse*(1-metal*.48)+metal*.23;
 const result=new THREE.Color();
 for(const c of ['r','g','b']){
  const tint=metal*pigment[c]+(1-metal)*(.15+fresnel*.12);
  const value=pigment[c]*base+tint*spec;
  result[c]=Math.max(0,Math.min(1,value));
 }
 return result;
}

// A depth-tested still of the same installed geometry. No second WebGL context.
// A structured result prevents an unavailable/blank frame becoming a cached thumbnail.
export function benchView(canvas,renderer,car,key){
 const ctx=canvas.getContext('2d');
 if(!ctx)return {status:'unavailable',reason:'Anteprima non disponibile',pixels:0};
 const photo=drawPartPhoto61(canvas,car,key);if(photo)return photo;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const studio=renderer.studio??renderer,group=new THREE.Group(),mechanical=mechanicalView(key),look=effectiveParts(car);
 let source,select=()=>true,context=false,reason='',stockLight=false,stockAero=false;
 try{
  if(mechanical){
   if(!studio.kit?.items.has('MECH_'+key+'_'+Math.max(0,Math.min(30,car.upgrades?.[key]??0))))return {status:'loading',reason:'Caricamento del ricambio',pixels:0};
   installHardware(group,car,true,{kit:studio.kit});if(key==='brake')fitBrakeMounts(group,null);source=group;select=n=>installedGroup(n)===key;
   if(key==='brake'){
    let legacyPads=false;group.traverse(n=>{if(n.isMesh&&/caliper/i.test(n.material?.name??''))legacyPads=true;});
    reason=legacyPads?'Scheda e quattro pinze ravvicinate sul banco':'Controller elettrico del freno motore';
   }
  }else{
   const variant=look[key];
   if(key==='tyres'){source=studio.kit?.items.get('PART_tyres_'+(variant||0));}
   else{
   source=variant?studio.kit?.items.get('PART_'+key+'_'+variant):exactGarageModel(studio.fleet,car.chassis);
   if(!variant){select=n=>stockNames[key]?.test(n.name);stockLight=key==='lights';stockAero=key==='aero';}
   else if(key==='wheels'&&source?.children.length===4)source=source.children[0];
   }
   if(source&&!variant&&key!=='tyres'){
    let found=false;source.traverse(n=>{if(n.isMesh&&select(n))found=true;});
    if(!found){context=true;reason=absent[key]??'Componente integrato nella carrozzeria';select=()=>true;}
   }
  }
  if(!source)return {status:'loading',reason:'Caricamento del modello selezionato',pixels:0};
  const live=studio.renderer?.isWebGLRenderer&&!studio.contextLost,pieces=[];
  const pts=[],faces=[],v=new THREE.Vector3(),edge=new THREE.Vector3(),normal=new THREE.Vector3();
  const pitch=stockLight ? .23 : stockAero&&!context ? .85 : .36;
  const transform=new THREE.Matrix4().makeRotationY(stockLight?-1.18:-.55).premultiply(new THREE.Matrix4().makeRotationX(pitch));
  source.updateWorldMatrix(true,true);
  let detailBox;
  if(stockLight){
   // A pair of narrow lenses is mostly empty space. Frame one real lens from
   // the front, retaining the actual body behind its transparent surface.
   // Reflector nodes can share a material with trim across the whole car, so
   // their bounds must never determine the macro's framing.
   const lens=new THREE.Box3();
   source.traverse(n=>{
    if(!n.isMesh||!/^GT_headlight_lens/.test(n.name))return;
    const positions=n.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
     v.fromBufferAttribute(positions,i).applyMatrix4(n.matrixWorld);
     if(v.z>0)lens.expandByPoint(v.applyMatrix4(transform));
    }
   });
   if(!lens.isEmpty()){
    detailBox=lens.clone();const size=lens.getSize(new THREE.Vector3()),center=lens.getCenter(new THREE.Vector3());
    detailBox.setFromCenterAndSize(center,new THREE.Vector3(Math.max(.022,size.x*1.65),Math.max(.014,size.y*1.65),size.z));
    select=()=>true;context=true;reason='Faro di serie, dettaglio sulla carrozzeria';
   }
  }
  let brakeCentres;
  if(mechanical&&key==='brake'){
   const boxes=Array.from({length:4},()=>new THREE.Box3());
   source.traverse(node=>{if(!node.isMesh||!/caliper/i.test(node.material.name))return;
    const positions=node.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){v.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);boxes[2*Number(v.x>.02)+Number(v.z>0)].expandByPoint(v);}
   });
   brakeCentres=boxes.map(box=>box.getCenter(new THREE.Vector3()));
  }
  source.traverse(node=>{
   if(!node.isMesh||!select(node))return;
   const geo=node.geometry,a=geo.attributes.position,idx=geo.index,offset=pts.length,mat=Array.isArray(node.material)?node.material[0]:node.material;
   const matrix=new THREE.Matrix4().multiplyMatrices(transform,node.matrixWorld),normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix),colors=[];
   const shade=(i,n)=>{
    const pigment=mat.name.startsWith('MAT_lime_enamel')?vividPaint(car.color??look.paint):texturePigment(mat,geo.attributes.uv,i);
    const c=studioPartShade(pigment,n,mat),hex=c.getHex();return [hex>>16&255,hex>>8&255,hex&255];
   };
   for(let i=0;i<a.count;i++){
    const point=new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(node.matrixWorld);
    if(mechanical&&key==='brake'&&/caliper/i.test(mat.name)){
     // Translate each real caliper beside the controller for inspection. Keep
     // dimensions and four-piece count; installed/race coordinates stay intact.
     const front=point.x>.02,side=Math.sign(point.z),centre=brakeCentres[2*Number(front)+Number(side>0)];
     point.x+=(front?.057:.021)-centre.x;point.y-=.022;point.z+=side*.022-centre.z;
    }
    pts.push(point.applyMatrix4(transform));
    if(!live&&geo.attributes.normal)colors.push(shade(i,normal.fromBufferAttribute(geo.attributes.normal,i).applyMatrix3(normalMatrix).normalize()));
   }
   if(live){
    const position=new Float32Array(a.count*3),own=geo.attributes.normal,turned=own?new Float32Array(a.count*3):null;
    for(let i=0;i<a.count;i++){pts[offset+i].toArray(position,i*3);if(own)normal.fromBufferAttribute(own,i).applyMatrix3(normalMatrix).normalize().toArray(turned,i*3);}
    pieces.push({position,normal:turned,uv:geo.attributes.uv?.clone(),index:idx?.clone(),material:mat,color:mat.name.startsWith('MAT_lime_enamel')?vividPaint(car.color??look.paint):null});return;
   }
   for(let i=0;i<(idx?.count??a.count);i+=3){
    const ia=offset+(idx?idx.getX(i):i),ib=offset+(idx?idx.getX(i+1):i+1),ic=offset+(idx?idx.getX(i+2):i+2);
    let rgb;if(!colors.length)rgb=shade(ia-offset,v.subVectors(pts[ib],pts[ia]).cross(edge.subVectors(pts[ic],pts[ia])).normalize());
    faces.push({ia,ib,ic,opacity:mat.transparent?mat.opacity:1,colors:rgb?[rgb,rgb,rgb]:[colors[ia-offset],colors[ib-offset],colors[ic-offset]]});
   }
  });
  if(!pts.length)return {status:'unavailable',reason:'Geometria del ricambio non disponibile',pixels:0};
  if(live){
   studio.studioLight??=studioEnvironment(studio.renderer);
   const shot=photographParts(studio.renderer,studio.studioLight.texture,pieces,detailBox??new THREE.Box3().setFromPoints(pts),w,h);
   if(!shot.pixels)return {status:'unavailable',reason:'Anteprima del ricambio non disponibile',pixels:0};
   ctx.putImageData(shot.image,0,0);studio.dirty=true;
   return {status:context?'context':'ready',reason,pixels:shot.pixels,source:source.uuid};
  }
  const box=detailBox??new THREE.Box3().setFromPoints(pts),size=box.getSize(v),scale=Math.min(w*.88/(size.x||1),h*.81/(size.y||1)),center=box.getCenter(new THREE.Vector3());
  for(const p of pts){p.x=(p.x-center.x)*scale+w/2;p.y=(center.y-p.y)*scale+h/2;p.z=-p.z;}
  const image=ctx.createImageData(w,h);rasterizeSmoothTriangles(image,pts,faces,{occlusion:{radius:Math.max(2,Math.min(6,Math.round(h/80))),depthRadius:Math.max(.0008,size.z*.09),strength:.23}});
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
