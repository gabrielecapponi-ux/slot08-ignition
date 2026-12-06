import * as THREE from 'three';
import {wheelMounts} from './assembly48.js';

// Mount-time work only. Templates stay shared; only the fitted aero/bonnet
// buffers are private. The shape of optics, pipes, spokes and intakes is rigid.
const frames=new WeakMap(),DOWN=new THREE.Vector3(0,-1,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function localBounds(source,accept,minX=-Infinity){
 const box=new THREE.Box3(),point=new THREE.Vector3(),matrix=new THREE.Matrix4();
 source.updateWorldMatrix(true,true);
 const inverse=new THREE.Matrix4().copy(source.matrixWorld).invert();
 source.traverse(node=>{if(!node.isMesh||!accept(node))return;
  matrix.multiplyMatrices(inverse,node.matrixWorld);
  const a=node.geometry.attributes.position;
  for(let i=0;i<a.count;i++){point.fromBufferAttribute(a,i).applyMatrix4(matrix);if(point.x>=minX)box.expandByPoint(point);}
 });return box;
}
export function exteriorMounts(source){
 if(!source)return null;
 if(frames.has(source))return frames.get(source);
 const mounts=wheelMounts(source);if(!mounts)return null;
 const paint=n=>/^GT_body/i.test(n.name)&&n.material?.name?.startsWith('MAT_lime_enamel');
 const body=localBounds(source,paint);if(body.isEmpty())return null;
 const glass=localBounds(source,n=>/^GT_glazing/.test(n.name));
 const nose=localBounds(source,paint,(mounts[2].center.x+mounts[3].center.x)/2+.02);
 const inverse=new THREE.Matrix4().copy(source.matrixWorld).invert(),panels=[],outline=[];
 source.traverse(node=>{
  if(!node.isMesh||!(paint(node)||/^GT_roof$|^GT_BodyHoodTopgrill/.test(node.name)))return;
  const proxy=new THREE.Mesh(node.geometry,node.material);
  proxy.matrixAutoUpdate=false;proxy.matrix.multiplyMatrices(inverse,node.matrixWorld);
  proxy.updateMatrixWorld(true);panels.push(proxy);if(paint(node))outline.push(proxy);
 });
 const ray=new THREE.Raycaster(),origin=new THREE.Vector3(),heights=new Map();
 const surface=(x,z)=>{
  const key=x.toFixed(6)+','+z.toFixed(6);if(heights.has(key))return heights.get(key);
  ray.set(origin.set(x,body.max.y+.2,z),DOWN);const y=ray.intersectObjects(panels,false)[0]?.point.y??null;
  // Bounded per immutable source. Repeated rival/garage builds reuse contacts.
  if(heights.size<2048)heights.set(key,y);return y;
 };
 const fronts=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 const frontAt=z=>{
  const key=z.toFixed(6);if(fronts.has(key))return fronts.get(key);let front=-Infinity;
  const edge=(u,v)=>{if(z<Math.min(u.z,v.z)-1e-8||z>Math.max(u.z,v.z)+1e-8)return;
   if(Math.abs(v.z-u.z)<1e-9){front=Math.max(front,u.x,v.x);return;}
   front=Math.max(front,u.x+(v.x-u.x)*(z-u.z)/(v.z-u.z));
  };
  for(const node of outline){const g=node.geometry,p=g.attributes.position,index=g.index;
   for(let i=0;i<(index?.count??p.count);i+=3){
    a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(node.matrixWorld);
    b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(node.matrixWorld);
    c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(node.matrixWorld);
    edge(a,b);edge(b,c);edge(c,a);
   }
  }
  const result=Number.isFinite(front)?front:null;if(fronts.size<64)fronts.set(key,result);return result;
 };
 const width=body.max.z-body.min.z,scale=clamp(width/.166,.55,1.15);
 const frame={body,glass,nose,mounts,scale,surface,frontAt,hoodStart:Math.max(body.min.x+(body.max.x-body.min.x)*.55,glass.isEmpty()?.035:glass.max.x+.003),hoodEnd:body.max.x-.007};
 frames.set(source,frame);return frame;
}
function rigid(part,scale,origin,target,angle=0){
 part.scale.setScalar(scale);part.rotation.z=angle;
 const pivot=new THREE.Vector3(...origin).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0,0,1),angle);
 part.position.set(...target).sub(pivot);part.updateMatrixWorld(true);
}
function privateVertices(part,transform){
 part.updateMatrixWorld(true);
 const inverse=new THREE.Matrix4().copy(part.matrixWorld).invert(),matrix=new THREE.Matrix4(),back=new THREE.Matrix4(),p=new THREE.Vector3();
 part.traverse(node=>{if(!node.isMesh)return;
  const previous=node.geometry,geometry=previous.clone(),positions=geometry.attributes.position;
  matrix.multiplyMatrices(inverse,node.matrixWorld);back.copy(matrix).invert();
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(matrix);transform(p,node);p.applyMatrix4(back);positions.setXYZ(i,p.x,p.y,p.z);
  }
  positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  node.geometry=geometry;if(node.userData.ownGeometry)previous.dispose();node.userData.ownGeometry=true;
 });
}
function fitHood(part,f){
 const bounds=new THREE.Box3().setFromObject(part),height=Math.max(0,bounds.max.y-.0705);
 const cap=clamp((f.body.max.y-f.body.min.y)*.18,.006,.013);
 // High scoops keep their whole authored aspect ratio but cannot tower over a
 // low prototype. Flat vent plates and the shallow NACA ducts are unaffected.
 const tall=height>.020,scale=Math.min(f.scale,(f.hoodEnd-f.hoodStart)/.091,tall?cap/height:Infinity),x=(f.hoodStart+f.hoodEnd)/2;
 const y=f.surface(x,0)??f.body.max.y*.64;
 const a=f.surface(x-.015*scale,0)??y,b=f.surface(x+.015*scale,0)??y;
 const angle=Math.atan2(b-a,.03*scale);
 rigid(part,scale,[.077,.0705,0],[x,y+.00035,0],angle);
 const matrix=part.matrix.clone(),inverse=matrix.clone().invert();
 // Only the thin adapter plate conforms to the bonnet; the machined scoops,
 // trumpets and louvers retain their authored aspect ratios and detail.
 privateVertices(part,p=>{if(p.y>.07351||p.x<.0314||p.x>.1226||Math.abs(p.z)>.0356)return;
  const offset=(p.y-.0705)*scale;p.applyMatrix4(matrix);
  const height=f.surface(p.x,p.z);if(height!==null)p.y=height+.00035+offset;
  p.applyMatrix4(inverse);
 });
 part.userData.fitting50={kind:'hood',start:f.hoodStart,end:f.hoodEnd,scale,protrusion:height*scale,protrusionLimit:tall?cap:null};
}
function fitAero(part,f){
 const level=Number(part.name.split('_').at(-1)),scale=f.scale;
 const frontScale=Math.min(scale,((f.nose.isEmpty()?f.body:f.nose).max.z-(f.nose.isEmpty()?f.body:f.nose).min.z+.006)/(.167+level*.003));
 const archLevel=[3,5,7,10].includes(level);
 // The authored rear reference -.132 is the inner mounting edge, not the
 // trailing tip. Seat the fins under the chassis and leave only4mm behind it.
 const rearTip=new THREE.Box3().setFromObject(part).min.x;
 const front=f.body.max.x+.004,rear=f.body.min.x-.004+(-.132-rearTip)*scale;
 const frontFloor=Math.max(.003,f.body.min.y+.002),rearFloor=Math.max(.003,f.body.min.y+.001);
 const plateFloor=Math.max(.0015,f.body.min.y+.0008);
 const plateHalf=Math.min(Math.abs(f.nose.min.z),Math.abs(f.nose.max.z))-.0002;
 // The author uses separate disconnected solids in one material batch. Fit
 // each complete feature, including both faces of an annular arch, together.
 privateVertices(part,p=>{
  const nominalX=p.x<0?-.091:.096,side=p.z<0?-1:1,radial=Math.hypot(p.x-nominalX,p.y-.033);
  if(archLevel&&(Math.abs(radial-.041)<.00001||Math.abs(radial-.045)<.00001)&&(Math.abs(Math.abs(p.z)-.081)<.00001||Math.abs(Math.abs(p.z)-.096)<.00001)){
   const mount=f.mounts[2*Number(p.x>0)+Number(p.z>0)],s=mount.radius/.033;
   p.x=mount.center.x+(p.x-nominalX)*s;p.y=mount.center.y+(p.y-.033)*s;
   p.z=mount.center.z+side*(mount.width/2+.0015+(Math.abs(p.z)-.096)*s);return;
  }
  if(p.x>=0){
   const plate=Math.abs(p.y-.021)<1e-5||Math.abs(p.y-.024)<1e-5,back=p.x<.113;
   const bolt=p.x>.1576&&p.x<.1604&&p.y>.0253&&p.y<.0267&&Math.abs(Math.abs(p.z)-.059)<.0013;
   p.set(front+(p.x-.181)*frontScale,(plate||bolt?plateFloor:frontFloor)+(p.y-.021)*frontScale,p.z*frontScale);
   if(plate){
    p.z=clamp(p.z,-plateHalf,plateHalf);const contour=f.frontAt(p.z);
    // The thin adapter follows the nose outline, rather than its centre tip.
    // Keep a4mm overlap at the rear corners so no face folds or disappears.
    if(contour!==null)p.x=Math.min(p.x,contour+.004-(back?.004:0));
   }else if(bolt){
    const z=side*.059*frontScale,contour=f.frontAt(z),old=front+(.159-.181)*frontScale;
    if(contour!==null)p.x+=Math.min(old,contour+.001)-old;
   }
  }
  else{p.set(rear+(p.x+.132)*scale,rearFloor+(p.y-.014)*scale,p.z*scale);}
 });
 part.userData.fitting50={kind:'aero',scale};
}
function fitLights(part,f,level){
 const s=f.scale;
 if(level>=2&&level<=5){
  const x=f.glass.isEmpty()?0:(f.glass.min.x+f.glass.max.x)/2;
  const y=f.surface(x,0)??f.body.max.y;
  rigid(part,s,[-.010,.114,0],[x,y+.0004,0]);
 }else if(level===1){
  rigid(part,s,[-.002,.019,0],[(f.body.min.x+f.body.max.x)/2,Math.max(.006,f.body.min.y+.006),0]);
 }else if(level===9){
  const x=(f.hoodStart+f.hoodEnd)/2,y=f.surface(x,0)??f.body.max.y*.65;
  const scale=Math.min(s,(f.hoodEnd-f.hoodStart)/.035);
  rigid(part,scale,[.097,.0735,0],[x,y+.0004,0]);
 }else{
  const sourceX=level===6?.168:level===7?.151:.159,sourceY=level===6?.030:level===7?.055:.041;
  const x=f.body.max.x-.009*s,y=f.surface(x,0)??f.body.min.y+.025;
  rigid(part,s,[sourceX,sourceY,0],[x,Math.min(y,Math.max(f.body.min.y+.012,f.mounts[2].center.y+.008)),0]);
 }
}
/** Fit one private instance to the homologated chassis; safe to call twice. */
export function fitExteriorPart(part,key,source){
 if(part.userData.fitting50)return part;
 const f=exteriorMounts(source);if(!f)return part;
 const level=Number(part.name.split('_').at(-1));
 if(key==='wheels'){
  for(const hub of part.children){const m=f.mounts[2*Number(hub.position.x>0)+Number(hub.position.z>0)];hub.position.copy(m.center);hub.scale.setScalar(m.radius/.033);}
 }else if(key==='hood')fitHood(part,f);
 else if(key==='aero')fitAero(part,f);
 else if(key==='wing'){
  const x=Math.min(f.body.min.x+.022,f.glass.isEmpty()?0:f.glass.min.x-.006);
  const z=(level<5?.046:.056)*f.scale;
  const y=Math.max(f.surface(x,-z)??0,f.surface(x,z)??0,f.surface(x,0)??0);
  rigid(part,f.scale,[-.123,level===6?.070:.068,0],[x,y+.0004,0]);
 }else if(key==='lights')fitLights(part,f,level);
 else if(key==='exhaust'){
  const s=f.scale;
  if(level===6||level===10)rigid(part,s,[-.002,.029,0],[(f.mounts[0].center.x+f.mounts[2].center.x)/2,Math.max(.008,f.body.min.y+.012),0]);
  else rigid(part,s,[-.147,level===9?.066:.031,0],[f.body.min.x-.001,Math.max(.012,f.body.min.y+(level===9?.034:.014)),0]);
 }
 part.userData.fitting50??={kind:key,scale:f.scale};return part;
}
