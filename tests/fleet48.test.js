import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');
const{wheelMounts}=await import('../src/render/assembly48.js');
const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const fleet=[];
for(let id=0;id<9;id++){
 const raw=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));
 const root=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;
 root.updateMatrixWorld(true);fleet.push(root);
}

test('all nine50 exports contain no coincident triangle surfaces or degenerate faces',()=>{
 for(const [id,root] of fleet.entries()){
  const faces=new Set();let count=0;
  root.traverse(n=>{
   if(!n.isMesh)return;
   const p=n.geometry.attributes.position,ix=n.geometry.index;
   const points=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld));
   for(let k=0;k<(ix?.count??p.count);k+=3){
    const v=[0,1,2].map(j=>points[ix?ix.getX(k+j):k+j]);
    assert.ok(new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).length()>1e-12,`degenerate ${id}/${n.name}`);
    // Compare world-space positions, including reversed winding and different
    // object names: duplicating a second lamp or spoke cannot evade this gate.
    const key=v.map(a=>a.toArray().map(x=>Math.round(x*1e7)).join(',')).sort().join(';');
    assert.ok(!faces.has(key),`overlapping face ${id}/${n.name}`);faces.add(key);count++;
   }
  });
  assert.ok(count>20000&&count<=150000);
 }
});

test('actual50 body triangles clear measured tyre envelopes rather than nominal49 axle coordinates',()=>{
 for(const [id,root] of fleet.entries()){
  const car=root.getObjectByName('CAR_GT'),mounts=wheelMounts(car),points=[[],[],[],[]],p=new T.Vector3(),inv=car.matrixWorld.clone().invert();
  car.traverse(n=>{if(!n.isMesh||!/^GT_tyre/.test(n.name)||!n.material?.name?.startsWith('MAT_vulcanized_rubber'))return;const a=n.geometry.attributes.position,m=inv.clone().multiply(n.matrixWorld);for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);points[2*Number(p.x>0)+Number(p.z>0)].push(p.clone());}});
  // The actual sidewall profile supplies the radial envelope. Both offset and
  // shape follow each imported tyre; no assumption of +/-75mm track width.
  const profiles=mounts.map((m,k)=>{
   assert.ok(points[k].length>100,`actual rubber mesh missing ${id}/${k}`);const bins=new Map();for(const v of points[k]){const offset=v.z-m.center.z,key=Math.round(offset/.0002),r=Math.hypot(v.x-m.center.x,v.y-m.center.y);bins.set(key,Math.max(bins.get(key)??0,r));}
   assert.ok(bins.size>2,`tyre profile missing ${id}/${k}`);return [...bins].sort((a,b)=>a[0]-b[0]).map(([offset,r])=>[offset*.0002,r]);
  });
  let checked=0;
  car.traverse(body=>{
   if(!body.isMesh||!/^GT_body/.test(body.name)||!body.material?.name?.startsWith('MAT_lime_enamel'))return;
   const a=body.geometry.attributes.position,ix=body.geometry.index,m=inv.clone().multiply(body.matrixWorld);
   for(let i=0;i<(ix?.count??a.count);i+=3){
    const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(m));
    for(const weights of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){
     const q=new T.Vector3();weights.forEach((w,j)=>q.addScaledVector(v[j],w));checked++;
     for(let k=0;k<4;k++){
      const mount=mounts[k],r=Math.hypot(q.x-mount.center.x,q.y-mount.center.y),offset=q.z-mount.center.z,profile=profiles[k];
      if(r<mount.radius*.67||r>mount.radius+.001||Math.abs(offset)>mount.width/2-.0003)continue;
      const end=profile.findIndex(([z])=>z>=offset);if(end<1)continue;
      const[z0,r0]=profile[end-1],[z1,r1]=profile[end],outer=r0+(r1-r0)*(offset-z0)/(z1-z0);
      assert.ok(r>=outer-.00045,`paint intersects measured tyre ${id}/${k}: ${q.toArray()}`);
     }
    }
   }
  });
  assert.ok(checked>10000,'sample actual painted triangles');
 }
});

test('exported glazing normals are unit length and face their actual surface, including glass thickness',()=>{
 for(const[id,root]of fleet.entries()){
  const glass=root.getObjectByName('GT_glazing');assert.ok(glass);
  const {position:p,normal:n}=glass.geometry.attributes,ix=glass.geometry.index,points=new Map();
  const geometryNormals=Array.from({length:p.count},()=>new T.Vector3());
  for(let i=0;i<(ix?.count??p.count);i+=3){
   const ids=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=ids.map(j=>new T.Vector3().fromBufferAttribute(p,j));
   // Area weighting resists tiny rounded border triangles while retaining the
   // actual orientation of the glass, its thickness and its return edges.
   const normal=v[1].sub(v[0]).cross(v[2].sub(v[0]));
   for(const j of ids)geometryNormals[j].add(normal);
  }
  for(let i=0;i<p.count;i++){
   const vector=new T.Vector3().fromBufferAttribute(n,i);
   assert.ok(Number.isFinite(vector.length())&&Math.abs(vector.length()-1)<1e-4);
   if(geometryNormals[i].lengthSq()>0)assert.ok(vector.dot(geometryNormals[i].normalize())>0,`inverted glass normal ${id}/${i}`);
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e7)).join(',');
   // Our two original prototype canopies are single smooth surfaces. The
   // licensed bodies also contain physical glass lips and inner faces: their
   // normals must follow those faces, not be welded across a real crease.
   if(id===2||id===7)for(const prior of points.get(key)??[])assert.ok(prior.dot(vector)>.999,`split smooth canopy normal ${id}`);
   if(!points.has(key))points.set(key,[]);points.get(key).push(vector);
  }
 }
});
