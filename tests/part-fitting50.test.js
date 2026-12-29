import {fullCar} from './helpers/fleet63.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {fitExteriorPart,exteriorMounts}=await import('../src/render/part-fitting50.js');
const {addCarStyle,hiddenStockPart}=await import('../src/render/car-style.js');
const {effectiveParts}=await import('../src/game/workshop.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop49/parts.glb.gz',import.meta.url))));
const fleet=[];
for(let id=0;id<9;id++){
 const bytes=await fullCar(id),source=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');
 source.removeFromParent();source.updateMatrixWorld(true);fleet.push(source);
}
function vertices(root,callback){root.updateMatrixWorld(true);const p=new THREE.Vector3();root.traverse(node=>{if(!node.isMesh)return;const a=node.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(node.matrixWorld);callback(p,node,i);}});}
const dispose=root=>Scene3D.prototype.disposeCar.call({},root);
function supportingBody(source,x,z){const panels=[];source.traverse(n=>{if(n.isMesh&&((/^GT_body/i.test(n.name)&&n.material?.name?.startsWith('MAT_lime_enamel'))||n.name==='GT_shell63'))panels.push(n);});return new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObjects(panels,false)[0]?.point.y??null;}

test('all60 exterior variants fit nine actual chassis without losing primitives or mutating shared kit buffers',()=>{
 for(const source of fleet)for(const key of ['wing','wheels','hood','aero','lights','exhaust'])for(let level=1;level<=10;level++){
  const part=kit.clone('PART_'+key+'_'+level),original=[];
  part.traverse(n=>{if(n.isMesh)original.push({n,g:n.geometry,array:n.geometry.attributes.position.array.slice(),count:n.geometry.index?.count});});
  fitExteriorPart(part,key,source);
  const box=new THREE.Box3().setFromObject(part);
  assert.ok(!box.isEmpty(),key+level);
  assert.ok(box.min.y>-.005,`${source.userData.chassisId} ${key}${level} below road ${box.min.y}`);
  assert.ok(box.max.y<.2,`${key}${level} giant height`);
  vertices(part,p=>assert.ok(Number.isFinite(p.x+p.y+p.z)));
  for(const {n,g,array,count}of original){assert.deepEqual(g.attributes.position.array,array);assert.equal(n.geometry.index?.count,count);assert.equal(n.geometry.attributes.position.count,array.length/3);}
  const snapshot=[];vertices(part,p=>snapshot.push(p.x,p.y,p.z));fitExteriorPart(part,key,source);const again=[];vertices(part,p=>again.push(p.x,p.y,p.z));assert.deepEqual(again,snapshot,'fitting is idempotent');dispose(part);
 }
});

test('every aero arch follows its measured tyre radius and axle instead of the nominal33mm hub',()=>{
 for(const source of fleet)for(const level of [3,5,7,10]){
  const part=kit.clone('PART_aero_'+level),f=exteriorMounts(source),original=[];
  vertices(part,(p,n,i)=>{const x=p.x<0?-.091:.096,r=Math.hypot(p.x-x,p.y-.033);if((Math.abs(r-.041)<1e-5||Math.abs(r-.045)<1e-5)&&(Math.abs(Math.abs(p.z)-.081)<1e-5||Math.abs(Math.abs(p.z)-.096)<1e-5))original.push({n,i,r,quadrant:2*Number(p.x>0)+Number(p.z>0)});});
  assert.ok(original.length>=128);fitExteriorPart(part,'aero',source);part.updateMatrixWorld(true);
  for(const {n,i,r,quadrant}of original){const p=new THREE.Vector3().fromBufferAttribute(n.geometry.attributes.position,i).applyMatrix4(n.matrixWorld),m=f.mounts[quadrant];assert.ok(Math.abs(Math.hypot(p.x-m.center.x,p.y-m.center.y)-r*m.radius/.033)<1e-6);assert.ok(Math.abs(p.z-m.center.z)<=m.width/2+.00151);}
  dispose(part);
 }
});


test('front splitter width follows the nose instead of the widest rear fender',()=>{
 for(const source of fleet)for(let level=1;level<=10;level++){
  const f=exteriorMounts(source),part=kit.clone('PART_aero_'+level),plate=[];
  vertices(part,(p,n,i)=>{if(p.x>.1119&&(Math.abs(p.y-.021)<1e-5||Math.abs(p.y-.024)<1e-5))plate.push({n,i});});
  fitExteriorPart(part,'aero',source);part.updateMatrixWorld(true);
  const box=new THREE.Box3();for(const {n,i}of plate)box.expandByPoint(new THREE.Vector3().fromBufferAttribute(n.geometry.attributes.position,i).applyMatrix4(n.matrixWorld));
  assert.ok(!box.isEmpty());assert.ok(box.max.z-box.min.z<=f.nose.max.z-f.nose.min.z+.00601);assert.ok(box.max.x<=f.body.max.x+.00401);dispose(part);
 }
});


test('splitter outline stays within5mm of the independently intersected body profile on all nine chassis',()=>{
 for(const source of fleet){
  const profiles=new Map(),plane=new THREE.Plane(new THREE.Vector3(0,0,1)),line=new THREE.Line3(),hit=new THREE.Vector3();
  const profile=z=>{const key=z.toFixed(6);if(profiles.has(key))return profiles.get(key);let front=-Infinity;plane.constant=-z;
   source.traverse(n=>{if(!n.isMesh||!/^GT_(body|shell63)$/i.test(n.name))return;
    const p=n.geometry.attributes.position,index=n.geometry.index;
    for(let i=0;i<(index?.count??p.count);i+=3)for(let k=0;k<3;k++){
     line.start.fromBufferAttribute(p,index?index.getX(i+k):i+k).applyMatrix4(n.matrixWorld);
     line.end.fromBufferAttribute(p,index?index.getX(i+(k+1)%3):i+(k+1)%3).applyMatrix4(n.matrixWorld);
     if(plane.intersectLine(line,hit))front=Math.max(front,hit.x);
    }
   });profiles.set(key,front);return front;
  };
  for(let level=1;level<=10;level++){
   const part=kit.clone('PART_aero_'+level),plate=[];vertices(part,(p,n,i)=>{if(p.x>.1119&&(Math.abs(p.y-.021)<1e-5||Math.abs(p.y-.024)<1e-5))plate.push({n,i});});
   fitExteriorPart(part,'aero',source);part.updateMatrixWorld(true);
   const check=(p,lip=.005)=>{const front=profile(p.z);assert.ok(Number.isFinite(front));assert.ok(p.x-front<=lip,`oversized nose lip ${p.x-front} on aero${level} car ${fleet.indexOf(source)} z ${p.z}`);assert.ok(p.y>=.00149,'plate must clear the track');};
   const selected=new Map();for(const {n,i}of plate){if(!selected.has(n))selected.set(n,new Set());selected.get(n).add(i);check(new THREE.Vector3().fromBufferAttribute(n.geometry.attributes.position,i).applyMatrix4(n.matrixWorld));}
   // Check interpolation between authored corners too, not only the vertices.
   for(const [n,indices]of selected){const g=n.geometry,a=g.attributes.position,index=g.index;
    for(let i=0;i<(index?.count??a.count);i+=3)for(let k=0;k<3;k++){
     const ia=index?index.getX(i+k):i+k,ib=index?index.getX(i+(k+1)%3):i+(k+1)%3;if(!indices.has(ia)||!indices.has(ib))continue;
     const start=new THREE.Vector3().fromBufferAttribute(a,ia).applyMatrix4(n.matrixWorld),end=new THREE.Vector3().fromBufferAttribute(a,ib).applyMatrix4(n.matrixWorld);
     // Between two corners the plate is straight: it may bridge an air intake, as a real splitter does.
     for(const t of [.25,.5,.75])check(start.clone().lerp(end,t),.013);
    }
   }
   dispose(part);
  }
 }
});

test('bonnet adapter bases contact the real body ahead of the glass, including the low Hypercar',()=>{
 for(const source of fleet)for(let level=1;level<=10;level++){
  const f=exteriorMounts(source),part=kit.clone('PART_hood_'+level),base=[];
  vertices(part,(p,n,i)=>{if(Math.abs(p.y-.0705)<1e-5&&p.x>=.0314&&p.x<=.1226&&Math.abs(p.z)<=.0356)base.push({n,i});});
  assert.ok(base.length);fitExteriorPart(part,'hood',source);part.updateMatrixWorld(true);
  for(const {n,i}of base){const p=new THREE.Vector3().fromBufferAttribute(n.geometry.attributes.position,i).applyMatrix4(n.matrixWorld);assert.ok(p.x>f.glass.max.x,`hood${level} behind glazing`);const y=supportingBody(source,p.x,p.z);assert.notEqual(y,null,'adapter must have real supporting bonnet');assert.ok(Math.abs(p.y-y-.00035)<.000003,`floating adapter ${p.y-y}`);}
  dispose(part);
 }
});


test('tall hood variants retain uniform proportions within the low chassis protrusion budget',()=>{
 for(const source of fleet)for(let level=1;level<=10;level++){
  const f=exteriorMounts(source),part=kit.clone('PART_hood_'+level),height=new THREE.Box3().setFromObject(part).max.y-.0705;
  fitExteriorPart(part,'hood',source);assert.equal(part.scale.x,part.scale.y);assert.equal(part.scale.y,part.scale.z);
  if([4,5,7,8,9,10].includes(level)){
   const cap=Math.max(.006,Math.min(.013,(f.body.max.y-f.body.min.y)*.18));assert.ok(height*part.scale.y<=cap+1e-8,`oversized scoop${level}`);
  }else assert.ok(Math.abs(part.scale.x-Math.min(f.scale,(f.hoodEnd-f.hoodStart)/.091))<1e-8,'flat vents keep their useful area');
  dispose(part);
 }
});

test('wheel replacements preserve actual tyre size and source transformations never change local attachments',()=>{
 for(const source of fleet){
  const f=exteriorMounts(source),part=kit.clone('PART_wheels_8');fitExteriorPart(part,'wheels',source);
  for(const hub of part.children){const m=f.mounts[2*Number(hub.position.x>0)+Number(hub.position.z>0)],box=new THREE.Box3().setFromObject(hub);assert.ok(hub.position.distanceTo(m.center)<1e-7);assert.ok(Math.abs((box.max.y-box.min.y)/2-m.radius)<.00001);}
  const transformed=source.clone(true);transformed.position.set(17,3,-4);transformed.rotation.set(.3,.5,1.2);transformed.scale.setScalar(5);transformed.updateMatrixWorld(true);
  const moved=exteriorMounts(transformed);for(let i=0;i<4;i++)assert.ok(moved.mounts[i].center.distanceTo(f.mounts[i].center)<1e-6);
  dispose(part);
 }
});

test('actual automatic upgrade rendering keeps selection and private fitted-buffer lifecycle',()=>{
 const car={chassis:8,upgrades:{motor:8,brake:8,grip:8,diffuser:8}},look=effectiveParts(car),source=fleet[8],root=new THREE.Group(),sourceEvents=[];
 for(const key of ['hood','aero'])kit.items.get('PART_'+key+'_'+look[key]).traverse(n=>{if(n.isMesh){let events=0;n.geometry.addEventListener('dispose',()=>events++);sourceEvents.push(()=>events);}});
 addCarStyle(root,car,kit,false,source);
 for(const key of ['hood','aero','wheels','exhaust'])assert.ok(root.getObjectByName('PART_'+key+'_'+look[key]));
 const privateEvents=[];root.traverse(n=>{if(n.userData.ownGeometry){let events=0;n.geometry.addEventListener('dispose',()=>events++);privateEvents.push(()=>events);}});
 assert.ok(privateEvents.length);dispose(root);assert.ok(privateEvents.every(get=>get()===1));assert.ok(sourceEvents.every(get=>get()===0));assert.deepEqual(effectiveParts(car),look);
});


test('equipping aero replaces the real original front splitter on all fleet shapes and restores it in stock mode',()=>{
 let frontSplitters=0;
 for(const source of fleet){
  const stock=[],equipped=[],plain=[];source.traverse(n=>{if(n.isMesh){stock.push(n);if(!hiddenStockPart(n.name,{aero:4}))equipped.push(n);if(!hiddenStockPart(n.name,{aero:0}))plain.push(n);}});
  for(const node of stock.filter(n=>/^GT_(front_splitter|splitter|side_skirt)/.test(n.name))){assert.ok(!equipped.includes(node),node.name+' doubled under the new aero kit');assert.ok(plain.includes(node),'stock aero must remain without an upgrade');if(node.name.startsWith('GT_front_splitter'))frontSplitters++;}
  for(const node of stock.filter(n=>/^GT_body/.test(n.name)))assert.ok(equipped.includes(node),'body must remain intact');
 }
 // The coachbuilt noses are one piece with the car: there is nothing to double.
 assert.equal(frontSplitters,0);
});

test('rear aero fins mount inside every chassis with only4mm behind its tail, while the two reported cars contact actual underbody geometry',()=>{
 for(const [id,source]of fleet.entries())for(let level=1;level<=10;level++){
  const f=exteriorMounts(source),part=kit.clone('PART_aero_'+level),refs=[];
  vertices(part,(p,n,i)=>{if(p.x<-.1319&&[.014,.024,.028,.038].some(y=>Math.abs(p.y-y)<1e-5))refs.push({n,i,original:p.clone()});});
  fitExteriorPart(part,'aero',source);part.updateMatrixWorld(true);
  const box=new THREE.Box3(),points=refs.map(r=>({...r,p:new THREE.Vector3().fromBufferAttribute(r.n.geometry.attributes.position,r.i).applyMatrix4(r.n.matrixWorld)}));
  for(const {p}of points)box.expandByPoint(p);
  assert.ok(box.min.x>=f.body.min.x-.00401,'rear lip cannot become a disconnected tail');
  assert.ok(box.max.x>f.body.min.x+.015,'the inner fin edge must sit under the chassis');
  if((id===4&&level===3)||(id===8&&level===5)){
   const front=points.filter(r=>Math.abs(r.original.x+.132)<1e-5),closest=front.reduce((a,b)=>Math.abs(a.p.z)<Math.abs(b.p.z)?a:b),edge=front.filter(r=>Math.abs(r.p.z-closest.p.z)<1e-6),low=Math.min(...edge.map(r=>r.p.y)),high=Math.max(...edge.map(r=>r.p.y));
   const probeMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),underbody=[];
   source.traverse(n=>{if(n.isMesh&&!/^GT_(tyre|alloy|wheel|factory|glazing)/i.test(n.name)){const mesh=new THREE.Mesh(n.geometry,probeMaterial);mesh.matrixAutoUpdate=false;mesh.matrix.copy(n.matrixWorld);mesh.updateMatrixWorld(true);underbody.push(mesh);}});
   const ray=new THREE.Raycaster(new THREE.Vector3(closest.p.x,-.1,closest.p.z),new THREE.Vector3(0,1,0));
   assert.ok(ray.intersectObjects(underbody,false).some(h=>h.point.y>=low&&h.point.y<=high),'reported floating fin must actually meet the underbody after mounting');probeMaterial.dispose();
  }
  dispose(part);
 }
});
test('rear pipes leave the car at the bumper: the tips clear it by a finger and never float behind',()=>{
 for(const source of fleet)for(const level of [1,2,3,4,5,7,8,9]){
  const f=exteriorMounts(source),part=kit.clone('PART_exhaust_'+level);fitExteriorPart(part,'exhaust',source);part.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(part);assert.ok(f.body.min.x-box.min.x<=.0071,source.userData.chassisId+' '+level+' sticks out '+(f.body.min.x-box.min.x));assert.ok(box.min.x<f.body.min.x+.04,source.userData.chassisId+' '+level+' is lost inside');dispose(part);
 }
});
