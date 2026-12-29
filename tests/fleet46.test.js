import {fullCar} from './helpers/fleet63.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {silhouettes}=await import('./helpers/fleet-silhouette.mjs');
const {hiddenStockPart,addCarStyle}=await import('../src/render/car-style.js');
const {wheelMounts}=await import('../src/render/assembly48.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const {RACE_SPRITE_METRES}=await import('../src/render/race-turntable.js');
const full=[],mobile=[],bytes=[];
for(let id=0;id<9;id++){
 const raw=await fullCar(id);bytes.push(raw);
 const compact=gunzipSync(await readFile(new URL('../assets/mobile-fleet/fleet-'+id+'.glb.gz',import.meta.url)));
 for(const [data,list] of [[raw,full],[compact,mobile]]){const root=(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene.getObjectByName('CAR_GT');root.removeFromParent();root.updateMatrixWorld(true);list.push(root);}
}
const diff=(a,b)=>{let union=0,different=0;for(let i=0;i<a.length;i++){union+=a[i]||b[i];different+=a[i]!==b[i];}return different/union;};
const masks=full.map(silhouettes),small=mobile.map(silhouettes);

test('all nine50 silhouettes differ materially from45 and each other even without colour; mobile retains them',async()=>{
 const previous=JSON.parse(await readFile(new URL('./fixtures/fleet45-silhouettes.json',import.meta.url),'utf8'));
 for(let id=0;id<9;id++){
  const old=previous[id].masks.map(s=>{const b=Buffer.from(s,'base64');return Uint8Array.from({length:8192},(_,i)=>(b[i>>3]>>(i%8))&1);});
  assert.ok(Math.max(...masks[id].map((m,k)=>diff(m,old[k])))>.045,'car '+id+' must change silhouette, not only paint');
  for(let view=0;view<2;view++)assert.ok(diff(masks[id][view],small[id][view])<.035,'mobile silhouette '+id+'/'+view);
  for(let j=0;j<id;j++)assert.ok(Math.max(...masks[id].map((m,k)=>diff(m,masks[j][k])))>(id===6&&j===4?.045:.09),id+'/'+j+' distinct profiles');
 }
 // The grand tourer is closed; the open off-roader really has no roof over its seats.
 const down=(id,x,z)=>new THREE.Raycaster(new THREE.Vector3(x,.3,z),new THREE.Vector3(0,-1,0)).intersectObject(full[id],true)[0]?.point.y??0;
 for(const x of [-.02,0,.01])for(const z of [-.02,.02]){assert.ok(down(4,x,z)>.075,'closed roof');assert.ok(down(6,x,z)<.085,'open cockpit '+down(6,x,z));}
 // Distinction is measured in rendered silhouettes, not names of retired ornaments.
 const hashes=full.map(source=>{const values=[];source.traverse(n=>{if(n.isMesh&&/^GT_(body|roof)/.test(n.name)&&n.material.name.startsWith('MAT_lime_enamel'))for(const a of [n.geometry.attributes.position,n.geometry.index].filter(Boolean))values.push(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));});return createHash('sha256').update(Buffer.concat(values)).digest('hex');});assert.equal(new Set(hashes).size,9,'painted shell including its roof distinguishes the nine variants');
});

test('all50 models receive one clipped atlas livery on desktop and mobile without mutating templates',()=>{
 for(let id=0;id<9;id++)for(const source of [full[id],mobile[id]]){
  assert.equal(source.userData.fleetRevision,63);
  const old=[];source.traverse(n=>{if(n.isMesh){assert.ok(!/^GT_factory_livery46/.test(n.name),'retired raised plates must be absent');assert.ok(!['GT_quarter_intake','GT_quarter_scoop','GT_intake_blade','GT_side_skirt','GT_side_skirt_touring','GT_venturi_blade'].includes(n.name),'49 must not reinstall a lateral bumper over the door graphics');old.push([n,n.visible,n.geometry,n.material]);}});
  for(const decal of [0,1,3,8]){
   const root=Scene3D.prototype.batch(source,n=>!hiddenStockPart(n.name,{decal}));
   addCarStyle(root,{chassis:id,appearance:{decal}},null,false,source);
   const graphics=[];root.traverse(n=>{if(n.name==='GT_factory_livery48')graphics.push(n);});
   // Straight from the coachbuilder a car is clean: only a chosen livery is laid on it.
   assert.equal(graphics.length,decal?1:0);if(!decal){root.traverse(n=>{if(n.userData.ownGeometry)n.geometry.dispose();});continue;}
   const g=graphics[0].geometry;assert.ok(g.attributes.position.count>150,id+'/'+decal+' '+g.attributes.position.count);assert.ok(g.attributes.uv&&g.attributes.normal&&g.attributes.color);
   for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));
   if(id===6){
    const painted=[];source.traverse(n=>{if(n.isMesh&&/^GT_(body|roof)/.test(n.name)&&n.material.name.startsWith('MAT_lime_enamel'))painted.push(n);});
    const ray=new THREE.Raycaster(),v=new THREE.Vector3(),normal=new THREE.Vector3(),sample=new THREE.Vector3();let checked=0;
    for(let i=0;i<g.attributes.position.count;i+=3){
     v.set(0,0,0);normal.set(0,0,0);
     for(let j=0;j<3;j++){v.add(sample.fromBufferAttribute(g.attributes.position,i+j));normal.add(sample.fromBufferAttribute(g.attributes.normal,i+j));}
     v.multiplyScalar(1/3);normal.multiplyScalar(1/3);
     // A decal is offset 0.1mm along its source normal. Test its triangle
     // centroid on the original surface, avoiding edge rounding false misses.
     if(normal.y<.9)continue;
     v.addScaledVector(normal,-.0001);
     ray.set(new THREE.Vector3(v.x,.3,v.z),new THREE.Vector3(0,-1,0));const hits=ray.intersectObjects(painted,false);assert.ok(hits.some(hit=>Math.abs(v.y-hit.point.y)<.003),'top marking must lie on an actual painted surface, including the lower nose lip');checked++;
    }
    assert.ok(checked>12);
   }
   const owned=new Set(),mats=new Set();root.traverse(n=>{if(n.userData.ownGeometry)owned.add(n.geometry);if(n.userData.ownMaterial)for(const m of [].concat(n.material))mats.add(m);});owned.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
  }
  for(const [n,visible,geometry,material] of old)assert.deepEqual([n.visible,n.geometry,n.material],[visible,geometry,material]);
 }
 assert.ok(hiddenStockPart('GT_rear_spoiler',{wing:1}),'classic stock spoiler is replaced too');
});

test('all four measured tyre pivots, diameter and track width survive the mobile LOD',()=>{
 for(let id=0;id<9;id++){
  const actual=wheelMounts(full[id]),compact=wheelMounts(mobile[id]);assert.equal(actual?.length,4);assert.equal(compact?.length,4);
  for(let k=0;k<4;k++){
   const a=actual[k],b=compact[k];assert.ok(a.radius>.02&&a.radius<.04,'plausible rolling radius');assert.ok(a.width>.009&&a.width<.04,'real tyre width');
   assert.ok(a.center.distanceTo(b.center)<.0008,`LOD pivot changed ${id}/${k}`);assert.ok(Math.abs(a.radius-b.radius)<.0006);assert.ok(Math.abs(a.width-b.width)<.001);
   assert.ok(Math.abs(a.center.y-a.radius)<.003,'tyres touch the road');assert.equal(Math.sign(a.center.x),k<2?-1:1);assert.equal(Math.sign(a.center.z),k%2?1:-1);
  }
  assert.ok(actual[2].center.x-actual[0].center.x>.16&&actual[2].center.x-actual[0].center.x<.22,'preserve physical wheelbase');
 }
});

test('all216 baked bearings derive from the current sources and share the fallback physical scale',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../assets/race-fleet/photographic-manifest.json',import.meta.url),'utf8'));
 const light=await Promise.all(Array.from({length:9},(_,id)=>readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url))));
 assert.equal(manifest.physicalTileWidthMetres,RACE_SPRITE_METRES);assert.equal(manifest.sheets.length,9);
 for(let id=0;id<9;id++){const entry=manifest.sheets.find(r=>r.file==='fleet-'+id+'.webp');assert.ok(entry);assert.equal(entry.frames,24);assert.equal(entry.source_sha256,createHash('sha256').update(light[id]).digest('hex'));}
 const budget=JSON.parse(await readFile(new URL('../assets/mobile-fleet/fleet63-manifest.json',import.meta.url),'utf8'));
 assert.equal(budget.totalGzipBytes,budget.cars.reduce((sum,c)=>sum+c.gzipBytes,0));assert.ok(budget.cars.every(c=>c.triangles<=61000),'phone geometry budget 63: undented skin');
 for(const c of budget.cars){assert.equal(c.sourceSHA256,createHash('sha256').update(light[c.chassis]).digest('hex'));assert.equal(c.fullSHA256,createHash('sha256').update(bytes[c.chassis]).digest('hex'));}
});
