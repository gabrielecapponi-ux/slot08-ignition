import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {wheelMounts,fitBrakeMounts,fitAssemblyMounts,replacesStockCalipers}=await import('../src/render/assembly48.js');
const {installHardware}=await import('../src/render/atelier.js');
const {installCarMotion,updateCarMotion}=await import('../src/render/wheel-motion.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const kit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop40/parts.glb.gz',import.meta.url))));
const electricKit=new AssetKit().ingest(await parseCompressedKit(await readFile(new URL('../assets/workshop49/parts.glb.gz',import.meta.url))));
const loader=new GLTFLoader(),fleet=[],legacyFleet=[];
for(let id=0;id<9;id++){
 const bytes=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));
 const source=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');
 source.removeFromParent();source.updateMatrixWorld(true);fleet.push(source);
}
for(const id of [2,7]){
 const bytes=await readFile(new URL('../assets/fleet50/legacy-rolling49/fleet-'+id+'.glb',import.meta.url));
 const source=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');
 source.removeFromParent();source.updateMatrixWorld(true);legacyFleet.push(source);
}
function pad(root){let mesh;root.traverse(node=>{if(node.isMesh&&/caliper/i.test(node.material.name))mesh=node;});return mesh;}
function quadrantBounds(root,predicate){
 root.updateMatrixWorld(true);const boxes=Array.from({length:4},()=>new THREE.Box3()),point=new THREE.Vector3();
 root.traverse(node=>{if(!node.isMesh||!predicate(node))return;
  const positions=node.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){point.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);boxes[2*Number(point.x>0)+Number(point.z>0)].expandByPoint(point);}
 });return boxes;
}
const dispose=root=>Scene3D.prototype.disposeCar.call({},root);
function crossingEdges(brake,wheels){
 const ray=new THREE.Raycaster(),a=new THREE.Vector3(),b=new THREE.Vector3(),direction=new THREE.Vector3();let crossings=0;
 brake.updateWorldMatrix(true,true);wheels.updateWorldMatrix(true,true);
 const geometry=pad(brake).geometry,positions=geometry.attributes.position,index=geometry.index,matrix=pad(brake).matrixWorld;
 for(let i=0;i<(index?.count??positions.count);i+=3)for(let edge=0;edge<3;edge++){
  a.fromBufferAttribute(positions,index?index.getX(i+edge):i+edge).applyMatrix4(matrix);
  b.fromBufferAttribute(positions,index?index.getX(i+(edge+1)%3):i+(edge+1)%3).applyMatrix4(matrix);
  const length=direction.subVectors(b,a).length();if(length<1e-8)continue;
  ray.set(a,direction.multiplyScalar(1/length));ray.near=1e-6;ray.far=length-1e-6;
  if(ray.intersectObject(wheels,true).length)crossings++;
 }
 return crossings;
}
function twoSided(root){root.traverse(node=>{if(node.isMesh){node.material=node.material.clone();node.material.side=THREE.DoubleSide;node.userData.ownMaterial=true;}});}

test('electric controller upgrades retain stock wheel calipers, mechanical castings replace them',()=>{
 for(let level=0;level<=30;level++){
  assert.equal(replacesStockCalipers(electricKit,level),false,'electronic controller '+level+' must preserve the brake detail');
  assert.equal(replacesStockCalipers(kit,level),true,'mechanical kit '+level+' must not double its calipers');
 }
 assert.equal(replacesStockCalipers(null),false);
});

test('all31 archived mechanical40 brake levels clear the immutable49 wheel castings',()=>{
 let oldOverlap=false;
 for(const source of legacyFleet){
  const spokes=quadrantBounds(source,node=>/^GT_wheel_spoke/.test(node.name));
  for(let level=0;level<=30;level++){
   const root=new THREE.Group(),brake=kit.clone('MECH_brake_'+level);root.add(brake);
   const before=quadrantBounds(brake,node=>/caliper/i.test(node.material.name));
   for(let side=0;side<4;side++)oldOverlap||=before[side].intersectsBox(spokes[side]);
   assert.equal(fitBrakeMounts(root,source),1);
   const after=quadrantBounds(brake,node=>/caliper/i.test(node.material.name));
   after.forEach((box,side)=>{
    assert.ok(!box.isEmpty());
    const gap=side%2?spokes[side].min.z-box.max.z:box.min.z-spokes[side].max.z;
    assert.ok(gap>=.0008,`brake level ${level}, quadrant ${side}: gap ${gap}`);
    assert.equal(box.intersectsBox(spokes[side]),false);
   });
   dispose(root);
  }
 }
 assert.equal(oldOverlap,true,'the measured original casting touched the spoke envelope');
});

test('all31 current electric controllers preserve factory geometry and fixed calipers on all nine50 bodies',()=>{
 for(const source of fleet){
  const template=Scene3D.prototype.batch(source),original=new Map();
  template.traverse(node=>{if(node.isMesh)original.set(node.geometry,node.geometry.attributes.position.array.slice());});
  for(let level=0;level<=30;level++){
   assert.equal(replacesStockCalipers(electricKit,level),false);
   // This is the same stock geometry retained by modelFor when the current
   // electric controller does not request mechanical caliper replacement.
   const root=template.clone(true),stock=[];
   root.traverse(node=>{if(node.isMesh){node.userData.ownGeometry=false;stock.push(node);}});
   root.updateMatrixWorld(true);const poses=stock.map(node=>node.matrixWorld.clone()),materials=stock.map(node=>node.material);
   const controller=electricKit.clone('MECH_brake_'+level);root.add(controller);
   assert.equal(pad(controller),undefined,'current controller contains no replacement wheel casting');
   fitAssemblyMounts(root,source);const motion=installCarMotion(root,source);
   const car={state:'slotted',distance:0,speed:.6,throttle:1};updateCarMotion(root,car,0);car.distance=.05;updateCarMotion(root,car,1/60);
   assert.notEqual(motion.angle,0,'stock wheels are being animated');root.updateMatrixWorld(true);
   stock.forEach((node,i)=>{
    assert.ok(original.has(node.geometry),'controller cannot replace a factory geometry');
    assert.ok(node.matrixWorld.equals(poses[i]),'factory geometry, including static calipers, cannot move with the controller');
    assert.equal(node.userData.brakeMounts48,undefined,'factory meshes are not refitted as kit40 castings');
    if(!node.userData.carSurface)assert.equal(node.material,materials[i],'static stock details do not receive the rolling shader');
   });
   dispose(root);
  }
  for(const [geometry,positions] of original)assert.deepEqual(geometry.attributes.position.array,positions,'shared factory buffers remain unchanged');
  dispose(template);
 }
});

test('mount coordinates stay chassis-local and fitting twice neither drifts nor mutates shared kit buffers',()=>{
 const source=fleet[0].clone(true),parent=new THREE.Group();parent.position.set(12,3,-7);parent.rotation.set(.3,.7,.2);parent.scale.setScalar(1.7);parent.add(source);
 const mounts=wheelMounts(source),reference=wheelMounts(fleet[0]);
 mounts.forEach((mount,i)=>{assert.ok(mount.center.distanceTo(reference[i].center)<1e-10);assert.ok(Math.abs(mount.radius-reference[i].radius)<1e-10);});
 const root=new THREE.Group(),brake=kit.clone('MECH_brake_30');root.add(brake);
 root.position.set(-4,2,8);root.rotation.set(.1,.4,-.2);
 const template=pad(kit.items.get('MECH_brake_30')),original=template.geometry,bytes=original.attributes.position.array.slice();
 let sourceFreed=0,privateFreed=0,materialFreed=0;
 const onSource=()=>sourceFreed++,onMaterial=()=>materialFreed++;
 original.addEventListener('dispose',onSource);template.material.addEventListener('dispose',onMaterial);
 try{
  assert.equal(fitBrakeMounts(root,source),1);const mesh=pad(root),geometry=mesh.geometry;
  assert.notEqual(geometry,original);assert.equal(mesh.material,template.material);
  geometry.addEventListener('dispose',()=>privateFreed++);const fitted=geometry.attributes.position.array.slice();
  assert.equal(fitBrakeMounts(root,source),0);assert.equal(mesh.geometry,geometry);assert.deepEqual(geometry.attributes.position.array,fitted);
  assert.deepEqual(original.attributes.position.array,bytes);
  dispose(root);assert.equal(privateFreed,1);assert.equal(sourceFreed,0);assert.equal(materialFreed,0);
 }finally{original.removeEventListener('dispose',onSource);template.material.removeEventListener('dispose',onMaterial);}
});

test('lower wheel mounts keep shafts, crown and engine round and above the tray without scaling the fitted brake twice',()=>{
 const source=fleet[0].clone(true),oldMounts=wheelMounts(source),point=new THREE.Vector3();
 source.traverse(node=>{
  if(!node.isMesh||!/^GT_(tyre|alloy|wheel_spoke)/.test(node.name))return;
  node.geometry=node.geometry.clone();const positions=node.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i);const mount=oldMounts[2*Number(point.x>0)+Number(point.z>0)],scale=.026/mount.radius;
   point.sub(mount.center).multiplyScalar(scale).add(new THREE.Vector3(mount.center.x,.026,mount.center.z));positions.setXYZ(i,point.x,point.y,point.z);
  }
 });
 const root=new THREE.Group();installHardware(root,{upgrades:{motor:30,brake:30,gearing:30}},true,{kit});
 fitAssemblyMounts(root,source);
 const shafts=root.children.filter(node=>node.name==='Asse rettificato');assert.equal(shafts.length,2);
 for(const shaft of shafts)assert.ok(Math.abs(shaft.position.y-.026)<1e-8);
 for(const key of ['motor','gearing']){
  const mechanism=root.children.find(node=>node.name.startsWith('MECH_'+key+'_'));
  assert.ok(Math.abs(mechanism.scale.x-mechanism.scale.y)<1e-10&&Math.abs(mechanism.scale.z-mechanism.scale.y)<1e-10,'round mechanisms cannot become flattened ellipses');
  const box=new THREE.Box3().setFromObject(mechanism);assert.ok(box.min.y>0);
 }
 const brake=pad(root),before=brake.geometry.attributes.position.array.slice(),scale=root.getObjectByName('MECH_motor_30').scale.clone();
 fitAssemblyMounts(root,source);assert.deepEqual(brake.geometry.attributes.position.array,before);assert.ok(root.getObjectByName('MECH_motor_30').scale.equals(scale));
 dispose(root);source.traverse(node=>{if(node.isMesh&&/^GT_(tyre|alloy|wheel_spoke)/.test(node.name))node.geometry.dispose();});
});

test('reinstalling stock wheel motion cannot clone another shader or rotate the same geometry twice',()=>{
 const root=Scene3D.prototype.batch(fleet[0]),first=installCarMotion(root,fleet[0]);
 const wheel=root.children.find(node=>node.userData.carSurface==='wheel'),material=wheel.material;
 assert.equal(installCarMotion(root,fleet[0]),first);assert.equal(wheel.material,material);
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader};material.onBeforeCompile(shader);
 assert.equal(shader.vertexShader.split('uniform vec4 slotAxles;').length-1,1);
 dispose(root);
});

test('narrower measured hubs shorten both axle shafts without flattening their circular section',()=>{
 const source=fleet[0].clone(true),oldMounts=wheelMounts(source),point=new THREE.Vector3();
 source.traverse(node=>{
  if(!node.isMesh||!/^GT_tyre/.test(node.name))return;
  node.geometry=node.geometry.clone();const positions=node.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i);const mount=oldMounts[2*Number(point.x>0)+Number(point.z>0)];
   point.z+=Math.sign(mount.center.z)*.058-mount.center.z;positions.setXYZ(i,point.x,point.y,point.z);
  }
 });
 const mounts=wheelMounts(source),root=new THREE.Group();installHardware(root,{upgrades:{}},true,{kit});fitAssemblyMounts(root,source);
 for(const shaft of root.children.filter(node=>node.name==='Asse rettificato')){
  const pair=mounts.slice(shaft.position.x>0?2:0,shaft.position.x>0?4:2),box=new THREE.Box3().setFromObject(shaft),length=box.max.z-box.min.z;
  assert.ok(Math.abs(length-(.116+Math.min(...pair.map(m=>m.width))*.5))<1e-7);
  assert.ok(length<.149,'shaft must fit the narrower professional body');
  assert.equal(shaft.scale.x,shaft.scale.z,'round shaft radius stays uniform');
 }
 dispose(root);source.traverse(node=>{if(node.isMesh&&/^GT_tyre/.test(node.name))node.geometry.dispose();});
});

test('precision wheel pivots are unique, roll consistently at30/60/120Hz and leave the fitted calipers fixed',()=>{
 const turns=[];
 for(const hz of [30,60,120]){
  const root=new THREE.Group(),wheels=kit.clone('PART_wheels_7');root.add(wheels,kit.clone('MECH_brake_30'));
  const mounts=wheelMounts(fleet[0]);for(const hub of wheels.children){const mount=mounts[2*Number(hub.position.x>0)+Number(hub.position.z>0)];hub.position.copy(mount.center);hub.scale.setScalar(mount.radius/.033);}
  fitBrakeMounts(root,fleet[0]);const motion=installCarMotion(root,fleet[0]);
  assert.equal(installCarMotion(root,fleet[0]),motion);assert.equal(motion.wheels.length,4);
  const count=()=>{let n=0;wheels.traverse(node=>{if(motion.wheels.some(w=>w.rotor===node))n++;});return n;};assert.equal(count(),4);
  const centres=motion.wheels.map(({rotor})=>rotor.getWorldPosition(new THREE.Vector3()));
  root.updateMatrixWorld(true);const fixed=new THREE.Box3().setFromObject(pad(root));
  const car={distance:0,speed:.6,throttle:1,state:'slotted'};updateCarMotion(root,car,0);
  for(let i=1;i<=hz;i++){car.distance=.6*i/hz;updateCarMotion(root,car,1/hz);}
  turns.push(motion.angle);
  motion.wheels.forEach(({rotor,sign},i)=>{assert.ok(rotor.getWorldPosition(new THREE.Vector3()).distanceTo(centres[i])<1e-10);assert.ok(Math.abs(rotor.rotation.z-motion.angle*sign)<1e-10);});
  const after=new THREE.Box3().setFromObject(pad(root));assert.ok(after.min.distanceTo(fixed.min)<1e-10&&after.max.distanceTo(fixed.max)<1e-10);
  const paused=motion.angle;updateCarMotion(root,car,0);assert.equal(motion.angle,paused);dispose(root);
 }
 assert.ok(Math.max(...turns)-Math.min(...turns)<1e-10);
});

test('archived40 U-shaped calipers clear immutable49 stock and ten precision wheels at several rolling angles',()=>{
 const source=legacyFleet[0],mounts=wheelMounts(source);
 for(let version=0;version<=10;version++)for(const level of [0,30]){
  const root=new THREE.Group(),brake=kit.clone('MECH_brake_'+level);let wheels;
  if(version){
   wheels=kit.clone('PART_wheels_'+version);
   for(const hub of wheels.children){const mount=mounts[2*Number(hub.position.x>0)+Number(hub.position.z>0)];hub.position.copy(mount.center);hub.scale.setScalar(mount.radius/.033);}
  }else{
   wheels=new THREE.Group();source.traverse(node=>{if(node.isMesh&&/^GT_(tyre|alloy|wheel_spoke)/.test(node.name)){const mesh=node.clone();mesh.geometry=node.geometry.clone().applyMatrix4(node.matrixWorld);mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.setScalar(1);mesh.userData.ownGeometry=true;mesh.userData.originalPositions=mesh.geometry.attributes.position.array.slice();wheels.add(mesh);}});
  }
  root.add(wheels,brake);twoSided(wheels);fitBrakeMounts(root,source);
  const motion=version?installCarMotion(root,source):null,car={distance:0,speed:1,throttle:1,state:'slotted'};
  if(motion)updateCarMotion(root,car,0);
  for(const angle of [0,Math.PI/6,Math.PI/3,Math.PI/2]){
   if(motion){car.distance=angle*motion.radius;updateCarMotion(root,car,1/60);}
   else for(const mesh of wheels.children){
    const positions=mesh.geometry.attributes.position,original=mesh.userData.originalPositions;
    for(let i=0;i<positions.count;i++){
     const x=original[i*3],y=original[i*3+1],z=original[i*3+2],mount=mounts[2*Number(x>0)+Number(z>0)],dx=x-mount.center.x,dy=y-mount.center.y;
     positions.setXYZ(i,mount.center.x+dx*Math.cos(angle)-dy*Math.sin(angle),mount.center.y+dx*Math.sin(angle)+dy*Math.cos(angle),z);
    }
    mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();
   }
   assert.equal(crossingEdges(brake,wheels),0,`wheel ${version}, brake ${level}, angle ${angle}`);
  }
  dispose(root);
 }
});
