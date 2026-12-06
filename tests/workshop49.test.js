import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
import {createHash} from 'node:crypto';
register('../scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');
const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const{AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const{benchView}=await import('../src/render/part-bench.js');
const{installHardware}=await import('../src/render/atelier.js');
const{fitAssemblyMounts,fitBrakeMounts}=await import('../src/render/assembly48.js');
const{Scene3D}=await import('../src/render/scene3d.js');
const raw=await readFile(new URL('../assets/workshop49/parts.glb.gz',import.meta.url));
const kit=new AssetKit().ingest(await parseCompressedKit(raw));kit.useWorkshopParts();
const manifest=JSON.parse(await readFile(new URL('../assets/workshop49/manifest.json',import.meta.url)));
const definitions=JSON.parse(await readFile(new URL('../assets/workshop49/families.json',import.meta.url)));
const categories=['motor','grip','brake','brush','gearing','diffuser'];
const levels=[0,3,8,13,18,23,28];
const macro=(key,level)=>{
 const width=256,height=192;let pixels;const c={width,height,getContext:()=>({clearRect(){},createImageData:()=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(image){pixels=image.data;}})};
 const result=benchView(c,{kit},{chassis:0,upgrades:{[key]:level}},key);assert.equal(result.status,'ready');assert.ok(result.pixels>100);return pixels;
};

test('all246 real49 assemblies retain identifiers and their own measurable geometry within the mobile kit budget',()=>{
 assert.equal(kit.items.size,246);assert.equal(manifest.rootCount,246);assert.equal(manifest.version,49);
 assert.equal(manifest.sha256,createHash('sha256').update(raw).digest('hex'));
 assert.ok(raw.byteLength<2_500_000);assert.ok(manifest.bufferBytes<10*1024*1024);assert.equal(manifest.reimportVerified,true);
 for(const category of categories){
  const shapes=new Set(),families=new Set();
  for(let level=0;level<=30;level++){
   const root=kit.items.get(`MECH_${category}_${level}`);assert.ok(root);assert.equal(root.userData.workshopRevision,49);assert.equal(root.userData.level,level);
   assert.equal(root.userData.architecture,definitions.categories[category].families[root.userData.family]);assert.ok(definitions.categories[category].featuresByFamily[root.userData.family].length>8);
   families.add(root.userData.architecture);shapes.add(manifest.variants.find(v=>v.name===root.name).geometrySha256);
   root.updateMatrixWorld(true);assert.ok(root.matrixWorld.elements.every(Number.isFinite));
  }
  assert.equal(shapes.size,31);assert.equal(families.size,7);
 }
});

test('all42 actual mechanical families differ in silhouette and pixels at the real garage macro size',()=>{
 let disposed=0;const originals=new Set();for(const root of kit.items.values())root.traverse(n=>{if(n.isMesh)originals.add(n.geometry);});originals.forEach(g=>g.addEventListener('dispose',()=>disposed++));
 for(const category of categories){
  let previous;
  for(const level of levels){
   const pixels=macro(category,level);
   if(previous){
    let union=0,mask=0,changed=0;
    for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]||previous[i+3])union++;if(!!pixels[i+3]!==!!previous[i+3])mask++;if(Math.abs(pixels[i]-previous[i])+Math.abs(pixels[i+1]-previous[i+1])+Math.abs(pixels[i+2]-previous[i+2])+Math.abs(pixels[i+3]-previous[i+3])>60)changed++;}
    assert.ok(mask/union>.07,`${category}/${level}: silhouette ${(mask/union).toFixed(3)}`);
    assert.ok(changed/union>.18,`${category}/${level}: pixels ${(changed/union).toFixed(3)}`);
   }
   previous=pixels;
  }
 }
 assert.equal(disposed,0,'macro must never dispose shared kit templates');
});

test('the49 brake is an electrical controller with no fake wheel pads, and fitting remains safe and idempotent',async()=>{
 const bytes=await readFile(new URL('../assets/fleet-0.glb',import.meta.url));const source=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');source.removeFromParent();source.updateMatrixWorld(true);
 for(let level=0;level<=30;level++){
  const root=new T.Group();installHardware(root,{upgrades:{brake:level,motor:level,gearing:level}},true,{kit});
  let calipers=0;root.getObjectByName(`MECH_brake_${level}`).traverse(n=>{if(n.isMesh&&/caliper/i.test(n.material.name))calipers++;});assert.equal(calipers,0);
  assert.equal(fitBrakeMounts(root,source),0);fitAssemblyMounts(root,source);root.updateMatrixWorld(true);
  const before=[];root.traverse(n=>before.push(n.matrixWorld.elements.slice()));fitAssemblyMounts(root,source);root.updateMatrixWorld(true);let i=0;root.traverse(n=>assert.deepEqual(n.matrixWorld.elements,before[i++]));
  for(const key of ['motor','brake','gearing']){const box=new T.Box3().setFromObject(root.getObjectByName(`MECH_${key}_${level}`));assert.ok(box.min.y>0&&box.max.y<.070,key+'/'+level);}
  Scene3D.prototype.disposeCar.call({},root);
 }
});

test('no automatic or selected aero kit reinstalls a bumper across the middle of a door',()=>{
 for(let level=1;level<=10;level++){
  const root=kit.items.get('PART_aero_'+level),p=new T.Vector3();root.updateMatrixWorld(true);
  root.traverse(n=>{if(!n.isMesh)return;const a=n.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);assert.ok(!(Math.abs(p.x)<.040&&Math.abs(p.z)>.065),'side bumper '+level);}});
 }
});
