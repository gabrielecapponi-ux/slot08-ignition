import * as THREE from 'three';
import {wheelMounts} from './assembly48.js';
import {tyreProfile51} from '../game/tyres51.js';
// Fit the moulded Blender tread to measured stock mounts. The rim and axle stay
// untouched; the casing's inner radius comes from the actual original tyre.
export function installTyres51(root,car,kit,source){
 const id=tyreProfile51(car.appearance?.tyres).id;if(!id||!source)return;
 const template=kit?.items.get('PART_tyres_'+id),mounts=wheelMounts(source);if(!template||!mounts)return;
 const inner=mounts.map(()=>Infinity),inverse=new THREE.Matrix4().copy(source.matrixWorld).invert(),mat=new THREE.Matrix4(),p=new THREE.Vector3();
 source.traverse(n=>{if(!n.isMesh||!/^GT_tyre/.test(n.name))return;mat.multiplyMatrices(inverse,n.matrixWorld);const a=n.geometry.attributes.position;
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mat);const k=2*Number(p.x>0)+Number(p.z>0),m=mounts[k],r=Math.hypot(p.x-m.center.x,p.y-m.center.y);if(r>m.radius*.48)inner[k]=Math.min(inner[k],r);}
 });
 mounts.forEach((m,k)=>{if(!Number.isFinite(inner[k]))inner[k]=m.radius*.74;inner[k]=Math.min(m.radius*.94,inner[k]);});
 // This is an instance clone: never change the shared kit or fleet geometry.
 root.traverse(n=>{if(n.isMesh&&/Graphite tyre compound|vulcanized_rubber|Embossed rubber|MAT_tyre/i.test(n.material?.name??''))n.visible=false;});
 const set=new THREE.Group();set.name='PART_tyres_'+id;set.userData.tyres51=true;
 mounts.forEach((mount,k)=>{const hub=new THREE.Group();hub.position.copy(mount.center);hub.name='Tyre hub51 '+k;
  const tyre=template.clone(true);tyre.traverse(n=>{if(!n.isMesh)return;n.geometry=n.geometry.clone();n.userData.ownGeometry=true;const a=n.geometry.attributes.position;
   for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),r=Math.hypot(x,y),rr=inner[k]+Math.max(0,(r-.023)/.010)*(mount.radius-inner[k]);a.setXYZ(i,x/r*rr,y/r*rr,a.getZ(i)/.028*mount.width);}a.needsUpdate=true;n.geometry.computeVertexNormals();n.geometry.computeBoundingBox();n.castShadow=n.receiveShadow=true;
  });hub.add(tyre);set.add(hub);
 });root.add(set);root.userData.tyreCompound51=id;
}
