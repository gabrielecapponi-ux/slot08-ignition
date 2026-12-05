import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {raceLiveryGeometry}=await import('../src/render/race-livery.js');
const covariance=(pairs)=>{const a=pairs.reduce((s,p)=>s+p[0],0)/pairs.length,b=pairs.reduce((s,p)=>s+p[1],0)/pairs.length;return pairs.reduce((s,p)=>s+(p[0]-a)*(p[1]-b),0);};

test('race typography is upright on both flanks and reads from the nose on the bonnet',()=>{
 const source=new THREE.Group(),paint=new THREE.MeshStandardMaterial({name:'MAT_lime_enamel'});
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(.32,.08,.17,24,12,16),paint);mesh.name='GT_body';mesh.position.set(0,.04,0);source.add(mesh);
 const geometry=raceLiveryGeometry(source,0,0),p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
 for(const sign of [-1,1]){
  const u=[],v=[];
  for(let i=0;i<p.count;i++)if(n.getZ(i)*sign>.9&&uv.getX(i)<.125&&uv.getY(i)>.875){u.push([p.getX(i)*sign,uv.getX(i)]);v.push([p.getY(i),uv.getY(i)]);}
  assert.ok(u.length>3);assert.ok(covariance(u)>0,'letters read left to right from outside');assert.ok(covariance(v)>0,'header stays above the race number');
 }
 const u=[],v=[];
 for(let i=0;i<p.count;i++)if(n.getY(i)>.9&&uv.getX(i)>.25&&uv.getX(i)<.375&&uv.getY(i)>.625&&uv.getY(i)<.75){u.push([p.getZ(i),uv.getX(i)]);v.push([p.getX(i),uv.getY(i)]);}
 assert.ok(u.length>3);assert.ok(covariance(u)<0);assert.ok(covariance(v)<0);
 geometry.dispose();mesh.geometry.dispose();paint.dispose();
});
