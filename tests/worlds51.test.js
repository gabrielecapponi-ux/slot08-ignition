import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile}from'node:fs/promises';
import {createHash}from'node:crypto';
import {inflateSync,gunzipSync}from'node:zlib';
import {register}from'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const{WORLD_DETAIL51,assembleWorldDetail51,createWorldDetail51}=await import('../src/render/world-detail51.js');
const{createPlaygroundWorld,assemblePlaygroundWorld}=await import('../src/render/playground-world.js');
const{createTrack}=await import('../src/track/catalog.js');
const{createLandscape}=await import('../src/track/landscape.js');
const{pitPose49}=await import('../src/track/pit-lane49.js');
const{overviewFrame}=await import('../src/camera/overview.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:512,height:512,closed:0,close(){this.closed++;}});
globalThis.ProgressEvent??=class{constructor(type,values){Object.assign(this,values);}};
const dir=new URL('../assets/worlds51/',import.meta.url),themes=Object.keys(WORLD_DETAIL51);
const hash=b=>createHash('sha256').update(b).digest('hex');
function glb(bytes){const size=bytes.readUInt32LE(12);return{doc:JSON.parse(bytes.subarray(20,20+size)),bin:bytes.subarray(28+size)};}
function stream(a,pack){const ac=pack.doc.accessors[a],v=pack.doc.bufferViews[ac.bufferView];return pack.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
async function loaded(theme,mobile=true){const raw=await readFile(new URL(theme+(mobile?'-mobile':'')+'.glb',dir));return(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;}
// Minimal8-bit noninterlaced PNG reader for the baked texture pixel regression;
// geometry or a canvas dataset alone cannot prove the exported maps are usable.
function pngPixels(bytes){
 assert.equal(bytes.subarray(1,4).toString(),'PNG');let width,height,channels;const idat=[];
 for(let p=8;p<bytes.length;){const n=bytes.readUInt32BE(p),type=bytes.subarray(p+4,p+8).toString(),chunk=bytes.subarray(p+8,p+8+n);if(type==='IHDR'){width=chunk.readUInt32BE(0);height=chunk.readUInt32BE(4);assert.equal(chunk[8],8);assert.equal(chunk[12],0);channels=({2:3,6:4})[chunk[9]];assert.ok(channels);}if(type==='IDAT')idat.push(chunk);p+=n+12;}
 const raw=inflateSync(Buffer.concat(idat)),stride=width*channels,pixels=new Uint8Array(height*stride);let offset=0;
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){const filter=raw[offset++];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?pixels[i-channels]:0,b=y?pixels[i-stride]:0,c=y&&x>=channels?pixels[i-stride-channels]:0;pixels[i]=(raw[offset++]+([0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter]))&255;}}
 return{width,height,channels,pixels};
}

test('all eight mobile packs preserve actual Blender geometry and bounded, non-black PBR texture pixels',async()=>{
 for(const theme of themes){
  const raw=await readFile(new URL(theme+'.glb',dir)),phone=await readFile(new URL(theme+'-mobile.glb',dir)),compressed=await readFile(new URL(theme+'-mobile.glb.gz',dir)),a=glb(raw),b=glb(phone),manifest=JSON.parse(await readFile(new URL(theme+'-manifest.json',dir)));
  assert.equal(hash(raw),manifest.sha256);assert.equal(hash(phone),manifest.mobile.sha256);assert.deepEqual(gunzipSync(compressed),phone);assert.ok(compressed.length<1_000_000,theme+' network budget');
  assert.deepEqual(a.doc.meshes,b.doc.meshes);assert.deepEqual(a.doc.nodes,b.doc.nodes);assert.equal(manifest.reimportVerified,true);
  for(const mesh of a.doc.meshes)for(const p of mesh.primitives)for(const acc of [p.indices,...Object.values(p.attributes)])assert.equal(hash(stream(acc,a)),hash(stream(acc,b)),theme+' geometry stays exact');
  let memory=0;for(const image of b.doc.images??[]){const v=b.doc.bufferViews[image.bufferView],png=pngPixels(b.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength));assert.ok(png.width<=256&&png.height<=256);let sum=0,count=0,lo=255,hi=0;for(let i=0;i<png.pixels.length;i++)if(i%png.channels<3){const p=png.pixels[i];sum+=p;count++;lo=Math.min(lo,p);hi=Math.max(hi,p);}assert.ok(sum/count>20,'black texture is rejected');assert.ok(hi-lo>3,'texture contains actual surface detail');memory+=png.width*png.height*4*4/3;}
  assert.ok(memory<=2.1*1024*1024,theme+' decoded mobile texture budget');
 }
});

test('mapped fabric retains the colored pigment in COLOR_0 instead of an exporter-generated white channel',async()=>{
 const raw=glb(await readFile(new URL('playroom.glb',dir))),node=raw.doc.nodes.find(n=>n.name==='W51_bed__fabric'),primitive=raw.doc.meshes[node.mesh].primitives[0];assert.ok('COLOR_0'in primitive.attributes);assert.ok(!('COLOR_1'in primitive.attributes));
 const colors=stream(primitive.attributes.COLOR_0,raw);assert.ok(colors.some(v=>v<80),'the blue blanket is not an all-white vertex stream');
 const scene=await loaded('playroom');const bed=scene.getObjectByName('W51_bed');let textured=false;bed.traverse(o=>{if(o.isMesh&&o.material.map){assert.ok(o.material.vertexColors);textured=true;}});assert.ok(textured);const world=assembleWorldDetail51(createTrack(0,{playground:'playroom',lanes:4}),scene,{compact:true});world.destroy();
});

test('eight assembled worlds contain recognizable near-track props without road, pit or neighboring footprints intersecting',async()=>{
 for(const theme of themes){const track=createTrack(0,{playground:theme,lanes:4}),field=createLandscape(track),world=assembleWorldDetail51(track,await loaded(theme),{compact:true});
  assert.ok(world.placements.length>=16,theme);assert.ok(world.drawCalls<=(theme==='playroom'?12:9));assert.ok(world.triangles<100_000,theme+' race budget');assert.equal(new Set(world.placements.map(p=>p.name)).size,WORLD_DETAIL51[theme].length,'all authored prop families actually placed');
  assert.ok(world.placements.some(p=>p.hero&&p.sourceDistance<track.length*.16),'first straight has a hero object');
  for(let i=0;i<world.placements.length;i++){const p=world.placements[i];assert.ok(field.distance(p.x,p.y)>=.65+(track.extraWidth??0)+.50+p.footprint-1e-6);for(const q of world.placements.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=p.footprint+q.footprint+.20-1e-6);
   if(track.pitLane){const spec=track.pitLane;for(const side of [-1,1]){const lane=side===1?3:0,path={entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:lane,exitLane:lane,offset:Math.abs(spec.offset)*side};for(let k=0;k<=60;k++){const q=pitPose49(track,spec.entry+(spec.exit-spec.entry)*k/60,path);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)>=p.footprint+spec.width*.5+.35-1e-6);}}}
  }
  if(theme==='underwater'){const glass=world.root.children.find(o=>o.material?.name==='W51_surface_acrylic');assert.ok(glass.material.transparent&&glass.material.opacity<.2&&!glass.material.depthWrite);assert.ok(world.placements.filter(p=>['coral_cluster','kelp','amphora'].includes(p.name)).every(p=>p.z<-1.5),'organisms stay outside the dry observatory');}
  world.destroy();
 }
});

test('batching preserves original buffers and disposing an owned world releases each material, image and geometry once',async()=>{
 const source=await loaded('playroom'),original=[];source.traverse(o=>{if(o.isMesh)original.push({g:o.geometry,bytes:o.geometry.attributes.position.array.slice(),disposed:0});});for(const record of original)record.g.addEventListener('dispose',()=>record.disposed++);
 const world=assembleWorldDetail51(createTrack(0,{playground:'playroom',lanes:4}),source,{compact:true});for(const record of original){assert.deepEqual(record.g.attributes.position.array,record.bytes);assert.equal(record.disposed,1);}
 const resources=new Map(),images=new Set();world.root.traverse(o=>{for(const r of [o.geometry,o.material,...Object.values(o.material??{}).filter(v=>v?.isTexture)])if(r&&!resources.has(r)){resources.set(r,0);r.addEventListener('dispose',()=>resources.set(r,resources.get(r)+1));if(r.isTexture&&r.image?.close)images.add(r.image);}});
 const parent=new THREE.Group();parent.add(world.root);world.destroy();world.destroy();assert.equal(parent.children.length,0);assert.equal(world.root.children.length,0);for(const count of resources.values())assert.equal(count,1);for(const im of images)assert.equal(im.closed,1);
});

test('a temporary failed world load can genuinely retry, then progress reaches completion with scenery attached',async()=>{
 const originalFetch=globalThis.fetch,originalTexture=THREE.TextureLoader.prototype.loadAsync;let fail=true,attempts=0;
 globalThis.fetch=async input=>{const url=typeof input==='string'?input:input.url??String(input);if(url.includes('/assets/worlds51/')){attempts++;if(fail)return new Response('temporary',{status:503});return new Response(await readFile(new URL(url.replace(/\?.*$/,''))));}return originalFetch(input);};
 THREE.TextureLoader.prototype.loadAsync=async()=>{const t=new THREE.DataTexture(new Uint8Array([180,170,150,255]),1,1);t.needsUpdate=true;return t;};
 try{const track=createTrack(0,{playground:'playroom',lanes:4});await assert.rejects(createWorldDetail51(track,{compact:true}));assert.equal(attempts,2);fail=false;const progress=[];const world=await createPlaygroundWorld(track,{compact:true,onProgress:p=>progress.push(p)});assert.ok(world.root.getObjectByName('W51 populated playroom'));assert.ok(world.detail51.placements.length>=20);assert.equal(progress.at(-1).loaded,progress.at(-1).total);assert.equal(progress.at(-1).total,4);world.destroy();world.destroy();assert.equal(attempts,3);}
 finally{globalThis.fetch=originalFetch;THREE.TextureLoader.prototype.loadAsync=originalTexture;}
});


test('the bedroom is a solid textured room that blocks the photographic panorama in every horizontal direction',async()=>{
 const track=createTrack(0,{playground:'playroom',lanes:4}),world=assembleWorldDetail51(track,await loaded('playroom'),{compact:true});
 const shell=world.room;assert.ok(shell&&shell.drawCalls===4);assert.ok(shell.height>shell.roadTop+4.5&&shell.height>shell.tallest+1.2);
 for(const p of world.placements){assert.ok(p.x-p.footprint>shell.minX&&p.x+p.footprint<shell.maxX);assert.ok(p.y-p.footprint>shell.minZ&&p.y+p.footprint<shell.maxZ);}
 world.root.updateMatrixWorld(true);const origin=new THREE.Vector3((shell.minX+shell.maxX)/2,2,(shell.minZ+shell.maxZ)/2);
 for(let i=0;i<32;i++){const a=i*Math.PI/16,ray=new THREE.Raycaster(origin,new THREE.Vector3(Math.cos(a),0,Math.sin(a)));assert.ok(ray.intersectObject(shell.walls).length,'wall blocks panorama bearing '+i);}
 const up=new THREE.Raycaster(origin,new THREE.Vector3(0,1,0));assert.ok(up.intersectObject(shell.ceiling).length,'real ceiling above the road');
 for(const aspect of [320/844,390/844,844/390,1440/900])for(const mode of ['top','iso']){const f=overviewFrame(track,aspect,mode);for(let i=0;i<64;i++){const p=track.pose(track.length*i/64,0),target=new THREE.Vector3(p.x,p.z+.05,p.y),diff=target.clone().sub(f.eye),ray=new THREE.Raycaster(f.eye,diff.clone().normalize(),0,diff.length());assert.equal(ray.intersectObjects([shell.walls,shell.ceiling]).length,0,'overview remains clear through the cutaway ceiling');}}
 world.update(0,'drone');assert.equal(shell.ceiling.visible,true);world.update(0,'top');assert.equal(shell.ceiling.visible,false);world.update(0,'chase');assert.equal(shell.ceiling.visible,true);
 assert.ok(shell.walls.material.map&&shell.walls.material.normalMap);assert.ok(world.root.getObjectByName('W51 closed window glazing'));
 world.destroy();
});


test('angled Blender frames use actual vertex minima and seaside feet remain on visible sand',async()=>{
 function measured(source){const data=new Map();source.updateMatrixWorld(true);for(const root of source.children){if(!root.name.startsWith('W51_'))continue;const points=[];let min=Infinity;root.traverse(o=>{if(!o.isMesh)return;for(let i=0;i<o.geometry.attributes.position.count;i++){const p=new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);points.push(p);min=Math.min(min,p.y);}});data.set(root.name.slice(4),{min,feet:points.filter(p=>p.y<min+.025)});}return data;}
 // This independently visits the mesh vertices. A transformed bounding box can
 // claim the chair extends 0.478m below its feet and wrongly raise it by0.73m.
 for(const theme of themes){const source=await loaded(theme),actual=measured(source),track=createTrack(0,{playground:theme,lanes:4}),field=createLandscape(track),world=assembleWorldDetail51(track,source,{compact:true});
  for(const p of world.placements){if(theme==='underwater')continue;const bottom=p.z+actual.get(p.name).min*p.scale;assert.ok(Math.abs(bottom-(field.height(p.x,p.y)-.024))<1e-6,theme+'/'+p.name+' actual support height');}world.destroy();
 }
 for(const career of [null,30]){const source=await loaded('seaside'),actual=measured(source),track=createTrack(0,{playground:'seaside',career,lanes:4}),detail=assembleWorldDetail51(track,source,{compact:true}),world=assemblePlaygroundWorld(track,new THREE.Group(),new THREE.Texture(),{compact:true,detailed:true});world.root.updateMatrixWorld(true);const ground=world.root.getObjectByName('E45 detailed ground'),cx=(track.bounds.minX+track.bounds.maxX)/2;
  for(const p of detail.placements){const transform=new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.z,p.y),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.angle),new THREE.Vector3(p.scale,p.scale,p.scale));
   for(const local of actual.get(p.name).feet){const foot=local.clone().applyMatrix4(transform),shore=track.shorelineY+2*Math.sin((foot.x-cx)*.10)+.7*Math.sin((foot.x-cx)*.37);assert.ok(foot.z<shore,'sand is not discarded below '+p.name);const hit=new THREE.Raycaster(new THREE.Vector3(foot.x,10,foot.z),new THREE.Vector3(0,-1,0)).intersectObject(ground)[0];assert.ok(hit,'visible terrain below '+p.name);assert.ok(Math.abs(foot.y-hit.point.y)<.12,p.name+' does not float above the triangulated shore');}
  }detail.destroy();world.destroy();
 }
});
