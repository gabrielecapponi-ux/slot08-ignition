import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {benchView,studioPartShade}=await import('../src/render/part-bench.js');
const {rasterizeSmoothTriangles}=await import('../src/render/software-raster.js');
const {SoftwareGarage}=await import('../src/render/garage-software.js');
const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop40/parts.glb.gz',import.meta.url))));kit.useWorkshopParts();
const bytes=await readFile(new URL('../assets/fleet-0.glb',import.meta.url));
const stock=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');stock.removeFromParent();
const image=(w=32,h=32)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
const canvas=(w=256,h=192)=>{
 const c={width:w,height:h};c.getContext=()=>({clearRect(){},createImageData:()=>image(w,h),putImageData:i=>{c.image=i;}});return c;
};
function quad(points,faces,x,y,w,h,z,color,opacity=1){
 const base=points.length;points.push({x,y,z},{x:x+w,y,z},{x:x+w,y:y+h,z},{x,y:y+h,z});
 for(const [a,b,c] of [[0,1,2],[0,2,3]])faces.push({ia:base+a,ib:base+b,ic:base+c,colors:[color,color,color],opacity});
}
const digest=root=>{
 const hash=createHash('sha256');root.updateMatrixWorld(true);
 root.traverse(n=>{if(n.isMesh){hash.update(new Uint8Array(n.geometry.attributes.position.array.buffer,n.geometry.attributes.position.array.byteOffset,n.geometry.attributes.position.array.byteLength));hash.update(JSON.stringify(n.matrixWorld.elements));hash.update(JSON.stringify([n.material.uuid,n.material.color.getHex(),n.material.roughness,n.material.metalness]));}});
 return hash.digest('hex');
};

test('studio conductors keep copper-coloured reflections, while rough rubber remains dark',()=>{
 const normal=new THREE.Vector3(.1,.68,.73).normalize(),copper=new THREE.Color('#ad6630');
 const metal=studioPartShade(copper,normal,{metalness:1,roughness:.28});
 assert.ok(metal.r>metal.g*2&&metal.g>metal.b*2);
 assert.ok(Math.abs(metal.r/metal.g-copper.r/copper.g)<1e-10,'metal reflection preserves conductor tint');
 const rubber=studioPartShade(new THREE.Color('#101419'),normal,{metalness:0,roughness:.74});
 const alloy=studioPartShade(new THREE.Color('#b6c1c8'),normal,{metalness:1,roughness:.25});
 assert.ok(Math.max(rubber.r,rubber.g,rubber.b)<.08);assert.ok(alloy.r>rubber.r*5);
});

test('smooth macro alpha sorts transparent surfaces, clips behind opaque parts and does not double-blend shared edges',()=>{
 const p=[],f=[];quad(p,f,0,0,32,32,3,[0,0,255]);quad(p,f,0,0,32,32,1,[255,0,0],.5);quad(p,f,0,0,32,32,2,[0,255,0],.5);
 const out=rasterizeSmoothTriangles(image(),p,f);
 for(const [x,y] of [[6,6],[6,9],[9,6],[20,20]]){
  const at=(y*32+x)*4;assert.deepEqual([...out.data.slice(at,at+4)],[128,64,64,255]);
 }
 const q=[],g=[];quad(q,g,0,0,32,32,0,[80,90,100]);quad(q,g,0,0,32,32,1,[255,0,0],.7);
 assert.deepEqual([...rasterizeSmoothTriangles(image(),q,g).data.slice(0,4)],[80,90,100,255]);
 const r=[],h=[];quad(r,h,0,0,32,32,1,[40,90,150],.5);const alpha=rasterizeSmoothTriangles(image(),r,h);
 assert.deepEqual([...alpha.data.slice((6*32+6)*4,(6*32+6)*4+4)],[40,90,150,128]);
});

test('depth occlusion darkens a real recess without changing a sloped plane or transparent background',()=>{
 const p=[],f=[];quad(p,f,0,0,32,32,0,[180,180,180]);p.forEach(v=>v.z=v.x*.01);
 const plain=rasterizeSmoothTriangles(image(),p,f),flat=rasterizeSmoothTriangles(image(),p,f,{occlusion:{radius:3,depthRadius:.1,strength:.23}});
 assert.deepEqual(flat.data,plain.data);
 const q=[],g=[];quad(q,g,0,0,32,32,.08,[180,180,180]);quad(q,g,4,0,10,32,0,[180,180,180]);quad(q,g,18,0,10,32,0,[180,180,180]);
 const raw=rasterizeSmoothTriangles(image(),q,g),cavity=rasterizeSmoothTriangles(image(),q,g,{occlusion:{radius:3,depthRadius:.1,strength:.23}}),at=(16*32+16)*4;
 assert.ok(cavity.data[at]<raw.data[at]-5);
 for(let i=3;i<raw.data.length;i+=4)assert.equal(cavity.data[i],raw.data[i]);
});

test('all31 brake macros show the actual controller and four pads at useful size without moving installed geometry',()=>{
 for(let level=0;level<=30;level++){
  const root=kit.items.get('MECH_brake_'+level),before=digest(root),c=canvas();
  const result=benchView(c,{kit},{upgrades:{brake:level}},'brake');
  assert.equal(result.status,'ready');assert.match(result.reason,/quattro pinze/);
  assert.ok(result.pixels>c.width*c.height*.18,`${level}: controller must not shrink to a few pixels`);
  assert.equal(digest(root),before,'display arrangement cannot mutate the mounted kit');
 }
});

test('stock bonnet macro follows the selected paint without mutating source material',()=>{
 const renderer={kit,fleet:{exact:()=>stock}},before=digest(stock),reds=canvas(),blues=canvas();
 assert.equal(benchView(reds,renderer,{color:'#f72515'},'hood').status,'ready');
 assert.equal(benchView(blues,renderer,{color:'#1555f7'},'hood').status,'ready');
 let difference=0;for(let i=0;i<reds.image.data.length;i+=4)difference+=Math.abs(reds.image.data[i]-blues.image.data[i])+Math.abs(reds.image.data[i+2]-blues.image.data[i+2]);
 assert.ok(difference>100000);assert.equal(digest(stock),before);
});

test('software garage disposes each owned temporary once and never the shared fleet or kit buffers',()=>{
 const geometries=new Map(),materials=new Map(),sourceGeometries=new Set(),sourceMaterials=new Set();
 for(const root of [stock,...kit.items.values()])root.traverse(n=>{if(n.isMesh){sourceGeometries.add(n.geometry);sourceMaterials.add(n.material);}});
 const disposeGeometry=THREE.BufferGeometry.prototype.dispose,disposeMaterial=THREE.Material.prototype.dispose;
 THREE.BufferGeometry.prototype.dispose=function(){geometries.set(this,(geometries.get(this)??0)+1);};
 THREE.Material.prototype.dispose=function(){materials.set(this,(materials.get(this)??0)+1);};
 try{
  const mesh=SoftwareGarage.prototype.mesh.call({kit},stock,{chassis:0,appearance:{hood:8,wheels:6,wing:7},upgrades:{motor:20}},'motor');
  assert.ok(mesh.faces.length>100);assert.ok(geometries.size>0&&materials.size>0);
  for(const [g,count] of geometries){assert.equal(count,1);assert.equal(sourceGeometries.has(g),false);}
  for(const [m,count] of materials){assert.equal(count,1);assert.equal(sourceMaterials.has(m),false);}
 }finally{THREE.BufferGeometry.prototype.dispose=disposeGeometry;THREE.Material.prototype.dispose=disposeMaterial;}
});
