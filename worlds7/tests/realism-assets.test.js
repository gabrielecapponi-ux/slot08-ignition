import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register('../scripts/three-test-loader.mjs', import.meta.url);
const THREE = await import('three');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { Scene3D } = await import('../src/render/scene3d.js');
const { AssetKit, parseCompressedKit } = await import('../src/render/asset-kit.js');
const { PARTS, PAINTS } = await import('../src/game/workshop.js');

function bytes(path) {
 const b = readFileSync(new URL(path, import.meta.url));
 return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
async function fixture() {
 const [gltf, originalKit] = await Promise.all([
  new GLTFLoader().parseAsync(bytes('../assets/realism.glb'), ''),
  parseCompressedKit(bytes('../assets/worldkit.glb.gz')),
 ]);
 const view = Object.create(Scene3D.prototype);
 view.scene = new THREE.Scene(); view.cars = new Map();
 view.sourceCar = gltf.scene.getObjectByName('CAR_GT'); view.sourceCar.removeFromParent();
 view.sourceCar.position.set(0, 0, 0); view.sourceCar.rotation.set(0, 0, 0);
 view.kit = new AssetKit().ingest(originalKit); view.kit.override(gltf.scene);
 return view;
}
function car(id = 'test', appearance = {}, color = '#ff854e') {
 return { id, ai: true, color, appearance, upgrades: {} };
}
function finiteModel(root) {
 root.updateMatrixWorld(true);
 root.traverse(o => {
  assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name + ' matrix');
  if (o.isMesh) {
   assert.ok(o.geometry.attributes.position.count > 0);
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name + ' vertices');
  }
 });
 const size = new THREE.Box3().setFromObject(root, true).getSize(new THREE.Vector3());
 assert.ok(size.length() > .25 && size.length() < .7, 'car-scale bounds: ' + size.toArray());
}
function resources(roots) {
 const set = new Set();
 for (const root of roots) root.traverse(o => {
  if (o.geometry) set.add(o.geometry);
  for (const material of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) set.add(material);
 });
 return set;
}
function watchDisposal(set) {
 const calls = new Map();
 for (const value of set) { calls.set(value, 0); value.addEventListener('dispose', () => calls.set(value, calls.get(value) + 1)); }
 return calls;
}
function assertDisposals(counts, expected, description) {
 for (const [resource, count] of counts) assert.equal(count, expected, `${description}: ${resource.type ?? resource.name ?? resource.uuid}`);
}

test('runtime batching preserves each axle, original wheel placement and rolling radius', async () => {
 const view = await fixture(), model = view.modelFor(car());
 const sourceWheels = [];
 view.sourceCar.traverse(o => { if (/^GT_wheel_(front|rear)_(left|right)$/.test(o.name)) sourceWheels.push(o); });
 assert.equal(model.userData.wheels.length, 4);
 for (let i = 0; i < sourceWheels.length; i++) {
  const source = sourceWheels[i], wheel = model.userData.wheels[i];
  const pivot = source.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(Math.abs(pivot.x) - .09) < 1e-6);
  assert.ok(Math.abs(pivot.y - .033) < 1e-6);
  assert.ok(Math.abs(Math.abs(pivot.z) - .076) < 1e-6);
  assert.ok(wheel.position.distanceTo(pivot) < 1e-8);
  const sourceBounds = new THREE.Box3().setFromObject(source, true), batchBounds = new THREE.Box3().setFromObject(wheel, true);
  assert.ok(sourceBounds.min.distanceTo(batchBounds.min) < 2e-7);
  assert.ok(sourceBounds.max.distanceTo(batchBounds.max) < 2e-7);
  for (const angle of [0, .3, Math.PI / 2, 3, Math.PI * 2]) {
   wheel.rotation.z = angle;
   wheel.updateMatrixWorld(true);
   const box = new THREE.Box3().setFromObject(wheel, true), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
   assert.ok(Math.hypot(center.x - pivot.x, center.y - pivot.y) < .001, 'wheel must not orbit its axle');
   assert.ok(size.x > .065 && size.x < .069 && size.y > .065 && size.y < .069, 'rolling radius remains tyre-sized');
   assert.ok(size.z > .028 && size.z < .042, 'axial width remains stable');
  }
 }
 finiteModel(model);
 view.clearCars(); view.kit.destroy(); view.disposeRoot(view.sourceCar);
});

test('each of 60 upgrades builds on the actual new GT with finite, metre-scale geometry', async () => {
 const view = await fixture(); let combinations = 0;
 for (const [category, part] of Object.entries(PARTS)) for (let value = 1; value < part.names.length; value++) {
  const model = view.modelFor(car('upgrades', { [category]: value }));
  finiteModel(model);
  assert.ok(model.getObjectByName(`PART_${category}_${value}`), `${category} ${value} is attached to the car`);
  assert.equal(model.userData.wheels.length, category === 'wheels' ? 0 : 4);
  combinations++;
 }
 assert.equal(combinations, 60);
 view.clearCars(); view.kit.destroy(); view.disposeRoot(view.sourceCar);
});

test('all paint choices recolour only owned physical paint materials, preserving the Blender source', async () => {
 const view = await fixture(), sourcePaints = new Map();
 view.sourceCar.traverse(o => { if (o.isMesh && o.material.name.startsWith('MAT_lime_enamel')) sourcePaints.set(o.material, o.material.color.getHex()); });
 assert.ok(sourcePaints.size > 0);
 for (const color of PAINTS) {
  const model = view.modelFor(car('paint', {}, color)); let painted = 0;
  model.traverse(o => {
   if (!o.isMesh || !o.material.name.startsWith('MAT_lime_enamel')) return;
   assert.ok(o.material.isMeshPhysicalMaterial && o.userData.ownMaterial);
   assert.ok([...sourcePaints.keys()].some(material=>material.side===o.material.side), 'paint retains source face visibility');
   assert.equal(o.material.color.getHex(), new THREE.Color(color).getHex());
   assert.ok(o.material.clearcoat > .8 && o.material.roughness < .3);
   assert.ok(!sourcePaints.has(o.material)); painted++;
  });
  assert.ok(painted > 0);
  for (const [material, colorBefore] of sourcePaints) assert.equal(material.color.getHex(), colorBefore);
 }
 view.clearCars(); view.kit.destroy(); view.disposeRoot(view.sourceCar);
});

test('roof decals sit on the actual curved roof rather than extending over empty space', async () => {
 const view = await fixture(), roof = view.sourceCar.getObjectByName('GT_painted_roof');
 view.sourceCar.updateMatrixWorld(true);
 const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
 let tested = 0;
 for (const decal of [1, 2, 3, 5, 7]) {
  const model = view.modelFor(car('decal', { decal })); model.updateMatrixWorld(true);
  // Decal meshes are the owned, unbatched top-level pieces added by addCarStyle.
  for (const mesh of model.children.filter(o => o.isMesh && o.userData.ownGeometry && o.userData.ownMaterial && o.position.x < .02 && o.position.y > .09)) {
   const attr = mesh.geometry.attributes.position;
   for (let i = 0; i < attr.count; i++) {
    const point = new THREE.Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
    ray.set(new THREE.Vector3(point.x, 1, point.z), down);
    const hit = ray.intersectObject(roof)[0];
    assert.ok(hit, `decal ${decal} corner x=${point.x}, z=${point.z} stays on painted roof`);
    const gap = point.y - hit.point.y;
    assert.ok(gap >= -.001 && gap <= .0035, `decal ${decal} roof gap ${gap.toFixed(5)} m`);
    tested++;
   }
  }
 }
 assert.ok(tested > 0, 'roof decal geometry was tested');
 view.clearCars(); view.kit.destroy(); view.disposeRoot(view.sourceCar);
});

test('replacing a car disposes owned buffers once and leaves shared source and kit clones usable', async () => {
 const view = await fixture();
 const shared = resources([view.sourceCar, ...view.kit.items.values(), ...(view.kit.retired ?? [])]);
 const sharedCalls = watchDisposal(shared);
 const first = view.modelFor(car('ownership', { wing: 3, wheels: 4, lights: 4, decal: 1 }));
 const owned = new Set();
 first.traverse(o => { if (o.userData.ownGeometry) owned.add(o.geometry); if (o.userData.ownMaterial) owned.add(o.material); });
 assert.ok(owned.size > 5);
 const ownedCalls = watchDisposal(owned);
 const second = view.modelFor(car('ownership', { wing: 6, wheels: 8, decal: 3 }, '#8bbcff'));
 assertDisposals(ownedCalls, 1, 'replaced owned resource');
 assertDisposals(sharedCalls, 0, 'shared resource remains live');
 finiteModel(second);
 const prop = view.kit.clone('PROP_oak'), part = view.kit.clone('PART_wheels_4');
 view.disposeRoot(prop); view.disposeRoot(part);
 assertDisposals(sharedCalls, 0, 'disposing shared scene clones');
 view.clearCars();
 assertDisposals(sharedCalls, 0, 'clearing car instances');
 view.kit.destroy(); view.disposeRoot(view.sourceCar);
 // Car and environment from one GLB can share a material. Their final owner
 // teardown may both dispose it (idempotent); neither may do so while in use.
 for (const count of sharedCalls.values()) assert.ok(count >= 1, 'all original resources are eventually released');
});


test('roof LED upgrades fit the lower GT without moving underglow or editing shared kit vertices', async () => {
 const view=await fixture();
 for(const value of [2,3,4,5]){
  const template=view.kit.items.get('PART_lights_'+value),original=[];
  template.traverse(o=>{if(o.isMesh)original.push([o.geometry,Array.from(o.geometry.attributes.position.array)]);});
  const model=view.modelFor(car('leds',{lights:value})),part=model.getObjectByName('PART_lights_'+value);
  model.updateMatrixWorld(true);
  let low=Infinity,high=-Infinity,owned=0;
  part.traverse(o=>{if(!o.isMesh)return;assert.ok(o.userData.ownGeometry);owned++;
   assert.ok(!original.some(([geometry])=>geometry===o.geometry));
   const positions=o.geometry.attributes.position;
   for(let i=0;i<positions.count;i++){
    const point=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
    low=Math.min(low,point.y);high=Math.max(high,point.y);
   }
  });
  assert.ok(owned>0);assert.ok(Math.abs(low-.014)<1e-6,'underglow stays in its original position');
  assert.ok(high>.108&&high<.116,'LEDs sit just above the new roof, not at the old .138 m');
  for(const [geometry,before] of original)assert.deepEqual(Array.from(geometry.attributes.position.array),before);
 }
 view.clearCars();view.kit.destroy();view.disposeRoot(view.sourceCar);
});
