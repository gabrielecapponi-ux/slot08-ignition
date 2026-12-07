import test from 'node:test';
import assert from 'node:assert/strict';
import {register}from'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const{finishCarDetail52,lacquerNormal52}=await import('../src/render/car-detail52.js');

test('finish52 preserves geometry, pivots, custom colors and shared templates while owning each new material once',()=>{
 const root=new THREE.Group(),source=new THREE.MeshPhysicalMaterial({name:'MAT_forged_aluminium',color:'#384046',roughness:.7,metalness:.2}),original=source.clone(),g=new THREE.BoxGeometry(.02,.02,.02),meshes=[];
 for(let i=0;i<4;i++){const m=new THREE.Mesh(g,source);m.position.set(i*.1,.026,.057);root.add(m);meshes.push(m);}
 const lensMaterial=new THREE.MeshPhysicalMaterial({name:'MAT_tail_lens',color:'#fe2211',emissive:'#ff2200',emissiveIntensity:.42}),lens=new THREE.Mesh(g,lensMaterial);lens.userData.ownMaterial=true;root.add(lens);
 const count=finishCarDetail52(root);assert.equal(count,2);assert.equal(source.roughness,original.roughness);assert.equal(source.metalness,original.metalness);assert.deepEqual(source.userData,{});
 assert.equal(new Set(meshes.map(m=>m.material)).size,1);assert.notEqual(meshes[0].material,source);assert.ok(meshes.every((m,i)=>m.geometry===g&&m.position.x===i*.1&&m.position.y===.026&&m.position.z===.057&&m.userData.ownMaterial));
 assert.ok(meshes[0].material.color.equals(original.color));assert.equal(lens.material,lensMaterial,'already owned material is reused rather than leaked');assert.equal(lensMaterial.metalness,0);assert.equal(lensMaterial.emissiveIntensity,.42);assert.ok(lensMaterial.color.equals(new THREE.Color('#fe2211')));
 const applied=meshes[0].material;assert.equal(finishCarDetail52(root),0);assert.equal(meshes[0].material,applied);
 let cloneDisposals=0,sourceDisposals=0;applied.addEventListener('dispose',()=>cloneDisposals++);source.addEventListener('dispose',()=>sourceDisposals++);new Set(root.children.filter(o=>o.userData.ownMaterial).map(o=>o.material)).forEach(m=>m.dispose());assert.equal(cloneDisposals,1);assert.equal(sourceDisposals,0);source.dispose();original.dispose();g.dispose();
});

test('fine metal response compiles through the existing Three material chunks and attenuates subpixel grain',()=>{
 const root=new THREE.Group(),m=new THREE.MeshStandardMaterial({name:'MAT_rotor_steel'});root.add(new THREE.Mesh(new THREE.BufferGeometry(),m));finishCarDetail52(root);const material=root.children[0].material;
 const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader);
 assert.ok(shader.vertexShader.includes('finishPoint52=position'));assert.ok(shader.fragmentShader.includes('fwidth(finishPoint52)'));assert.ok(shader.fragmentShader.includes('#include <roughnessmap_fragment>'));assert.equal(shader.fragmentShader.match(/roughnessFactor=clamp/g).length,1);assert.equal(material.customProgramCacheKey(),'slot-metal-detail52');
 material.dispose();m.dispose();root.children[0].geometry.dispose();
});

test('lacquer52 is a deterministic bounded normal texture with mipmaps, no external image and one small allocation',()=>{
 const a=lacquerNormal52(),b=lacquerNormal52(),data=a.image.data;assert.equal(a.image.width,128);assert.equal(a.image.height,128);assert.equal(data.byteLength,65536);assert.deepEqual(data,b.image.data);assert.ok(a.generateMipmaps);assert.equal(a.minFilter,THREE.LinearMipmapLinearFilter);assert.equal(a.wrapS,THREE.RepeatWrapping);
 let sumX=0,sumY=0,variance=0;for(let i=0;i<data.length;i+=4){const x=data[i]/255*2-1,y=data[i+1]/255*2-1,z=data[i+2]/255*2-1;assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.008);assert.equal(data[i+3],255);assert.ok(z>.99);sumX+=x;sumY+=y;variance+=x*x+y*y;}
 assert.ok(Math.abs(sumX/16384)<.002&&Math.abs(sumY/16384)<.002);assert.ok(variance/16384>.0001&&variance/16384<.005,'subtle original grain rather than a flat or strongly dented coat');a.dispose();b.dispose();
});

test('all nine current fleet GLBs retain their measured geometry and source finishes through the real material hook',async()=>{
 const{readFile}=await import('node:fs/promises');const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');globalThis.self=globalThis;
 for(let id=0;id<9;id++){
  const bytes=await readFile(new URL(`../assets/fleet-${id}.glb`,import.meta.url)),root=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene,records=[],materials=new Map();
  root.traverse(n=>{if(!n.isMesh)return;records.push([n,n.geometry,n.geometry.attributes.position.array,n.position.clone(),n.quaternion.clone(),n.scale.clone()]);materials.set(n.material,{roughness:n.material.roughness,metalness:n.material.metalness,color:n.material.color.clone()});});
  assert.ok(finishCarDetail52(root)>=3,'alloy and actual lens finishes found on chassis '+id);
  for(const [n,g,positions,p,q,s]of records){assert.equal(n.geometry,g);assert.equal(n.geometry.attributes.position.array,positions);assert.ok(n.position.equals(p)&&n.quaternion.equals(q)&&n.scale.equals(s));}
  for(const [m,before]of materials){assert.equal(m.roughness,before.roughness);assert.equal(m.metalness,before.metalness);assert.ok(m.color.equals(before.color));}
  const cloned=new Set();root.traverse(n=>{if(n.userData.ownMaterial)cloned.add(n.material);});for(const m of cloned)m.dispose();for(const m of materials.keys())m.dispose();for(const g of new Set(records.map(r=>r[1])))g.dispose();
 }
});
