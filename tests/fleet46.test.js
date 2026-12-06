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
const {Scene3D}=await import('../src/render/scene3d.js');
const {RACE_SPRITE_METRES}=await import('../src/render/race-turntable.js');
const full=[],mobile=[],bytes=[];
for(let id=0;id<9;id++){
 const raw=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));bytes.push(raw);
 const compact=gunzipSync(await readFile(new URL('../assets/mobile-fleet/fleet-'+id+'.glb.gz',import.meta.url)));
 for(const [data,list] of [[raw,full],[compact,mobile]]){const root=(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene.getObjectByName('CAR_GT');root.removeFromParent();root.updateMatrixWorld(true);list.push(root);}
}
const diff=(a,b)=>{let union=0,different=0;for(let i=0;i<a.length;i++){union+=a[i]||b[i];different+=a[i]!==b[i];}return different/union;};
const masks=full.map(silhouettes),small=mobile.map(silhouettes);

test('all nine49 silhouettes differ materially from45 and each other even without colour; mobile retains them',async()=>{
 const previous=JSON.parse(await readFile(new URL('./fixtures/fleet45-silhouettes.json',import.meta.url),'utf8'));
 for(let id=0;id<9;id++){
  const old=previous[id].masks.map(s=>{const b=Buffer.from(s,'base64');return Uint8Array.from({length:8192},(_,i)=>(b[i>>3]>>(i%8))&1);});
  assert.ok(Math.max(...masks[id].map((m,k)=>diff(m,old[k])))>.045,'car '+id+' must change silhouette, not only paint');
  for(let view=0;view<2;view++)assert.ok(diff(masks[id][view],small[id][view])<.035,'mobile silhouette '+id+'/'+view);
  for(let j=0;j<id;j++)assert.ok(Math.max(...masks[id].map((m,k)=>diff(m,masks[j][k])))>.09,id+'/'+j+' distinct profiles');
 }
 assert.equal(full[6].getObjectByName('GT_roof'),undefined,'Targa has a real opening');
 assert.ok(full[8].getObjectByName('GT_flying_buttress'));
 assert.ok(full[7].getObjectByName('GT_body_rear_wheel_spat'));
 assert.ok(full[5].getObjectByName('GT_wing_swan_neck'));
});

test('all49 models receive one clipped atlas livery on desktop and mobile without mutating templates',()=>{
 for(let id=0;id<9;id++)for(const source of [full[id],mobile[id]]){
  assert.equal(source.userData.fleetRevision,49);
  const old=[];source.traverse(n=>{if(n.isMesh){assert.ok(!/^GT_factory_livery46/.test(n.name),'retired raised plates must be absent');assert.ok(!['GT_quarter_intake','GT_quarter_scoop','GT_intake_blade','GT_side_skirt','GT_side_skirt_touring','GT_venturi_blade'].includes(n.name),'49 must not reinstall a lateral bumper over the door graphics');old.push([n,n.visible,n.geometry,n.material]);}});
  for(const decal of [0,1,3,8]){
   const root=Scene3D.prototype.batch(source,n=>!hiddenStockPart(n.name,{decal}));
   addCarStyle(root,{chassis:id,appearance:{decal}},null,false,source);
   const graphics=[];root.traverse(n=>{if(n.name==='GT_factory_livery48')graphics.push(n);});assert.equal(graphics.length,1);
   const g=graphics[0].geometry;assert.ok(g.attributes.position.count>300);assert.ok(g.attributes.uv&&g.attributes.normal&&g.attributes.color);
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
     ray.set(new THREE.Vector3(v.x,.3,v.z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(painted,false)[0];assert.ok(hit,'top marking must not bridge the open cockpit');assert.ok(Math.abs(v.y-hit.point.y)<.003);checked++;
    }
    assert.ok(checked>12);
   }
   const owned=new Set(),mats=new Set();root.traverse(n=>{if(n.userData.ownGeometry)owned.add(n.geometry);if(n.userData.ownMaterial)for(const m of [].concat(n.material))mats.add(m);});owned.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
  }
  for(const [n,visible,geometry,material] of old)assert.deepEqual([n.visible,n.geometry,n.material],[visible,geometry,material]);
 }
 assert.ok(hiddenStockPart('GT_rear_spoiler',{wing:1}),'classic stock spoiler is replaced too');
});

test('all four tyre pivots and diameter remain at the homologated slot chassis locations for every body and LOD',()=>{
 for(let id=0;id<9;id++)for(const source of [full[id],mobile[id]]){
  const boxes=Array.from({length:4},()=>new THREE.Box3()),v=new THREE.Vector3();
  source.traverse(n=>{if(!n.isMesh||!/^GT_tyre/.test(n.name))return;const p=n.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);boxes[2*Number(v.x>0)+Number(v.z>0)].expandByPoint(v);}});
  boxes.forEach((box,k)=>{const center=box.getCenter(new THREE.Vector3());assert.ok(Math.abs(center.x-(k<2?-.091:.096))<.0005);assert.ok(Math.abs(Math.abs(center.z)-.075)<.0006);assert.ok(Math.abs(center.y-.026)<.0005);assert.ok(Math.abs(box.max.y-box.min.y-.0522)<.001);});
 }
});

test('all216 baked bearings derive from the current sources and share the fallback physical scale',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../assets/race-fleet/photographic-manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.physicalTileWidthMetres,RACE_SPRITE_METRES);assert.equal(manifest.sheets.length,9);
 for(let id=0;id<9;id++){const entry=manifest.sheets.find(r=>r.file==='fleet-'+id+'.webp');assert.ok(entry);assert.equal(entry.frames,24);assert.equal(entry.source_sha256,createHash('sha256').update(bytes[id]).digest('hex'));assert.equal(entry.decal_sha256,createHash('sha256').update(await readFile(new URL('../assets/fleet49/liveries48/fleet-'+id+'.json',import.meta.url))).digest('hex'));assert.equal(entry.atlas_sha256,createHash('sha256').update(await readFile(new URL('../assets/liveries48/race-decals.webp',import.meta.url))).digest('hex'));assert.ok(entry.minimum_silhouette_margin_px>=2);}
 const budget=JSON.parse(await readFile(new URL('../assets/mobile-fleet/fleet49-manifest.json',import.meta.url),'utf8'));
 assert.ok(budget.totalGzipBytes<2.5*1024*1024);assert.ok(budget.cars.every(c=>c.triangles<18000));
 for(const c of budget.cars)assert.equal(c.sourceSHA256,createHash('sha256').update(bytes[c.chassis]).digest('hex'));
});
