import * as THREE from 'three';
import {leather56,photoWorld56} from './shelter56.js';

/** One reusable physical object and one ground warning, prepared before play. */
export class Obstacles51View {
 constructor(scene){
  this.root=new THREE.Group();this.root.name='Oggetti mobili fisici';scene.add(this.root);
  this.ball=new THREE.IcosahedronGeometry(1,2);
  const colors=[],v=new THREE.Vector3();const positions=this.ball.attributes.position;
  for(let i=0;i<positions.count;i+=3){
   v.set(0,0,0);for(let j=0;j<3;j++)v.add(new THREE.Vector3().fromBufferAttribute(positions,i+j));v.normalize();
   const dark=Math.sin(v.x*8+1)*Math.cos(v.y*7-1)*Math.sin(v.z*8)>.35;
   for(let j=0;j<3;j++)colors.push(...(dark?[.025,.035,.05]:[.94,.97,.99]));
  }
  this.ball.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  this.sphere=new THREE.SphereGeometry(1,16,10);this.barrel=new THREE.CylinderGeometry(.80,.80,1.7,16,1);
  this.cargo=new THREE.BoxGeometry(1.6,1.6,1.6);
  this.tyre=new THREE.TorusGeometry(.68,.32,8,20);
  this.material=new THREE.MeshStandardMaterial({roughness:.65,metalness:.02,vertexColors:true});
  this.leather=leather56();this.leatherBall=new THREE.SphereGeometry(1,32,20);
  this.plain=new THREE.MeshStandardMaterial({color:'#e4ad55',roughness:.55,metalness:.2});
  this.mesh=new THREE.Mesh(this.ball,this.material);this.mesh.castShadow=true;this.root.add(this.mesh);
  this.armGeometry=new THREE.CylinderGeometry(1,1,1,8,1);this.armMaterial=new THREE.MeshStandardMaterial({color:'#e4ae40',roughness:.5,metalness:.45});
  this.arm=new THREE.Group();this.root.add(this.arm);
  this.armParts=Array.from({length:3},()=>{const m=new THREE.Mesh(this.armGeometry,this.armMaterial);m.castShadow=true;this.arm.add(m);return m;});
  this.up=new THREE.Vector3(0,1,0);this.delta=new THREE.Vector3();this.anchor=new THREE.Vector3();this.outboard=new THREE.Vector3();this.foot=new THREE.Vector3();
  this.warmMesh=new THREE.Mesh(this.sphere,this.plain);this.warmMesh.visible=false;this.root.add(this.warmMesh);
  this.marker=new THREE.Mesh(new THREE.RingGeometry(.19,.235,24),new THREE.MeshBasicMaterial({color:'#ffbe36',transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide}));
  this.marker.rotation.x=-Math.PI/2;this.root.add(this.marker);this.root.visible=false;
  this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 }
 setTrack(track){this.track=track;this.reset();}
 update(track,elapsed,enabled=true){
  const s=track?.obstacles51;this.root.visible=!!(enabled&&s&&s.phase!=='idle');if(!this.root.visible)return;
  const ball=s.type==='ball',tyre=s.type==='tyre',barrel=s.type==='barrel';
  const real=photoWorld56(track.theme);
  this.mesh.geometry=ball?(real?this.leatherBall:this.ball):tyre?this.tyre:barrel?this.barrel:s.type==='cargo'?this.cargo:this.sphere;this.mesh.material=ball?(real?this.leather:this.material):this.plain;
  this.plain.color.set(tyre?'#24272d':barrel?'#946335':s.type==='pinball'?'#d8e6e9':'#ef9b36');this.plain.metalness=s.type==='pinball'?.9:.15;
  this.mesh.position.set(s.x,s.z,s.y);this.mesh.scale.setScalar(s.radius);
  this.arm.visible=s.motion==='swing';
  if(this.arm.visible){
   const top=s.base+.077+s.radius+s.armLength;
   this.anchor.set(s.cx,top,s.cy);
   this.outboard.set(s.cx+s.nx*s.side*(s.span+.35),top,s.cy+s.ny*s.side*(s.span+.35));
   this.foot.copy(this.outboard);this.foot.y=s.base+.08;
   this.segment(this.armParts[0],this.foot,this.outboard,.035);
   this.segment(this.armParts[1],this.outboard,this.anchor,.028);
   this.armParts[2].visible=s.phase!=='deflected';
   if(this.armParts[2].visible)this.segment(this.armParts[2],this.anchor,this.mesh.position,.009);
  }
  const roll=(s.time-s.started)*2*s.span/(s.duration*s.radius);this.mesh.rotation.set(tyre?0:roll,Math.atan2(s.ny,s.nx),tyre?roll:0);
  this.marker.visible=s.phase==='warning';this.marker.position.set(s.cx,s.base+.083,s.cy);
  const pulse=this.reduced?.matches?1:1+.08*Math.sin(s.time*6);this.marker.scale.setScalar(pulse);
 }
 segment(mesh,a,b,radius){this.delta.subVectors(b,a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.set(radius,this.delta.length(),radius);mesh.quaternion.setFromUnitVectors(this.up,this.delta.normalize());}
 reset(){this.root.visible=false;}
 destroy(){this.root.removeFromParent();this.leather.dispose();for(const g of [this.leatherBall,this.ball,this.sphere,this.barrel,this.tyre,this.cargo,this.marker.geometry,this.armGeometry])g.dispose();this.material.dispose();this.plain.dispose();this.marker.material.dispose();this.armMaterial.dispose();}
}
