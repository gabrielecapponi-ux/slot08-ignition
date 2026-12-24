import * as THREE from 'three';
import {enamelSign56,photoWorld56} from './shelter56.js';

// Roadside signs announce the physical funnel before its first convergence.
export function routeSigns49(track){
 const group=new THREE.Group();group.name='Segnaletica confluenza 49';
 const route=track.routes49;if(!route||typeof document==='undefined')return group;
 if(photoWorld56(track.theme)){
  const texture=enamelSign56(route);if(!texture)return group;
  const face=new THREE.MeshStandardMaterial({name:'Cartello smaltato 56',map:texture,roughness:.42,envMapIntensity:.7}),steel=new THREE.MeshStandardMaterial({color:'#6d6a64',roughness:.62,metalness:.6});face.addEventListener('dispose',()=>texture.dispose());
  for(const side of [-1,1]){
   const p=track.sample(route.start-.45),d=side*(.35+track.extraWidth+.40),board=new THREE.Mesh(new THREE.BoxGeometry(.010,.42,.42),steel),plate=new THREE.Mesh(new THREE.PlaneGeometry(.42,.42).rotateY(-Math.PI/2).translate(-.0056,0,0),face),pole=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.80,8),steel);
   board.position.set(p.x+p.nx*d,p.z+.56,p.y+p.ny*d);board.rotation.y=-Math.atan2(p.ty,p.tx)+side*.10;board.rotation.x=side*.02;board.castShadow=true;board.name='Confluenza 4 verso 2';
   pole.position.set(board.position.x+p.tx*.017,p.z+.36,board.position.z+p.ty*.017);pole.castShadow=true;board.add(plate);group.add(board,pole);
  }
  group.userData.ownTexture=true;return group;
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');if(!ctx?.strokeRect||!ctx.fillText)return group;ctx.fillStyle='#132232';ctx.fillRect(0,0,512,256);
 ctx.strokeStyle='#ffcb32';ctx.lineWidth=12;ctx.strokeRect(7,7,498,242);
 ctx.fillStyle='#ffcb32';ctx.textAlign='center';ctx.font='bold 54px Arial';ctx.fillText(route.lanes===1?'1 CORSIA':route.kind==='split'?'BIVIO':'2 CORSIE',256,73);
 ctx.strokeStyle='#eef7fa';ctx.lineWidth=9;ctx.lineCap='round';
 for(const x of [115,190,322,397]){const to=route.lanes===1?256:x<256?190:322;ctx.beginPath();ctx.moveTo(x,224);ctx.bezierCurveTo(x,191,to,177,to,144);ctx.lineTo(to,112);ctx.stroke();}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}),metal=new THREE.MeshStandardMaterial({color:'#657b8c',roughness:.5,metalness:.65});
 face.addEventListener('dispose',()=>texture.dispose());
 for(const side of [-1,1]){
  const p=track.sample(route.start-.45),d=side*(.35+track.extraWidth+.40);
  const board=new THREE.Mesh(new THREE.BoxGeometry(.012,.35,.70),face);
  board.position.set(p.x+p.nx*d,p.z+.59,p.y+p.ny*d);board.rotation.y=-Math.atan2(p.ty,p.tx);board.name='Confluenza 4 verso 2';
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.021,.43,6),metal);pole.position.copy(board.position);pole.position.y-=.38;
  group.add(board,pole);
 }
 group.userData.ownTexture=true;return group;
}
