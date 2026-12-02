import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {terrainFringe}=await import('../src/render/terrain-fringe.js');
const {plantStand,naturalizePlants}=await import('../src/render/trees.js');
const {varyTerrainSampling}=await import('../src/render/natural-surfaces.js');
const {grassVertices,grassIndices}=await import('../src/render/verge-mesh.js');
const {weatheredBoulders}=await import('../src/render/diorama.js');

test('terrain continuation joins the existing edge without approaching any race lane',()=>{
 for(const level of [0,1,2,7,10,14]){
  const track=createTrack(level,{lanes:4}),field=createLandscape(track),mesh=terrainFringe(track,field,new THREE.MeshStandardMaterial()),g=mesh.geometry,p=g.attributes.position;
  assert.ok(p.array.every(Number.isFinite));assert.equal(g.index.count/3,1024);
  for(let i=0;i<g.attributes.normal.count;i++)assert.ok(g.attributes.normal.getY(i)>.85,'fringe faces up toward the camera');
  for(let i=0;i<128;i++){const x=p.getX(i),z=p.getZ(i);assert.ok(Math.abs(p.getY(i)-(field.height(x,z)-.016))<.00002);assert.ok(field.distance(x,z)>3.7);}
 }
});
test('folded foliage stays inside the previous geometry budget and grass has slender dimensions',()=>{
 for(const species of ['oak','pine','palm']){
  const root=new THREE.Group();plantStand(species,[{x:0,y:0,scale:1},{x:2,y:3,scale:.8}],root,'dry');assert.equal(root.children.length,2);
  let triangles=0;
  for(const mesh of root.children){triangles+=mesh.geometry.attributes.position.count/3;assert.equal(mesh.count,2);assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));}
  assert.ok(triangles<5500,species+': '+triangles);
  const wood=root.children[0];assert.equal(wood.geometry.attributes.uv.count,wood.geometry.attributes.position.count);assert.equal(wood.material.map.colorSpace,THREE.SRGBColorSpace);assert.equal(wood.material.bumpMap.colorSpace,THREE.NoColorSpace);
 }
 assert.equal(grassIndices.length/3,192);assert.ok(Math.max(...grassVertices.filter((_,i)=>i%3===1))<.12);
});
test('botanical palette and scale are applied once without tinting unrelated catalogue assets',()=>{
 const foliage=new THREE.MeshStandardMaterial({name:'Botanical sprays',map:new THREE.Texture()}),root=new THREE.Group();root.add(new THREE.Mesh(new THREE.BoxGeometry(),foliage));
 const other=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:'#0099ff'})),kit={items:new Map([['PROP_pine',root],['PROP_warehouse',other]]),footprints:new Map([['PROP_pine',1]])};
 const color=other.material.color.getHex();naturalizePlants(kit);const material=root.children[0].material;
 assert.ok(material.color.r>material.color.b);assert.equal(root.scale.x,.82);assert.equal(other.material.color.getHex(),color);
 naturalizePlants(kit);assert.equal(root.scale.x,.82);assert.equal(root.children[0].material,material);assert.equal(kit.footprints.get('PROP_pine'),.82);
});
test('ground variation preserves aligned relief and adds one colour sample without allocating textures',()=>{
 const map=new THREE.Texture(),normal=new THREE.Texture(),rough=new THREE.Texture();
 const material=new THREE.MeshStandardMaterial({map,normalMap:normal,roughnessMap:rough});
 const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 varyTerrainSampling(material);material.onBeforeCompile(shader);
 for(const channel of ['vMapUv','vNormalMapUv','vRoughnessMapUv'])assert.ok(shader.vertexShader.includes(channel+'+=terrainWarp;'));
 assert.equal((shader.fragmentShader.match(/texture2D\(map,/g)||[]).length,2);
 assert.ok(shader.fragmentShader.includes('#include <normal_fragment_maps>'));
 assert.ok(shader.fragmentShader.includes('#include <roughnessmap_fragment>'));
 assert.ok(!shader.vertexShader.includes('texture2D'));
 assert.equal(material.map,map);assert.equal(material.normalMap,normal);assert.equal(material.roughnessMap,rough);
});

test('fieldstones have smoothly joined lighting normals without adding vertices or raising their bases',()=>{
 const mesh=weatheredBoulders([{x:2,y:3,z:.2,angle:.7,scale:.4}], 'forest');
 const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal;
 assert.equal(p.count,n.count);assert.ok(n.array.every(Number.isFinite));
 let rounded=0;
 for(let i=0;i<n.count;i+=3){
  const a=new THREE.Vector3().fromBufferAttribute(n,i),b=new THREE.Vector3().fromBufferAttribute(n,i+1);
  if(a.distanceTo(b)>.001)rounded++;
 }
 assert.ok(rounded>p.count/3*.6,'rock retained flat normals on most triangles');
 assert.ok(p.count/3<500,'normal smoothing must not subdivide geometry');
 const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);
 assert.ok(matrix.elements[13]<.2,'stone base is embedded in the soil');
 mesh.geometry.dispose();mesh.material.dispose();
});

test('photographic locations instantiate relevant scenery at measured scale without toy animals, mushrooms or fantasy landmarks',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
 const {MiniatureWorld}=await import('../src/render/world.js');
 const {naturalPropScale}=await import('../src/render/natural-scenery.js');
 const previous={window:globalThis.window,document:globalThis.document,self:globalThis.self,createImageBitmap:globalThis.createImageBitmap};
 globalThis.window={matchMedia:()=>({matches:false})};globalThis.self=globalThis;
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})})})};
 const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/mobile/scene.glb.gz',import.meta.url))));
 const instance=kit.instance.bind(kit),recorded=[];
 kit.instance=(name,sites,parent)=>{if(sites.length)recorded.push({name,sites});instance(name,sites,parent);};
 try{
  const themes=new Set();
  for(let level=0;level<15;level++){
   const track=createTrack(level,{lanes:4});if(themes.has(track.theme))continue;themes.add(track.theme);recorded.length=0;
   const world=new MiniatureWorld(track,kit);
   assert.equal(world.root.userData.photographic,true);assert.equal(world.animated.length,0);
   assert.ok(recorded.length>0);
   for(const {name,sites}of recorded){
    assert.ok(!/mushroom|flower|deer|fox|rabbit|owl|ibex|tortoise|cactus|mesa|rock_arch|ANIM_bird/.test(name),track.theme+': '+name);
    if(track.theme==='forest'||track.theme==='harbor')assert.ok(!/cliff15|cascade15|neon_/.test(name));
    for(const site of sites)assert.ok(Number.isFinite(site.scale)&&site.scale>0&&Number.isFinite(site.z));
   }
   const rocks=world.root.getObjectByName('Fieldstone outcrops');
   if(rocks){
    const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
    for(let i=0;i<rocks.count;i++){rocks.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);assert.ok(Math.max(...scale.toArray())<.72);}
   }
   const ownGeometry=new Set(),ownMaterials=new Set();world.root.traverse(n=>{
    if(n.userData.sharedAssets)return;
    if(n.geometry)ownGeometry.add(n.geometry);
    for(const material of [].concat(n.material??[]))ownMaterials.add(material);
   });
   for(const geo of ownGeometry)geo.dispose();for(const mat of ownMaterials)mat.dispose();
  }
  assert.equal(themes.size,7);
  assert.ok(naturalPropScale('fern',1)<.3&&naturalPropScale('boulder',1)<.65);
 }finally{
  kit.destroy();for(const [key,value]of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;
 }
});

test('distant ground borrows asynchronously loaded textures and owns only its fade material',()=>{
 const track=createTrack(0,{lanes:4}),source=new THREE.MeshStandardMaterial({map:new THREE.Texture()}),fringe=terrainFringe(track,createLandscape(track),source);
 const color=new THREE.Texture(),normal=new THREE.Texture(),rough=new THREE.Texture();let disposals=0;
 for(const map of [color,normal,rough])map.addEventListener('dispose',()=>disposals++);
 source.map=color;source.normalMap=normal;source.roughnessMap=rough;source.normalScale.set(.3,.3);fringe.onBeforeRender();
 assert.notEqual(fringe.material,source);assert.equal(fringe.material.fog,false);assert.equal(fringe.material.depthWrite,false);
 assert.equal(fringe.material.map,color);assert.equal(fringe.material.normalMap,normal);assert.equal(fringe.material.roughnessMap,rough);assert.equal(fringe.material.normalScale.x,.3);
 fringe.material.dispose();assert.equal(disposals,0,'main terrain remains the texture owner');
});
