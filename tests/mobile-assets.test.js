import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {HDRLoader}=await import('three/addons/loaders/HDRLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {PhotographicLighting,photographicLightURL}=await import('../src/render/photographic-lighting.js');
const {biomePhoto}=await import('../src/track/photo-biomes.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const assetURL=file=>new URL('../assets/'+file,import.meta.url);
const readAsset=file=>readFile(assetURL(file));
const arrayBuffer=bytes=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
async function loadAsset(file){const bytes=await readAsset(file);return file.endsWith('.gz')?parseCompressedKit(bytes):new GLTFLoader().parseAsync(arrayBuffer(bytes),'');}
function measures(roots){
 const geometries=new Set();for(const root of roots)root.traverse(n=>{if(n.geometry)geometries.add(n.geometry);});
 let triangles=0,bytes=0;
 for(const geometry of geometries){
  triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;
  for(const attr of Object.values(geometry.attributes))bytes+=attr.array.byteLength;
  bytes+=geometry.index?.array.byteLength??0;
 }
 return {triangles,bytes};
}
function webpSize(data){
 const type=data.toString('ascii',12,16);
 if(type==='VP8X')return [data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1];
 assert.equal(type,'VP8 ');return [data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383];
}

test('three actual-geometry loading renders decode at 16:9 within a combined 400KB transfer budget',async()=>{
 const manifest=JSON.parse(await readAsset('loading/manifest.json'));
 assert.deepEqual(manifest.images.map(entry=>entry.file).sort(),['grid.webp','track.webp','workshop.webp']);
 let total=0;
 for(const entry of manifest.images){
  const bytes=await readAsset('loading/'+entry.file);total+=bytes.byteLength;
  assert.deepEqual(webpSize(bytes),[960,540]);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 }
 assert.ok(total<400000);
 for(const source of manifest.sources){
  const bytes=await readFile(new URL('../'+source.file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
 }
});

test('2K mobile photographs preserve original orientation/provenance and require one quarter of RGBA texture memory',async()=>{
 const manifest=JSON.parse(await readAsset('biomes/mobile/manifest.json'));
 assert.equal(manifest.assets.length,7);
 for(const entry of manifest.assets){
  const bytes=await readAsset('biomes/mobile/'+entry.file),source=await readAsset('biomes/'+entry.file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  assert.equal(createHash('sha256').update(source).digest('hex'),entry.sourceSha256);
  const dimensions=webpSize(bytes),original=webpSize(source);
  assert.deepEqual(dimensions,[2048,1024]);assert.deepEqual(original,[4096,2048]);
  assert.equal(dimensions[0]*dimensions[1]*4,original[0]*original[1]);
  assert.ok(bytes.byteLength<450000,'mobile photograph exceeds network budget');
  assert.ok(biomePhoto(entry.file.slice(9,-5),{compact:true}).includes('/biomes/mobile/'));
 }
 assert.ok(biomePhoto('forest').includes('/biomes/location-forest'));
 assert.ok(!biomePhoto('orion',{compact:true}).includes('/mobile/'),'2K fictional plate needs no duplicate');
});

test('512px mobile HDRs retain scene-linear highlight energy and matching pixels, with quarter-sized texture buffers',async()=>{
 const manifest=JSON.parse(await readAsset('mobile/manifest.json'));
 const entries=manifest.assets.filter(entry=>entry.kind==='linearHDR');
 assert.equal(entries.length,8);
 for(const entry of entries){
  const bytes=await readAsset(entry.file),source=await readAsset(entry.source);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  assert.equal(createHash('sha256').update(source).digest('hex'),entry.sourceSha256);
  const small=new HDRLoader().parse(arrayBuffer(bytes)),full=new HDRLoader().parse(arrayBuffer(source));
  assert.deepEqual([small.width,small.height],[512,256]);
  assert.equal(small.data.byteLength,full.data.byteLength/4);
  let peak=0,smallSum=0,fullSum=0;
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
   const expected=[0,0,0];
   for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)for(let c=0;c<3;c++)
    expected[c]+=THREE.DataUtils.fromHalfFloat(full.data[((y*2+dy)*1024+x*2+dx)*4+c])/4;
   const maximum=Math.max(...expected);
   for(let c=0;c<3;c++){
    const value=THREE.DataUtils.fromHalfFloat(small.data[(y*512+x)*4+c]);
    assert.ok(Number.isFinite(value));
    assert.ok(Math.abs(value-expected[c])<maximum/64+1e-5,entry.file+' was recolored, rotated or tone mapped');
    peak=Math.max(peak,value);smallSum+=value;fullSum+=expected[c];
   }
  }
  assert.ok(Math.abs(smallSum/fullSum-1)<.01,'mean radiance changed');
  assert.ok(Math.abs(peak-entry.verifiedLinearPeak)<.005*peak);
  if(entry.file.endsWith('/forest.hdr')||entry.file.endsWith('/studio.hdr'))assert.ok(peak>10,'HDR highlights were clipped');
 }
 const requested=[];
 const lights=new PhotographicLighting(null,{loadAsync:async url=>{requested.push(url);return {dispose(){}};}},{compact:true});
 await lights.setTrack('forest');await lights.prepareStudio();
 assert.deepEqual(requested,[photographicLightURL('forest',{compact:true}),photographicLightURL('studio',{compact:true})]);
 assert.ok(requested.every(url=>url.includes('/lighting/mobile/')));lights.destroy();
});

test('mobile kit retains every prop, all 60 mechanical fittings and actual attachment bounds within reduced geometry memory',async()=>{
 const desktop=new AssetKit();
 for(const file of ['worldkit.glb.gz','mobile-gantry.glb','botanical.glb','parts.glb.gz','diorama.glb.gz','scenery15.glb.gz']){
  desktop.ingest(await loadAsset(file));
  if(file==='worldkit.glb.gz')desktop.distanceParts=new Map([...desktop.items].filter(([name])=>name.startsWith('PART_')));
 }
 const mobile=new AssetKit().ingest(await loadAsset('mobile/scene.glb.gz'));
 assert.deepEqual([...mobile.items.keys()].sort(),[...desktop.items.keys()].sort());
 assert.equal([...mobile.items.keys()].filter(name=>name.startsWith('PART_')).length,60);
 for(const [name,root] of mobile.items){
  const source=desktop.distanceParts.get(name)??desktop.items.get(name);
  const a=new THREE.Box3().setFromObject(root),b=new THREE.Box3().setFromObject(source);
  const tolerance=name.startsWith('PART_')?.00001:Math.max(.035,b.getSize(new THREE.Vector3()).length()*.04);
  assert.ok(a.min.distanceTo(b.min)<tolerance&&a.max.distanceTo(b.max)<tolerance,name+' silhouette or attachment moved');
  root.traverse(n=>{if(n.isMesh)for(const number of n.geometry.attributes.position.array)assert.ok(Number.isFinite(number));});
  if(name.startsWith('PART_'))assert.equal(measures([root]).triangles,measures([source]).triangles,name+' mechanical detail changed');
 }
 const a=measures(mobile.items.values()),b=measures([...desktop.items.values(),...desktop.distanceParts.values()]);
 assert.ok(a.triangles<b.triangles*.55,JSON.stringify({mobile:a,desktop:b}));
 assert.ok(a.bytes<b.bytes*.65,JSON.stringify({mobile:a,desktop:b}));
 mobile.destroy();desktop.destroy();
});

test('mobile bootstrap shares the v49 exterior and v51 mechanical parts between race and workshop without a second workshop download',async()=>{
 const originalFetch=globalThis.fetch,requests=[];
 globalThis.fetch=async url=>{
  if(String(url).startsWith('blob:'))return originalFetch(url);
  requests.push(new URL(url).pathname);return new Response(await readFile(new URL(url)));
 };
 const kit=new AssetKit(),boot=[],workshop=[];
 try{
  await kit.load({compact:true,onProgress:p=>boot.push({...p})});
  assert.equal(requests.length,3);assert.ok(requests[0].endsWith('/mobile/scene.glb.gz'));
  assert.ok(requests[1].endsWith('/workshop49/parts.glb.gz'));assert.ok(requests[2].endsWith('/workshop51/parts.glb.gz'));assert.equal(kit.items.get('MECH_motor_30').userData.workshopRevision,51);
  assert.deepEqual(boot.map(p=>[p.loaded,p.total]),[[0,2],[1,2],[2,2]]);
  const race=kit.distanceParts.get('PART_wheels_1'),before=measures([race]);
  const pending=kit.prepareWorkshop({onProgress:p=>workshop.push({...p})});
  assert.equal(kit.prepareWorkshop(),pending);await pending;
  assert.equal(requests.length,3);
  assert.equal(kit.revision,0);assert.equal(kit.distanceParts.get('PART_wheels_1'),race);
  assert.equal(kit.items.get('PART_wheels_1'),race);
  assert.equal(race.userData.workshop40,true);
  assert.ok(kit.items.has('MECH_motor_30'));
  assert.deepEqual(measures([race]),before);
  assert.deepEqual(workshop.map(p=>[p.loaded,p.total]),[[0,1],[1,1]]);
  await kit.prepareWorkshop();assert.equal(requests.length,3);
 }finally{kit.destroy();globalThis.fetch=originalFetch;}
});

test('replaced shared kit templates survive live clones and each owned buffer is disposed once, including late loads',()=>{
 const kit=new AssetKit(),events={old:0,next:0,material:0,late:0};
 const material=new THREE.MeshStandardMaterial(),old=new THREE.BoxGeometry(),next=new THREE.BoxGeometry();
 old.addEventListener('dispose',()=>events.old++);next.addEventListener('dispose',()=>events.next++);
 material.addEventListener('dispose',()=>events.material++);
 const make=geometry=>{const scene=new THREE.Scene(),root=new THREE.Mesh(geometry,material);root.name='PROP_test';scene.add(root);return {scene};};
 kit.ingest(make(old));const live=kit.clone('PROP_test');kit.ingest(make(next));
 assert.equal(live.geometry,old);assert.equal(live.userData.sharedAssets,true);
 assert.deepEqual(events,{old:0,next:0,material:0,late:0});
 kit.destroy();kit.destroy();assert.deepEqual(events,{old:1,next:1,material:1,late:0});
 const late=new THREE.BoxGeometry();late.addEventListener('dispose',()=>events.late++);
 const scene=new THREE.Scene(),root=new THREE.Mesh(late,new THREE.MeshStandardMaterial());root.name='PART_late';scene.add(root);
 kit.ingest({scene});assert.equal(events.late,1);assert.equal(kit.items.size,0);
});

test('a transient mobile package and fallback failure can retry the same kit without retaining partial resources',async()=>{
 const originalFetch=globalThis.fetch,kit=new AssetKit();let failures=2,requests=0;
 globalThis.fetch=async url=>{
  if(String(url).startsWith('blob:'))return originalFetch(url);
  requests++;if(failures-->0)return new Response('unavailable',{status:503});
  return new Response(await readFile(new URL(url)));
 };
 try{
  await assert.rejects(kit.load({compact:true}));
  assert.equal(kit.loadRequest,null);assert.equal(kit.progress,null);
  assert.equal(kit.items.size,0);assert.equal(kit.ownedRoots.size,0);
  const progress=[];await kit.load({compact:true,onProgress:p=>progress.push(p.loaded)});
  assert.deepEqual(progress,[0,1,2]);assert.equal(requests,5);
  // Two source scenes plus 60 replaced worldkit fitting roots and42 replaced mechanical roots remain owned.
  assert.equal(kit.ownedRoots.size,kit.items.size+104);
 }finally{kit.destroy();globalThis.fetch=originalFetch;}
});

for(const failedVersion of [49,51])test('a failed replacement catalogue '+failedVersion+' disposes the pending scene and permits a complete retry',async()=>{
 const originalFetch=globalThis.fetch,kit=new AssetKit();let fail=true;
 globalThis.fetch=async url=>{
  if(String(url).startsWith('blob:'))return originalFetch(url);
  if(String(url).includes('/workshop'+failedVersion+'/')&&fail){fail=false;return new Response('unavailable',{status:503});}
  return new Response(await readFile(new URL(url)));
 };
 try{
  await assert.rejects(kit.load({compact:true}));
  assert.equal(kit.ownedRoots.size,0);assert.equal(kit.items.size,0);assert.equal(kit.loadRequest,null);
  await kit.load({compact:true});assert.ok(kit.items.has('MECH_motor_30'));
  assert.equal(kit.distanceParts.get('PART_hood_8'),kit.items.get('PART_hood_8'));
 }finally{kit.destroy();globalThis.fetch=originalFetch;}
});

test('compact fleet preparations serialize decoder pressure, report real completed cars, and stop queued work after disposal',async()=>{
 const fleet=new VehicleModels(()=>{},{compact:true}),progress=[];let active=0,maximum=0,reads=0;
 fleet.read=async()=>{reads++;active++;maximum=Math.max(maximum,active);await new Promise(resolve=>setTimeout(resolve,2));active--;return new THREE.Group();};
 const roots=await fleet.loadMany([0,1,1,2],{onProgress:p=>progress.push({...p})});
 assert.equal(reads,3);assert.equal(maximum,1);assert.equal(roots.length,3);
 assert.deepEqual(progress.map(p=>[p.loaded,p.total]),[[0,3],[1,3],[2,3],[3,3]]);
 const pending=fleet.loadMany([3,4,5]);fleet.destroy();await pending;
 assert.equal(reads,3);assert.equal(fleet.templates.size,0);assert.equal(fleet.requests.size,0);
});

test('discarding GLB catalogue nodes does not dispose resources still owned by CAR_GT',async()=>{
 const scene=new THREE.Scene(),car=new THREE.Group(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshStandardMaterial();
 car.name='CAR_GT';scene.add(car,new THREE.Mesh(geometry,material));car.add(new THREE.Mesh(geometry,material));
 let freedGeometry=0,freedMaterial=0;geometry.addEventListener('dispose',()=>freedGeometry++);material.addEventListener('dispose',()=>freedMaterial++);
 const fleet=new VehicleModels();fleet.loader.loadAsync=async()=>({scene});await fleet.load(0);
 assert.equal(freedGeometry,0);assert.equal(freedMaterial,0);assert.equal(fleet.templates.get(0),car);
 fleet.destroy();assert.equal(freedGeometry,1);assert.equal(freedMaterial,1);
});
