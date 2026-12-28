import {brakeBoards61} from './posts61.js';
import {surfaceMesh} from './surface-materials.js';
import {bladeParts} from './apex-mesh.js';
import * as THREE from 'three';
import {photoWorld56,worldPhoto} from './shelter56.js';
import { PHYSICS } from '../core/config.js';

/** Surface evidence, warning boards and braking distance markers, shared across races. */
export function surfaceDetails(track,zones,{warnings=true}={}){
 const root=new THREE.Group();let ink;
 for(const zone of zones){
  root.add(surfaceMesh(track,zone));
  if(!warnings)continue;
  const p=track.sample(zone.start-2),side=track.laneOffset(zone.lane)>0?1:-1;
  const label=document.createElement('canvas');label.width=384;label.height=160;
  const ctx=label.getContext('2d');warningFace61(ctx,zone);
  const tex=new THREE.CanvasTexture(label);tex.colorSpace=THREE.SRGBColorSpace;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(.49,.205),new THREE.MeshStandardMaterial({map:tex,roughness:.68,side:THREE.DoubleSide}));
  board.position.set(p.x+p.nx*(.65+track.extraWidth)*side,p.z+.37,p.y+p.ny*(.65+track.extraWidth)*side);board.rotation.y=-Math.atan2(p.ty,p.tx)-Math.PI/2;board.userData.ownTexture=true;root.add(board);
  ink??=new THREE.MeshStandardMaterial({color:'#252725',roughness:.86});
  for(const d of [-.16,.16]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.008,.009,.27,5),ink);post.position.copy(board.position);post.position.y-=.21;post.position.x+=p.nx*d;post.position.z+=p.ny*d;root.add(post);
  }
 }
 return root;
}

/** A real warning plate: retroreflective yellow, black rim, a skid symbol, dirt. */
function warningFace61(ctx,zone){
 ctx.fillStyle='#14161a';ctx.fillRect(0,0,384,160);ctx.fillStyle='#f4b81c';ctx.fillRect(8,8,368,144);
 ctx.fillStyle='#14161a';ctx.fillRect(8,8,112,144);ctx.strokeStyle='#f4b81c';ctx.lineWidth=7;ctx.lineJoin='round';
 if(ctx.beginPath){ctx.beginPath();ctx.moveTo(64,34);ctx.lineTo(107,116);ctx.lineTo(21,116);ctx.lineTo(64,34);ctx.stroke();}
 ctx.fillStyle='#f4b81c';ctx.font='900 50px sans-serif';ctx.textAlign='center';ctx.fillText('!',64,108);
 ctx.fillStyle='#14161a';ctx.font='900 37px sans-serif';ctx.fillText(zone.short.toUpperCase(),246,72,230);ctx.font='800 27px sans-serif';ctx.fillText('CORSIA '+(zone.lane+1),246,112,230);
 for(let i=0;i<150;i++){ctx.fillStyle=i%2?'rgba(60,48,20,.16)':'rgba(255,255,255,.14)';ctx.fillRect(i*83%384,i*47%160,1+i%4,1+i%3);}
}
export function courseDetails(track){
 const root=surfaceDetails(track,(track.conditions??[]).filter(z=>!z.temporary));
 // Two measured boards before each sustained bend, on the outside shoulder.
 const markers=[],real=photoWorld56(track.theme),boards=[];let last=-10;
 for(let s=4;s<track.length;s+=.25){
  const p=track.sample(s),before=track.sample(s-.8);
  if(Math.abs(p.curvature)<.18||Math.abs(before.curvature)>.08||s-last<7||track.tunnelAt?.(s,2))continue;
  last=s;
  const side=-Math.sign(p.curvature),q=track.sample(s+.25),offset=(.89+track.extraWidth)*side;
  if(!q.fork?.offset)markers.push({x:q.x+q.nx*offset,z:q.y+q.ny*offset,y:q.z-.008,yaw:-Math.atan2(q.ty,q.tx)-Math.PI/2,mirror:-side});
  for(const distance of [1,2]){
   const q=track.sample(s-distance),side=-Math.sign(p.curvature);
   boards.push({x:q.x+q.nx*side*(.53+track.extraWidth),y:q.z+.10,z:q.y+q.ny*side*(.53+track.extraWidth),yaw:-Math.atan2(q.ty,q.tx),label:distance===1?'50':'100'});
  }
 }
 root.add(brakeBoards61(boards));
 // Each finish is instanced across every braking zone.
 if(markers.length){
  const groups=[[0],[1],[2],[3,4,5]],colors=real?['#57534b','#8b867b','#24221f','#d9d2c0']:['#35444a','#a0b4c0','#20292a','#91fff1'];
  for(const side of [-1,1])groups.forEach((ids,index)=>{
   const selected=markers.filter(m=>m.mirror===side);if(!selected.length)return;
   const vertices=[],indices=[];
   for(const id of ids){const [v,f]=bladeParts[id],offset=vertices.length/3;vertices.push(...v);indices.push(...f.map(i=>i+offset));}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();g.scale(side,1,1);
   const material=new THREE.MeshStandardMaterial({color:colors[index],metalness:real?.2:index===1?.83:.25,roughness:real?.78:.30,side:THREE.DoubleSide,emissive:index===3&&!real?'#73dfc9':'#000',emissiveIntensity:1.3});
   const mesh=new THREE.InstancedMesh(g,material,selected.length),transform=new THREE.Object3D();
   selected.forEach((m,i)=>{transform.position.set(m.x,m.y,m.z);transform.rotation.y=m.yaw;
    transform.scale.set(.78,.84,.8);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});
   mesh.name='Segnale di curva / '+index;root.add(mesh);
  });
 }
 return root;
}
