import * as THREE from 'three';

/** Fewer triangles where a phone cannot show them. Points closer than one cell
 * become one point; faces that collapse disappear. Colour and the side a face
 * looks at are kept apart, so painted parts and hard edges survive. */
export function clusterGeometry63(source,cell){
 const p=source.attributes.position,n=source.attributes.normal,c=source.attributes.color,four=c?.itemSize===4,index=source.index,count=index?.count??p.count;
 const map=new Map(),sum=[],of=new Uint32Array(p.count);
 for(let i=0;i<p.count;i++){
  let key=Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell);
  if(n){const x=n.getX(i),y=n.getY(i),z=n.getZ(i),a=Math.abs(x),b=Math.abs(y),d=Math.abs(z);key+=a>=b&&a>=d?(x<0?'a':'b'):b>=d?(y<0?'c':'d'):(z<0?'e':'f');}
  if(c)key+=Math.round(c.getX(i)*12)+'.'+Math.round(c.getY(i)*12)+'.'+Math.round(c.getZ(i)*12);
  if(four)key+='.'+Math.round(c.getW(i)*40);
  let to=map.get(key);if(to===undefined){to=sum.length;map.set(key,to);sum.push([0,0,0,0,0,0,c?c.getX(i):0,c?c.getY(i):0,c?c.getZ(i):0,0,four?c.getW(i):0]);}
  const s=sum[to];s[0]+=p.getX(i);s[1]+=p.getY(i);s[2]+=p.getZ(i);if(n){s[3]+=n.getX(i);s[4]+=n.getY(i);s[5]+=n.getZ(i);}s[9]++;of[i]=to;
 }
 const seen=new Set(),faces=[];
 for(let i=0;i<count;i+=3){
  const a=of[index?index.getX(i):i],b=of[index?index.getX(i+1):i+1],d=of[index?index.getX(i+2):i+2];if(a===b||b===d||a===d)continue;
  const key=a<b&&a<d?a+'_'+b+'_'+d:b<d?b+'_'+d+'_'+a:d+'_'+a+'_'+b;if(seen.has(key))continue;seen.add(key);faces.push(a,b,d);
 }
 const at=new Float32Array(sum.length*3),up=new Float32Array(sum.length*3),wide=four?4:3,rgb=new Float32Array(sum.length*wide);
 sum.forEach((s,i)=>{at.set([s[0]/s[9],s[1]/s[9],s[2]/s[9]],i*3);const l=Math.hypot(s[3],s[4],s[5])||1;up.set([s[3]/l,s[4]/l,s[5]/l],i*3);rgb.set(four?[s[6],s[7],s[8],s[10]]:[s[6],s[7],s[8]],i*wide);});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(at,3));if(n)g.setAttribute('normal',new THREE.BufferAttribute(up,3));if(c)g.setAttribute('color',new THREE.BufferAttribute(rgb,wide));
 g.setIndex(faces);return g;
}
/** One mesh as large as the room is always in view. Cut into patches, only the
 * ones in front of the lens are paid for. Vertices are shared, never copied. */
export function patchMeshes63(root,{cell=9,least=12000}={}){
 const list=[];
 root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.children.length&&o.geometry.index&&o.geometry.index.count/3>=least&&!Object.keys(o.geometry.morphAttributes).length&&o.geometry.drawRange.start===0&&!Number.isFinite(o.geometry.drawRange.count))list.push(o);});
 const v=new THREE.Vector3();let made=0;
 for(const mesh of list){
  const g=mesh.geometry,p=g.attributes.position,index=g.index,cells=new Map();mesh.updateWorldMatrix(true,false);
  for(let i=0;i<index.count;i+=3){
   v.fromBufferAttribute(p,index.getX(i)).applyMatrix4(mesh.matrixWorld);const key=Math.floor(v.x/cell)+','+Math.floor(v.z/cell);
   let bin=cells.get(key);if(!bin)cells.set(key,bin=[]);bin.push(index.getX(i),index.getX(i+1),index.getX(i+2));
  }
  if(cells.size<3)continue;
  const box=new THREE.Box3();
  for(const bin of cells.values()){
   const part=new THREE.BufferGeometry();for(const [name,a] of Object.entries(g.attributes))part.setAttribute(name,a);
   part.setIndex(p.count>65535?new THREE.BufferAttribute(new Uint32Array(bin),1):new THREE.BufferAttribute(new Uint16Array(bin),1));
   box.makeEmpty();for(const i of bin)box.expandByPoint(v.fromBufferAttribute(p,i));part.boundingBox=box.clone();part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
   const patch=new THREE.Mesh(part,mesh.material);patch.name=mesh.name;patch.userData={...mesh.userData,whole63:index.count/3};patch.castShadow=mesh.castShadow;patch.receiveShadow=mesh.receiveShadow;patch.renderOrder=mesh.renderOrder;patch.visible=mesh.visible;patch.layers.mask=mesh.layers.mask;
   patch.onBeforeRender=mesh.onBeforeRender;patch.matrix.copy(mesh.matrix);patch.matrix.decompose(patch.position,patch.quaternion,patch.scale);patch.matrixAutoUpdate=mesh.matrixAutoUpdate;mesh.parent.add(patch);made++;
  }
  mesh.removeFromParent();
 }
 return made;
}
