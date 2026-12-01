import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {MiniatureWorld}=await import('../src/render/world.js');
const {createTrack}=await import('../src/track/catalog.js');
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})})};
globalThis.window={matchMedia:()=>({matches:false})};

test('rendered terrain triangles stay below the entire drivable road on all circuits',()=>{
 for(let level=0;level<15;level++){
  const track=createTrack(level),world=new MiniatureWorld(track),terrain=world.root.getObjectByName('Continuous landscape'),g=terrain.geometry,a=g.attributes.position;
  const columns=g.parameters.widthSegments,rows=g.parameters.heightSegments,originX=a.getX(0),originZ=a.getZ(0),dx=g.parameters.width/columns,dz=g.parameters.height/rows;
  const vertices=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],query=new THREE.Vector3(),weights=new THREE.Vector3();
  for(let s=0;s<track.length;s+=.25){const p=track.sample(s);for(const side of[-.38,0,.38]){
   const x=p.x+p.nx*side,z=p.y+p.ny*side,col=Math.floor((x-originX)/dx),row=Math.floor((z-originZ)/dz);
   assert.ok(col>=0&&col<columns&&row>=0&&row<rows);query.set(x,0,z);
   let found=false;
   for(let t=0;t<2;t++){
    const ids=[0,1,2].map(j=>g.index.getX((row*columns+col)*6+t*3+j));
    ids.forEach((id,j)=>vertices[j].set(a.getX(id),0,a.getZ(id)));
    THREE.Triangle.getBarycoord(query,...vertices,weights);
    if(Math.min(weights.x,weights.y,weights.z)<-1e-6)continue;
    const h=ids.reduce((sum,id,j)=>sum+a.getY(id)*weights.getComponent(j),0);
    assert.ok(h<=p.z+.001,`track ${level}, s ${s}, side ${side}: terrain ${h} enters road ${p.z}`);found=true;break;
   }
   assert.ok(found,`track ${level}, s ${s}, side ${side}: road sample must lie on a terrain triangle`);
  }}
 }
});
