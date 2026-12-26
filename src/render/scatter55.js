import * as THREE from 'three';
import {createLandscape} from '../track/landscape.js';

// What lies beside a real road: blades of grass, stones, shells, bolts. Kept to
// the first metre and a half, in short batches that leave with the view.
const KINDS={
 garden:{shape:'grass',near:.10,far:2.6,count:64000,phone:.138,size:[.85,1.75],colours:['#4f8a22','#66a02c','#86ab3a','#3d741f']},
 seaside:{shape:'stone',near:.08,far:1.9,count:2600,size:[.25,1.1],colours:['#8d8272','#b9ad9b','#5a544d','#d8cbb6','#7d5f4c']},
 galleon:{shape:'stone',near:.08,far:1.9,count:2400,size:[.25,1.25],colours:['#6b6055','#8d7e6b','#4b443d','#a99a80']},
 orbital:{shape:'stone',near:.06,far:2.3,count:3400,size:[.2,1.7],colours:['#5d5c5a','#777572','#494846','#8b8985']},
 paddock:{shape:'stone',near:.05,far:1.2,count:700,size:[.12,.40],colours:['#3b3936','#5d5a54','#6d5a45']},
 playroom:{shape:'stone',near:.05,far:1.0,count:420,size:[.10,.26],colours:['#8b7a62','#5f4c3a','#a49a88']}
};
function tuft(random){
 const p=[],c=[],ix=[];
 for(let i=0;i<7;i++){
  const a=random()*6.283,r=random()*.022,x=Math.cos(a)*r,z=Math.sin(a)*r,turn=random()*6.283,w=.0016+random()*.0014,h=.026+random()*.030,lean=.010+random()*.024,dx=Math.cos(turn),dz=Math.sin(turn),k=p.length/3;
  p.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,x-dz*w*.7+dx*lean*.35,h*.6,z+dx*w*.7+dz*lean*.35,x+dz*w*.7+dx*lean*.35,h*.6,z-dx*w*.7+dz*lean*.35,x+dx*lean,h,z+dz*lean);
  for(const v of [.35,.35,.85,.85,1.25])c.push(v,v,v);
  ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 // Blades are lit like the lawn they stand in, not like tiny mirrors.
 g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);return g;
}
function stone(random){
 const g=new THREE.IcosahedronGeometry(.017,1),a=g.attributes.position,seen=new Map();
 for(let i=0;i<a.count;i++){const key=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>v.toFixed(4)).join();if(!seen.has(key))seen.set(key,.72+random()*.5);const k=seen.get(key);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.55,a.getZ(i)*k);}
 g.computeVertexNormals();return g;
}
export function realScatter(track,{compact=false}={}){
 const kind=KINDS[track.theme],root=new THREE.Group();root.name='Bordo pista 55';if(!kind)return root;
 let s=5507+(track.index??0)*131;const random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 const grass=kind.shape==='grass',shapes=[0,1,2].map(()=>grass?tuft(random):stone(random)),field=createLandscape(track),edge=.49+(track.extraWidth??0);
 const material=new THREE.MeshStandardMaterial({name:grass?'Fili d’erba 55':'Sassi 55',color:'#ffffff',vertexColors:grass,roughness:grass?.85:.93,envMapIntensity:grass?.35:.6,side:grass?THREE.DoubleSide:THREE.FrontSide,flatShading:!grass});
 // Both faces of a blade share the upward light of the lawn.
 if(grass){material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};material.customProgramCacheKey=()=>'grass55';}
 const total=Math.round(kind.count*(compact?kind.phone??.42:1)),batches=Math.max(6,Math.ceil(track.length/5)),each=Math.floor(total/batches),o=new THREE.Object3D(),colour=new THREE.Color(),palette=kind.colours.map(c=>new THREE.Color(c));
 for(let b=0;b<batches;b++){
  const items=[];
  for(let tries=0;items.length<each&&tries<each*3;tries++){
   const p=track.sample((b+random())/batches*track.length);if((p.z??0)>.35||p.airGap)continue;
   const side=random()<.5?-1:1,off=edge+kind.near+(kind.far-kind.near)*random()**1.7,x=p.x+p.nx*off*side,y=p.y+p.ny*off*side;
   if(field.distance(x,y)<edge+kind.near*.8)continue;items.push([x,y]);
  }
  if(!items.length)continue;
  const mesh=new THREE.InstancedMesh(shapes[b%3],material,items.length);
  items.forEach(([x,y],i)=>{const k=kind.size[0]+(kind.size[1]-kind.size[0])*random()**(grass?1:3);o.position.set(x,field.height(x,y)-.025+(grass?0:.003*k),y);o.rotation.set(grass?0:random()*.6,random()*6.283,grass?0:random()*.6);o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);colour.copy(palette[Math.floor(random()*palette.length)]).multiplyScalar(.8+random()*.4);mesh.setColorAt(i,colour);});
  mesh.name='Bordo 55';mesh.receiveShadow=true;mesh.castShadow=false;mesh.computeBoundingSphere();root.add(mesh);
 }
 return root;
}
