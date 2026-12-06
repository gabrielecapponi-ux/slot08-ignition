import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {parseCompressedKit}=await import('../src/render/asset-kit.js');
const {assemblePlaygroundWorld,PLAYGROUND_WORLDS}=await import('../src/render/playground-world.js');
const {createLandscape}=await import('../src/track/landscape.js');
const {biomePhoto}=await import('../src/track/photo-biomes.js');
const source=await readFile(new URL('../assets/environments45/props.glb.gz',import.meta.url));
function track(theme){return {theme,index:45,length:Math.PI*12,extraWidth:.2,tunnels:[{start:2,end:4}],bounds:{minX:-6,maxX:6,minY:-4,maxY:4},sample(s){const a=s/6;return{x:6*Math.cos(a),y:4*Math.sin(a),z:0,nx:Math.cos(a),ny:Math.sin(a),tx:-Math.sin(a),ty:Math.cos(a)};}};}
for(const theme of ['playroom','garden','seaside','orbital','underwater'])test(theme+' has recognizable real GLB props, clear road, bounded mobile geometry and complete disposal',async()=>{
 const kit=await parseCompressedKit(source),t=track(theme),map=new THREE.DataTexture(new Uint8Array(16).fill(255),2,2),world=assemblePlaygroundWorld(t,kit.scene,map,{compact:true}),field=createLandscape(t);
 for(const [x,y]of [[0,0],[6,0],[-6,4],[12,12],[-15,-10]])assert.equal(world.groundHeight(x,y),field.height(x,y));
 const places=world.root.userData.placements;assert.ok(places.length>=12);assert.ok(new Set(places.map(p=>p.name)).size>=4);
 assert.ok(world.root.userData.propTriangles<80000,theme+' '+world.root.userData.propTriangles);
 for(const p of places){assert.ok(field.distance(p.x,p.y)>=1.12+t.extraWidth+p.footprint-1e-8);assert.ok(Number.isFinite(world.groundHeight(p.x,p.y)));}
 let draws=0,geometryBytes=0,materials=new Set(),geometries=new Set();world.root.traverse(o=>{if(o.isMesh){draws++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));geometries.add(o.geometry);materials.add(o.material);if(o.isInstancedMesh){assert.ok(o.instanceMatrix.array.every(Number.isFinite));if(o.name.endsWith(' instances'))assert.ok(o.geometry.attributes.color,'authored vertex pigment missing');}}});
 for(const g of geometries)for(const a of Object.values(g.attributes))geometryBytes+=a.array.byteLength;
 assert.ok(draws<=32,theme+' draws '+draws);assert.ok(geometryBytes<4*1024*1024,theme+' vertexBytes '+geometryBytes);
 const apron=world.root.getObjectByName('E45 continuous ground perimeter');assert.ok(apron);assert.equal(apron.geometry.attributes.position.count,640);assert.ok(apron.geometry.boundingBox.min.x<t.bounds.minX-500);assert.ok(apron.geometry.boundingBox.max.z>t.bounds.maxY+500);
 assert.ok(world.roofs.children.some(o=>o.name==='E45 physical tunnel vault'));
 if(theme==='underwater'){assert.ok(world.root.getObjectByName('E45 continuous dry acrylic observatory'));assert.ok(world.root.getObjectByName('E45 dry observatory foundation'));assert.equal(world.groundHeight(0,0),0);assert.ok(places.every(p=>p.tank||Math.hypot(p.x,p.y)>Math.hypot(6,4)+2.4));assert.equal(places.filter(p=>p.tank).length,3);assert.ok(world.root.getObjectByName('E45 sealed aquarium display tanks'));}
 world.update(.016,'chase',true,true);assert.equal(world.roofs.visible,true);world.update(.016,'top',false);assert.equal(world.roofs.visible,false);
 let freedG=0,freedM=0,freedT=0;for(const g of geometries)g.addEventListener('dispose',()=>freedG++);for(const m of materials)m.addEventListener('dispose',()=>freedM++);map.addEventListener('dispose',()=>freedT++);
 world.destroy();world.destroy();assert.equal(freedG,geometries.size);assert.equal(freedM,materials.size);assert.equal(freedT,1);assert.equal(world.root.children.length,0);
 console.log(JSON.stringify({theme,props:places.length,propTriangles:world.root.userData.propTriangles,draws,geometryBytes}));
});
test('all five worlds route their native master and separate2K mobile plates',()=>{for(const theme of ['playroom','garden','seaside','orbital','underwater']){const version=theme==='garden'?46:45;assert.match(biomePhoto(theme),new RegExp('environments'+version+'/'+theme+'\\.webp'));assert.match(biomePhoto(theme,{compact:true}),new RegExp('environments'+version+'/mobile/'+theme+'\\.webp'));}});

test('overview corner rays land inside the continuous perimeter in portrait and landscape, while central mesh stays unchanged',async()=>{
 const {createTrack}=await import('../src/track/catalog.js');const {overviewFrame}=await import('../src/camera/overview.js');
 for(const theme of PLAYGROUND_WORLDS){
  const track=createTrack(0,{playground:theme,lanes:4}),kit=await parseCompressedKit(source),world=assemblePlaygroundWorld(track,kit.scene,new THREE.DataTexture(new Uint8Array(16),2,2),{compact:true});
  const central=world.root.getObjectByName('E45 detailed ground');assert.equal(central.geometry.attributes.position.count,33*33);
  const apron=world.root.getObjectByName('E45 continuous ground perimeter'),bounds=apron.geometry.boundingBox;
  for(const aspect of [320/568,390/844,844/390,1440/900])for(const mode of ['iso','top']){
   const frame=overviewFrame(track,aspect,mode),camera=new THREE.PerspectiveCamera(frame.fov,aspect,.01,1000);camera.position.copy(frame.eye);camera.lookAt(frame.target);camera.updateMatrixWorld();
   for(const x of [-1,1])for(const y of [-1,1]){const direction=new THREE.Vector3(x,y,.5).unproject(camera).sub(camera.position).normalize();assert.ok(direction.y<0);const distance=((theme==='underwater'?-1.65:0)-camera.position.y)/direction.y,p=camera.position.clone().addScaledVector(direction,distance);assert.ok(p.x>bounds.min.x&&p.x<bounds.max.x&&p.z>bounds.min.z&&p.z<bounds.max.z,theme+mode+aspect);}
  }
  if(theme==='seaside'){const water=world.root.getObjectByName('E45 sea beyond dry beach'),box=new THREE.Box3().setFromObject(water);assert.ok(box.min.z>track.bounds.maxY+11,'water must not intersect core terrain or roads');}
  world.destroy();
 }
});
