import * as THREE from 'three';
export function silhouettes(root){
 root.updateMatrixWorld(true);const masks=[new Uint8Array(128*64),new Uint8Array(128*64)];const p=new THREE.Vector3();
 root.traverse(n=>{if(!n.isMesh)return;const at=n.geometry.attributes.position,ix=n.geometry.index,vertices=Array.from({length:at.count},(_,i)=>{p.fromBufferAttribute(at,i).applyMatrix4(n.matrixWorld);return p.clone();});
 for(let view=0;view<2;view++){const project=v=>[(v.x+.225)/.45*128,view?(v.z+.125)/.25*64:(.17-v.y)/.18*64];const points=vertices.map(project),mask=masks[view];
  for(let f=0;f<(ix?.count??at.count);f+=3){const a=points[ix?ix.getX(f):f],b=points[ix?ix.getX(f+1):f+1],c=points[ix?ix.getX(f+2):f+2];const edge=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0]);const den=edge(a,b,c[0],c[1]);if(Math.abs(den)<1e-8)continue;
   const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(127,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(63,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const e0=edge(a,b,x+.5,y+.5)*den,e1=edge(b,c,x+.5,y+.5)*den,e2=edge(c,a,x+.5,y+.5)*den;if(e0>=0&&e1>=0&&e2>=0)mask[y*128+x]=1;}
  }
 }
 });return masks;
}
