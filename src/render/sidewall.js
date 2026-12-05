import * as THREE from 'three';
import {raceLiveryAtlas} from './race-livery.js';

// A curved pad print on the outer tyre wall; actual typography, not pixel cubes.
// This wheel-owned surface rotates with the stock shader or the replacement hub.
export function sidewallPrint(root,stock=false){
 root.updateMatrixWorld(true);
 const bounds=Array.from({length:4},()=>new THREE.Box3()),v=new THREE.Vector3();
 root.traverse(n=>{
  if(!n.isMesh||!n.visible||!(/^(MAT_vulcanized_rubber|Graphite tyre compound)$/.test(n.material.name)))return;
  const a=n.geometry.attributes.position;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);bounds[2*Number(v.x>0)+Number(v.z>0)].expandByPoint(v);}
 });
 const vertices=[],uv=[],normals=[],normal=new THREE.Vector3(),normalMatrix=new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().copy(root.matrixWorld).invert());
 const tile=37,ox=(tile%8)*256,oy=Math.floor(tile/8)*128;
 for(const box of bounds){
  if(box.isEmpty())continue;
  const c=box.getCenter(new THREE.Vector3()),r=(box.max.y-box.min.y)/2,side=Math.sign(c.z)||1;
  normal.set(0,0,side).applyMatrix3(normalMatrix).normalize();
  for(let segment=0;segment<24;segment++)for(const [a,b] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
   const u=(segment+a)/24,theta=(u-.5)*1.6,radius=r*(.76+b*.20);
   v.set(c.x+side*radius*Math.sin(theta),c.y+radius*Math.cos(theta),(side>0?box.max.z:box.min.z)+side*.0001);root.worldToLocal(v);
   vertices.push(v.x,v.y,v.z);normals.push(normal.x,normal.y,normal.z);uv.push((ox+1+254*u)/2048,1-(oy+127-126*b)/1024);
  }
 }
 if(!vertices.length)return;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 const material=new THREE.MeshStandardMaterial({name:'GT tyre pad print',map:raceLiveryAtlas(),roughness:.8,alphaTest:.42,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(g,material);mesh.name='GT_tyre_pad_print';mesh.renderOrder=1;if(stock)mesh.userData.carSurface='wheel';
 mesh.userData.ownGeometry=stock;mesh.userData.ownMaterial=stock;root.add(mesh);
}
