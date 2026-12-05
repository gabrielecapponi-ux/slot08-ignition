import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {raceLiveryGeometry}=await import('../src/render/race-livery.js');
const {rasterizeTriangles}=await import('../src/render/software-raster.js');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const {SoftwareGarage}=await import('../src/render/garage-software.js');

test('race markings are clipped to painted triangles, keep openings clear and lie within 0.1mm',()=>{
 const root=new THREE.Group(),paint=new THREE.MeshStandardMaterial({name:'MAT_lime_enamel'});
 // A bonnet with a real centre opening: the decal must not bridge it.
 for(const z of [-.038,.038]){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.14,.040,8,2).rotateX(-Math.PI/2),paint);mesh.name='GT_body';mesh.position.set(.100,.070,z);root.add(mesh);
 }
 const geo=raceLiveryGeometry(root,0,0),positions=geo.attributes.position,uv=geo.attributes.uv;
 assert.ok(positions.count>0);
 for(let i=0;i<positions.count;i++){
  assert.ok(Math.abs(positions.getY(i)-.0701)<1e-7,'marking offset matches the skin');
  assert.ok(Math.abs(positions.getZ(i))>=.018-1e-7,'open centre remains clear');
  assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
 }
 const cached=raceLiveryGeometry(root,0,0);assert.notEqual(geo,cached);geo.dispose();assert.ok(cached.attributes.position.count>0,'each installed car owns its upload');
 const bytes=cached.attributes.position.array.slice();
 for(let decal=1;decal<=6;decal++)raceLiveryGeometry(root,0,decal).dispose();
 assert.deepEqual(cached.attributes.position.array,bytes,'evicting a CPU template cannot invalidate an installed clone');
 const rebuilt=raceLiveryGeometry(root,0,0);assert.deepEqual(rebuilt.attributes.position.array,bytes,'revisiting an evicted livery reproduces the same surface');rebuilt.dispose();
 cached.dispose();paint.dispose();root.traverse(o=>o.geometry?.dispose());
});

test('fallback decals preserve alpha cutouts, nearby bodywork and texel detail',()=>{
 const image={width:4,height:4,data:new Uint8ClampedArray(64)},p=[{x:0,y:0,z:.6},{x:4,y:0,z:.6},{x:0,y:4,z:.6},{x:0,y:0,z:.5},{x:4,y:0,z:.5},{x:0,y:4,z:.5}];
 const body={ia:0,ib:1,ic:2,opacity:1,shade:'#ff0000'},tex={width:2,height:1,flipY:false,data:Uint8Array.from([0,255,0,255,0,0,255,0])};
 const decal={ia:3,ib:4,ic:5,opacity:1,shade:'#ffffff',decal:true,texture:tex,uv:[0,0,1,0,0,1]};
 rasterizeTriangles(image,p,[decal,body]);
 assert.deepEqual(Array.from(image.data.slice(0,4)),[0,255,0,255]);
 assert.deepEqual(Array.from(image.data.slice(8,12)),[255,0,0,255],'transparent texels expose the red paint');
 const front={...body,shade:'#ffff00',rgb:undefined};for(const point of p.slice(0,3))point.z=.4;
 rasterizeTriangles(image,p,[decal,front]);assert.deepEqual(Array.from(image.data.slice(0,4)),[255,255,0,255],'a decal behind nearer geometry stays hidden');
});

test('fallback decal sampling is perspective correct rather than sliding across a tilted bonnet',()=>{
 const image={width:4,height:4,data:new Uint8ClampedArray(64)},p=[{x:0,y:0,z:.5,iw:1},{x:4,y:0,z:.5,iw:.05},{x:0,y:4,z:.5,iw:1}];
 const texture={width:2,height:1,flipY:false,data:Uint8Array.from([255,0,0,255,0,255,0,255])};
 rasterizeTriangles(image,p,[{ia:0,ib:1,ic:2,opacity:1,shade:'#ffffff',decal:true,texture,uv:[0,0,1,0,0,0]}]);
 assert.deepEqual(Array.from(image.data.slice(8,12)),[255,0,0,255]);
});

test('inspection fade also fades the markings instead of leaving opaque stickers',()=>{
 const image={width:4,height:4,data:new Uint8ClampedArray(64)},p=[{x:0,y:0,z:.6},{x:4,y:0,z:.6},{x:0,y:4,z:.6},{x:0,y:0,z:.5},{x:4,y:0,z:.5},{x:0,y:4,z:.5}];
 const texture={width:1,height:1,flipY:false,data:Uint8Array.from([0,255,0,255])};
 rasterizeTriangles(image,p,[{ia:0,ib:1,ic:2,opacity:1,shade:'#ff0000',depth:1.8},{ia:3,ib:4,ic:5,opacity:.5,shade:'#ffffff',decal:true,texture,uv:[0,0,1,0,0,1],depth:1.5}]);
 assert.deepEqual(Array.from(image.data.slice(0,4)),[128,128,0,255]);
});

test('transparent decal quads blend shared diagonals exactly once in either winding and submission order',()=>{
 const points=[{x:0,y:0,z:.6},{x:4,y:0,z:.6},{x:4,y:4,z:.6},{x:0,y:4,z:.6},{x:0,y:0,z:.5},{x:4,y:0,z:.5},{x:4,y:4,z:.5},{x:0,y:4,z:.5}];
 const texture={width:1,height:1,flipY:false,data:Uint8Array.from([0,255,0,255])};
 for(const clockwise of [false,true])for(const reverse of [false,true]){
  const image={width:4,height:4,data:new Uint8ClampedArray(64)};
  const body=[{ia:0,ib:1,ic:2,opacity:1,shade:'#ff0000'},{ia:0,ib:2,ic:3,opacity:1,shade:'#ff0000'}];
  const decals=[[4,5,6],[4,6,7]].map(indices=>{
   if(clockwise)indices.reverse();const [ia,ib,ic]=indices;
   return {ia,ib,ic,opacity:.5,shade:'#ffffff',decal:true,texture,uv:[0,0,0,0,0,0],depth:1.5};
  });
  if(reverse)decals.reverse();rasterizeTriangles(image,points,[...body,...decals]);
  for(let i=0;i<image.data.length;i+=4)assert.deepEqual([...image.data.slice(i,i+4)],[128,128,0,255],`pixel ${i/4}, winding ${clockwise}, reverse ${reverse}`);
 }
});

test('real GT glass inspection removes roof markings in WebGL and software without poisoning the normal livery cache',async()=>{
 const bytes=await readFile(new URL('../assets/fleet-0.glb',import.meta.url));
 const source=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');
 source.removeFromParent();source.updateMatrixWorld(true);
 const roof=source.getObjectByName('GT_roof'),box=new THREE.Box3().setFromObject(roof).expandByScalar(.0002),point=new THREE.Vector3();
 const full=raceLiveryGeometry(source,0,0),cut=raceLiveryGeometry(source,0,0,{excludeRoof:true});
 const roofMarks=[];
 for(let i=0;i<full.attributes.position.count;i++){point.fromBufferAttribute(full.attributes.position,i);if(box.containsPoint(point))roofMarks.push(point.clone());}
 assert.ok(roofMarks.length>0,'the normal car actually carries a roof number/stripe');
 assert.ok(cut.attributes.position.count>0&&cut.attributes.position.count<full.attributes.position.count);
 for(let i=0;i<cut.attributes.position.count;i++){point.fromBufferAttribute(cut.attributes.position,i);assert.equal(box.containsPoint(point),false,'no decal vertex remains on the removed roof');}
 const normalAgain=raceLiveryGeometry(source,0,0);assert.deepEqual(normalAgain.attributes.position.array,full.attributes.position.array);assert.equal(roof.visible,true);
 const car={id:'workshop',ai:true,chassis:0,upgrades:{},appearance:{paint:'#e53920'}};
 const renderer=Object.assign(Object.create(Scene3D.prototype),{fleet:{forChassis:()=>source},cars:new Map(),scene:new THREE.Scene(),rig:{detail:'glass'},contactShadow:()=>null,mobileMaterials(){}});
 const model=renderer.modelFor(car),installed=model.getObjectByName('GT_factory_livery48');
 assert.deepEqual(installed.geometry.attributes.position.array,cut.attributes.position.array,'the actual WebGL assembly propagates the inspection mask');
 const software=SoftwareGarage.prototype.mesh.call({},source,car,'glass');
 const key=p=>[p.x,p.y,p.z].map(v=>Math.round(v*1e7)).join(','),softwarePoints=new Set(software.vertices.map(key));
 assert.equal(roofMarks.some(p=>softwarePoints.has(key(p))),false,'software assembly cannot leave the original roof stickers floating');
 renderer.disposeCar(model);renderer.lacquer?.dispose();full.dispose();cut.dispose();normalAgain.dispose();source.traverse(node=>{node.geometry?.dispose();for(const material of [].concat(node.material??[]))material.dispose();});
});
