import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('../scripts/three-test-loader.mjs', import.meta.url);
const THREE = await import('three');
const { CameraRig } = await import('../src/camera/rig.js');
const { createTrack } = await import('../src/track/catalog.js');
const { createCar } = await import('../src/physics/car.js');
const { bodyPose } = await import('../src/physics/grip.js');
globalThis.window = { matchMedia: () => ({ matches: false }) };

function projected(camera, point) {
  camera.updateMatrixWorld(true);
  return point.clone().project(camera);
}
// Independent scene-object check: reproduce the renderer transform, then
// project its local body centre, never the rig's own returned focus point.
function renderCentre(car, alpha) {
  const model = new THREE.Object3D(); model.rotation.order = 'YZX';
  if (car.crash) {
    const c = car.crash; model.position.set(c.x, c.z, c.y);
    model.rotation.set(c.roll ?? Math.min(.7, Math.abs(c.spin ?? 0) * .07), -c.angle, c.pitch ?? 0);
  } else {
    const p = car.pose, prev = car.previousPose ?? p, blend = (a,b) => a + (b-a) * alpha;
    const body = bodyPose({...p,x:blend(prev.x,p.x),y:blend(prev.y,p.y),z:blend(prev.z,p.z)},blend(car.previousDrift ?? car.driftAngle,car.driftAngle));
    model.position.set(body.x,.077+body.z,body.y);model.rotation.set(p.bank||0,-body.angle,p.pitch||0);
  }
  return model.localToWorld(new THREE.Vector3(0,.07,0));
}
function assertFramed(camera, car, alpha = 1, centred = true) {
  const target = renderCentre(car, alpha), p = projected(camera, target);
  assert.ok(p.toArray().every(Number.isFinite));
  if (centred) assert.ok(Math.abs(p.x) < 1e-9 && Math.abs(p.y) < 1e-9, `subject drifted: ${p.toArray()}`);
  // A sphere bigger than the GT bounds must remain in the image, even on a
  // phone or during a roll. Sample all directions, not just the guide pin.
  for (const dx of [-.22, 0, .22]) for (const dy of [-.12, 0, .12]) for (const dz of [-.12, 0, .12]) {
    const corner = projected(camera, target.clone().add(new THREE.Vector3(dx, dy, dz)));
    assert.ok(Math.abs(corner.x) < .96 && Math.abs(corner.y) < .96 && corner.z > -1 && corner.z < 1,
      `body cropped: ${corner.toArray()}`);
  }
}

test('the player stays centred through every circuit, camera mode and render interpolation', () => {
  for (const aspect of [390 / 844, 844 / 390, 16 / 9]) for (let level = 0; level < 15; level++) {
    const track = createTrack(level), car = createCar();
    car.speed = 5; car.driftAngle = .5; car.previousDrift = .1;
    const session = { player: car, players: [car], status: 'running', isLocal: false };
    const camera = new THREE.PerspectiveCamera(48, aspect, .02, 500), rig = new CameraRig(camera, track);
    for (const mode of ['drone', 'rail', 'top', 'iso']) {
      rig.setMode(mode);
      for (let i = 0; i < 80; i++) {
        car.distance = i / 80 * track.length;
        car.pose = track.pose(car.distance, i % 2);
        car.previousPose = track.pose(car.distance - .05, i % 2);
        const alpha = (i % 3) / 2;
        rig.update(session, 1 / 60, alpha);
        assertFramed(camera, car, alpha);
      }
    }
  }
});

test('crash flight, spinning, recovery, finish and a portrait resize never lose P1', () => {
  const track = createTrack(14), car = createCar(); car.distance = 15; car.pose = track.pose(15, 0);
  const camera = new THREE.PerspectiveCamera(48, 16 / 9, .02, 500), rig = new CameraRig(camera, track);
  const session = { player: car, players: [car], status: 'running', isLocal: false };
  rig.update(session, 1 / 60);
  for (let i = 0; i < 180; i++) {
    car.crash = { x: car.pose.x + i * .025, y: car.pose.y - i * .03, z: car.pose.z + .3 + Math.abs(Math.sin(i / 20)), angle: i * .6, roll: i * .13, pitch: Math.sin(i * .05) };
    if (i === 70) camera.aspect = 390 / 844;
    rig.update(session, 1 / 60); assertFramed(camera, car);
  }
  car.crash = null; rig.update(session, 1 / 60); assertFramed(camera, car);
  session.status = 'finished'; rig.update(session, 1 / 60); assertFramed(camera, car);
  rig.motion.matches = true; rig.update(session, 1 / 60); assertFramed(camera, car);
});

test('shared overview retains every driver while the primary driver remains centred', () => {
  const track = createTrack(14), players = [0, .3, .7].map(fraction => {
    const car = createCar(); car.distance = fraction * track.length; car.pose = track.pose(car.distance, 0); return car;
  });
  const camera = new THREE.PerspectiveCamera(48, 390 / 844, .02, 500), rig = new CameraRig(camera, track);
  const session = { player: players[0], players, status: 'running', isLocal: true };
  for (const mode of ['top', 'iso']) {
    rig.setMode(mode); rig.update(session, 1 / 60);
    players.forEach((car, i) => assertFramed(camera, car, 1, i === 0));
  }
});
