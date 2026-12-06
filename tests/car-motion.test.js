import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE = await import('three');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { Scene3D } = await import('../src/render/scene3d.js');
const { AssetKit, parseCompressedKit } = await import('../src/render/asset-kit.js');
const { installCarMotion, updateCarMotion } = await import('../src/render/wheel-motion.js');

test('all nine stock chassis roll on measured tyres and illuminate only their rear lenses when lifting', async () => {
  const loader = new GLTFLoader();
  for (let chassis = 0; chassis < 9; chassis++) {
    const bytes = await readFile(new URL('../assets/fleet-'+chassis+'.glb',import.meta.url));
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    const source = gltf.scene.getObjectByName('CAR_GT');
    source.removeFromParent();
    const sourceMaterials=new Map();source.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))sourceMaterials.set(o.material,{emissive:o.material.emissive?.getHex(),intensity:o.material.emissiveIntensity});});
    const root = Scene3D.prototype.batch(source);
    const motion = installCarMotion(root,source);
    const wheel = root.children.find(n => n.userData.carSurface === 'wheel');
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    wheel.material.onBeforeCompile(shader);
    const axes = shader.uniforms.slotAxles.value;
    assert.ok(axes.x < -.07 && axes.z > .07 && axes.y > .02 && axes.w > .02);
    assert.ok(motion.radius > .02 && motion.radius < .045);
    const car = {distance: 0, pose: {metric: 1.05}, speed: 2, throttle: 1, state:'slotted'};
    updateCarMotion(root,car,.05);
    car.distance = motion.radius*Math.PI/2/1.05;
    car.throttle = 0;
    updateCarMotion(root,car,.05);
    assert.ok(Math.abs(motion.turn.value.y+1)<1e-6 && Math.abs(motion.turn.value.x)<1e-6);
    assert.ok(motion.brake.emissiveIntensity>2);
    assert.ok(motion.brake.emissive.r+motion.brake.emissive.g+motion.brake.emissive.b>0,'brake emissive intensity has an actual luminous color');
    for(const[material,before]of sourceMaterials){assert.equal(material.emissive?.getHex(),before.emissive);assert.equal(material.emissiveIntensity,before.intensity,'shared template material stays unchanged');assert.notEqual(motion.brake,material);}
    for(const mesh of root.children.filter(n=>n.userData.carSurface==='stop')){mesh.geometry.computeBoundingBox();assert.ok(mesh.geometry.boundingBox.getCenter(new THREE.Vector3()).x<0,'only actual rear lenses enter the stop-light batch');}
    assert.ok(root.children.some(n=>n.userData.carSurface==='headlight' && n.material.emissiveIntensity>1));
  }
});

test('ten wheel kits spin around all four local hubs while the four brake calipers remain on the chassis', async () => {
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const kit = new AssetKit();
  kit.ingest(await parseCompressedKit(await readFile(new URL('../assets/parts.glb.gz',import.meta.url))));
  for (let version=1;version<=10;version++) {
    const root=new THREE.Group(), set=kit.clone('PART_wheels_'+version);
    root.add(set);
    const motion=installCarMotion(root,null);
    assert.equal(motion.wheels.length,4);
    const car = {distance:0,speed:1,throttle:1,state:'slotted'};
    updateCarMotion(root,car,.04);
    car.distance=motion.radius*Math.PI/2;
    updateCarMotion(root,car,.04);
    assert.equal(motion.wheels.filter(w=>w.sign===1).length,2);
    for (const {rotor,sign} of motion.wheels) {
      assert.ok(Math.abs(rotor.rotation.z+sign*Math.PI/2)<1e-6);
      assert.ok(rotor.parent.children.some(n=>n.isMesh&&/caliper/i.test(n.material.name)));
      assert.ok(rotor.children.some(n=>/rotor/i.test(n.material.name)));
    }
  }
});

test('mobile distance models keep all nine body shapes, fittings and wheel pivots within the race triangle budget',async()=>{
 for(let chassis=0;chassis<9;chassis++){
  const path='../assets/fleet-'+chassis+'.glb';
  const compactPath='../assets/mobile-fleet/fleet-'+chassis+'.glb.gz';
  const bytes=await readFile(new URL(path,import.meta.url));
  const full=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');
  const compact=(await parseCompressedKit(await readFile(new URL(compactPath,import.meta.url)))).scene.getObjectByName('CAR_GT');
  // GLTFLoader splits a multi-material node into numbered children. Their
  // numbers change when a tiny cockpit primitive disappears at the mobile LOD,
  // so compare the authored parent role plus material instead of those suffixes.
  const parts=root=>{const result=new Map();root.traverse(o=>{
   if(!o.isMesh)return;
   const role=o.parent?.name?.startsWith('GT_')?o.parent.name:o.name;
   const material=o.material.name;
   const key=role+'|'+material,record=result.get(key)??{role,material,triangles:0};
   record.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
   result.set(key,record);
  });return result;};
  const triangles=root=>{let total=0;root.traverse(o=>{if(o.isMesh)total+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return total;};
  const complete=parts(full),distance=parts(compact);
  for(const key of distance.keys())assert.ok(complete.has(key),'LOD does not invent a material/part role: '+key);
  for(const[key,part]of complete){
   if(distance.has(key))continue;
   const hiddenDetail=/engine|dashboard|cockpit_floor|wiper/i.test(part.role);
   assert.ok(hiddenDetail,'visible material/part role retained: '+key);
  }
  for(const[key,part]of complete){
   if(/^GT_(body|roof|glazing|tyre|wheel_spoke|brake_caliper|seat)/.test(part.role)||part.material==='MAT_seat'){
    assert.ok(distance.has(key)&&distance.get(key).triangles>0,'visible shell, cockpit and rolling hardware retained '+key);
   }
  }
  //50 preserves professional shells and real open cockpits; their budgets were
  //measured in the phone render, rather than inheriting the simpler49 triangle cap.
  assert.ok(triangles(compact)<=([4,6].includes(chassis)?30000:25000));
  assert.ok(triangles(compact)<triangles(full)*.60);
  const a=new THREE.Box3().setFromObject(full),b=new THREE.Box3().setFromObject(compact);
  assert.ok(a.min.distanceTo(b.min)<.0006&&a.max.distanceTo(b.max)<.0006,'mobile bounds contain no decimator spikes outside the complete car');
  const assembled=Scene3D.prototype.batch(compact);
  const motion=installCarMotion(assembled,compact);
  assert.ok(motion.radius>.02&&motion.radius<.045&&motion.brake);
 }
});
