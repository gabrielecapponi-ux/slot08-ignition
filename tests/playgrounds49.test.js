import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {PLAYGROUNDS}=await import('../src/track/playgrounds.js');
const {assemblePlaygroundWorld}=await import('../src/render/playground-world.js');
const {parseCompressedKit}=await import('../src/render/asset-kit.js');
const source=await readFile(new URL('../assets/environments45/props.glb.gz',import.meta.url));

test('eight distinct playable worlds expose physical landmarks outside lane gates and closed paths',()=>{
 assert.equal(PLAYGROUNDS.length,8);const lengths=new Set();
 for(const spec of PLAYGROUNDS){const t=createTrack(0,{playground:spec.id,lanes:4});lengths.add(t.length.toFixed(2));assert.ok(t.switches.length>0,spec.id);for(let i=0;i<1200;i++){const p=t.sample(i/1200*t.length);for(const field of ['x','y','z','grade','bank'])assert.ok(Number.isFinite(p[field]),spec.id+field);}for(const l of t.landmarks){assert.ok(t.tunnels.some(v=>v.start===l.start&&v.end===l.end));assert.ok(t.switches.every(g=>g.end<l.start-.35||g.start>l.end+.35));}const a=t.sample(0),b=t.sample(t.length-1e-4);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.001);}
 assert.equal(lengths.size,8);
});
test('seaside road actually descends below water inside a sealed, dry tunnel with dry portals',()=>{
 const t=createTrack(0,{playground:'seaside',lanes:4});let underwater=0;assert.ok(t.tunnels.length>=2);
 for(let s=0;s<t.length;s+=.07){const p=t.sample(s);if(p.z+.09<t.seaLevel){underwater++;assert.ok(t.tunnelAt(s),'submerged deck outside tube');}}
 assert.ok(underwater>100);for(const l of t.landmarks){assert.ok(t.sample(l.start).z>t.seaLevel);assert.ok(t.sample(l.end).z>t.seaLevel);}
 assert.ok(t.jump,'original pier jump remains');
});
for(const theme of ['arcade','paddock','galleon','playroom','orbital','seaside'])test(theme+' architecture stays finite, bounded, clear at lane centres and disposes once',async()=>{
 const t=createTrack(0,{playground:theme,lanes:4}),kit=await parseCompressedKit(source),map=new THREE.DataTexture(new Uint8Array(16).fill(255),2,2),world=assemblePlaygroundWorld(t,kit.scene,map,{compact:true});
 const group=world.root.getObjectByName('E49 integrated landmarks');assert.ok(group);if(theme!=='seaside'){assert.ok(group.userData.landmarkDraws>0);assert.ok(group.userData.landmarkDraws<=18);assert.ok(group.userData.landmarkTriangles<60000);}
 world.root.updateMatrixWorld(true);const geometry=new Set(),materials=new Set(),textures=new Set();let draws=0;
 world.root.traverse(o=>{if(o.isMesh){draws++;geometry.add(o.geometry);materials.add(o.material);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));for(const value of Object.values(o.material))if(value?.isTexture)textures.add(value);}});assert.ok(draws<=55,theme+' draws '+draws);
 const ray=new THREE.Raycaster();for(const l of t.landmarks)for(let s=l.start+.2;s<l.end-.2;s+=.3)for(const lane of t.lanes){const p=t.pose(s,lane);ray.set(new THREE.Vector3(p.x,p.z+.10,p.y),new THREE.Vector3(0,1,0));const hits=ray.intersectObjects(group.children,true);assert.ok(!hits.length||hits[0].distance>.31,theme+' structure in car envelope at '+s);}
 if(theme==='arcade'){const matrix=new THREE.Matrix4(),ray=new THREE.Raycaster();for(const finish of ['screen','marquee']){const mesh=group.getObjectByName('E49 plane|'+finish);assert.ok(mesh);for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);const center=new THREE.Vector3().setFromMatrixPosition(matrix),normal=new THREE.Vector3(0,0,1).transformDirection(matrix);ray.set(center.clone().addScaledVector(normal,.6),normal.negate());ray.far=.62;assert.equal(ray.intersectObjects(group.children,false)[0]?.object,mesh,finish+' must sit in front of the bevel');}}}
 if(theme==='seaside'){assert.equal(world.roofs.children.filter(n=>n.name==='E49 sealed tube floor').length,t.tunnels.length);assert.ok(world.root.getObjectByName('E49 tide over sealed glass tubes'));for(const l of t.landmarks){const p=t.sample((l.start+l.end)/2);assert.ok(world.groundHeight(p.x,p.y)<p.z-.2);}}
 let g=0,m=0,tx=0;geometry.forEach(v=>v.addEventListener('dispose',()=>g++));materials.forEach(v=>v.addEventListener('dispose',()=>m++));textures.forEach(v=>v.addEventListener('dispose',()=>tx++));world.destroy();world.destroy();assert.equal(g,geometry.size);assert.equal(m,materials.size);assert.equal(tx,textures.size);
 console.log(JSON.stringify({theme,draws,landmarkTriangles:group.userData.landmarkTriangles}));
});

test('closed arcade excludes outdoor weather and merged physical slots exclude random surface deposits',async()=>{
 const {environmentRules,surfaceSiteClear}=await import('../src/track/environment-rules.js');assert.equal(environmentRules('arcade').enclosure,'room');assert.equal(environmentRules('arcade').precipitation,false);
 const track={routes49:{start:10,end:20},tunnelAt:()=>null,sample:()=>({})};assert.equal(surfaceSiteClear(track,12,1),false);assert.equal(surfaceSiteClear(track,9.5,1),false);assert.equal(surfaceSiteClear(track,21,1),true);
});

test('original finish atlases separate pigment from linear relief with bounded shared texture memory',async()=>{
 const {playgroundFinish}=await import('../src/render/playground-finishes.js');
 let bytes=0;
 for(const kind of ['wood','fabric','screen','marquee','sideart']){
  const {map,relief,size}=playgroundFinish(kind);assert.equal(map.colorSpace,THREE.SRGBColorSpace);assert.ok(size<=256);assert.equal(map.image.data.length,size*size*4);bytes+=map.image.data.byteLength;
  if(relief){assert.equal(relief.colorSpace,THREE.NoColorSpace);assert.notEqual(relief,map);bytes+=relief.image.data.byteLength;relief.dispose();}
  map.dispose();
 }
 assert.ok(bytes<1024*1024,'all five finish families under1MiB before mipmaps');
});
