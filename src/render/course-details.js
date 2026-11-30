import {surfaceFragments} from './surface-fragments.js';
import {bladeParts} from './apex-mesh.js';
import * as THREE from 'three';
import { PHYSICS } from '../core/config.js';

/** Surface evidence, warning boards and braking distance markers, shared across races. */
export function surfaceDetails(track,zones){
 const root=new THREE.Group(),ink=new THREE.MeshStandardMaterial({color:'#252725',roughness:.86});
 for(const zone of zones){
  const vertices=[],colors=[];
  for(const fragment of surfaceFragments(track,zone)){
   const tint=new THREE.Color(zone.color).multiplyScalar(fragment.light);
   for(const i of [0,1,2,2,3,0]){
    const p=fragment.corners[i];
    vertices.push(p.x,p.z+.078,p.y);colors.push(tint.r,tint.g,tint.b);
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:zone.type==='damp'?.12:.9,metalness:zone.type==='damp'?.28:0,transparent:zone.type!=='leaves',opacity:zone.type==='damp'?.60:.82,depthWrite:zone.type==='leaves'});
  const patch=new THREE.Mesh(g,m);patch.name=zone.label;patch.receiveShadow=true;root.add(patch);
  const p=track.sample(zone.start-2),side=track.laneOffset(zone.lane)>0?1:-1;
  const label=document.createElement('canvas');label.width=384;label.height=160;
  const ctx=label.getContext('2d');ctx.fillStyle='#efd580';ctx.fillRect(0,0,384,160);ctx.fillStyle='#242620';ctx.font='900 29px sans-serif';ctx.textAlign='center';ctx.fillText(zone.short.toUpperCase(),192,58);ctx.font='bold 24px sans-serif';ctx.fillText('CORSIA '+(zone.lane+1)+' / RALLENTA',192,111);
  const tex=new THREE.CanvasTexture(label);tex.colorSpace=THREE.SRGBColorSpace;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(.49,.205),new THREE.MeshStandardMaterial({map:tex,roughness:.68,side:THREE.DoubleSide}));
  board.position.set(p.x+p.nx*(.65+track.extraWidth)*side,p.z+.37,p.y+p.ny*(.65+track.extraWidth)*side);board.rotation.y=-Math.atan2(p.ty,p.tx)-Math.PI/2;board.userData.ownTexture=true;root.add(board);
  for(const d of [-.16,.16]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.008,.009,.27,5),ink);post.position.copy(board.position);post.position.y-=.21;post.position.x+=p.nx*d;post.position.z+=p.ny*d;root.add(post);
  }
 }
 return root;
}

export function courseDetails(track){
 const root=surfaceDetails(track,(track.conditions??[]).filter(z=>!z.temporary));
 // Two measured boards before each sustained bend, on the outside shoulder.
 const markers=[];let last=-10;
 for(let s=4;s<track.length;s+=.25){
  const p=track.sample(s),before=track.sample(s-.8);
  if(Math.abs(p.curvature)<.18||Math.abs(before.curvature)>.08||s-last<7||track.tunnelAt?.(s,2))continue;
  last=s;
  const side=-Math.sign(p.curvature),q=track.sample(s+.25),offset=(.89+track.extraWidth)*side;
  if(!q.fork?.offset)markers.push({x:q.x+q.nx*offset,z:q.y+q.ny*offset,y:q.z-.008,yaw:-Math.atan2(q.ty,q.tx)-Math.PI/2,mirror:-side});
  for(const distance of [1,2]){
   const q=track.sample(s-distance),side=-Math.sign(p.curvature);
   const plate=new THREE.Mesh(new THREE.BoxGeometry(.025,.16,.13),new THREE.MeshStandardMaterial({color:distance===1?'#e25f35':'#f3e7c9',roughness:.58}));
   plate.position.set(q.x+q.nx*side*(.53+track.extraWidth),q.z+.18,q.y+q.ny*side*(.53+track.extraWidth));plate.rotation.y=-Math.atan2(q.ty,q.tx);plate.castShadow=true;root.add(plate);
  }
 }
 // Each finish is instanced across every braking zone.
 if(markers.length){
  const groups=[[0],[1],[2],[3,4,5]],colors=['#35444a','#a0b4c0','#20292a','#91fff1'];
  for(const side of [-1,1])groups.forEach((ids,index)=>{
   const selected=markers.filter(m=>m.mirror===side);if(!selected.length)return;
   const vertices=[],indices=[];
   for(const id of ids){const [v,f]=bladeParts[id],offset=vertices.length/3;vertices.push(...v);indices.push(...f.map(i=>i+offset));}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();g.scale(side,1,1);
   const material=new THREE.MeshStandardMaterial({color:colors[index],metalness:index===1?.83:.25,roughness:.30,side:THREE.DoubleSide,emissive:index===3?'#73dfc9':'#000',emissiveIntensity:1.3});
   const mesh=new THREE.InstancedMesh(g,material,selected.length),transform=new THREE.Object3D();
   selected.forEach((m,i)=>{transform.position.set(m.x,m.y,m.z);transform.rotation.y=m.yaw;
    transform.scale.set(.78,.84,.8);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});
   mesh.name='Segnale di curva / '+index;root.add(mesh);
  });
 }
 return root;
}
