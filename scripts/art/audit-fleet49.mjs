import {readFile,writeFile} from 'node:fs/promises';import {register} from 'node:module';
const base=new URL('../../',import.meta.url).pathname;register(base+'scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const report=[];
for(let id=0;id<9;id++){
 const raw=await readFile(base+'assets/fleet-'+id+'.glb');const root=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;root.updateMatrixWorld(true);
 const identical=new Map(),duplicates=new Map(),meshes=[];let total=0,degenerate=0;
 root.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.attributes.position,idx=n.geometry.index,pts=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld));let d=0;
 for(let k=0;k<(idx?.count??p.count);k+=3){const v=[0,1,2].map(j=>pts[idx?idx.getX(k+j):k+j]);total++;if(new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).length()<1e-12){degenerate++;d++;continue;}
 const key=v.map(a=>a.toArray().map(x=>Math.round(x*1e7)).join(',')).sort().join(';');const prior=identical.get(key);if(prior){const pair=[prior,n.name].sort().join(' / ');duplicates.set(pair,(duplicates.get(pair)??0)+1);}else identical.set(key,n.name);}
 const b=new T.Box3().setFromPoints(pts);meshes.push({name:n.name,material:n.material.name,triangles:(idx?.count??p.count)/3,degenerate:d,bounds:[b.min.toArray(),b.max.toArray()]});
 });
 report.push({id,triangles:total,degenerate,duplicateFaces:[...duplicates].map(([objects,count])=>({objects,count})).sort((a,b)=>b.count-a.count),meshes});
}
await writeFile(base+'docs/fleet49-final-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.map(r=>({id:r.id,triangles:r.triangles,degenerate:r.degenerate,duplicates:r.duplicateFaces})),null,2));
