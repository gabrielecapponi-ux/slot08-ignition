import * as THREE from 'three';
import { clamp, smootherstep } from '../core/math.js';
import { bodyPose } from '../physics/grip.js';

/** Use the same interpolation and guide-pin pivot as the rendered body. */
export function carCameraTarget(car, alpha = 1, target = new THREE.Vector3()) {
  if (car.crash) {
    const c = car.crash, roll = c.roll ?? Math.min(.7, Math.abs(c.spin ?? 0) * .07);
    return target.set(0, .07, 0).applyEuler(new THREE.Euler(roll, -c.angle, c.pitch ?? 0, 'YZX'))
      .add(new THREE.Vector3(c.x, c.z, c.y));
  }
  const p = car.pose, prev = car.previousPose ?? p;
  const blend = (a, b) => a + (b - a) * alpha;
  const body = bodyPose({ ...p, x: blend(prev.x, p.x), y: blend(prev.y, p.y), z: blend(prev.z, p.z) },
    blend(car.previousDrift ?? car.driftAngle ?? 0, car.driftAngle ?? 0));
  return target.set(0, .07, 0).applyEuler(new THREE.Euler(p.bank || 0, -body.angle, p.pitch || 0, 'YZX'))
    .add(new THREE.Vector3(body.x, body.z + .077, body.y));
}

/** The sole owner of camera transforms. Race simulation never reads a camera. */
export class CameraRig {
  constructor(camera, track) {
    this.camera = camera; this.track = track; this.mode = 'drone'; this.age = 0;
    this.focus = new THREE.Vector3(); this.offset = new THREE.Vector3();
    this.initial = true; this.tracking = false;
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  setTrack(track) { this.track = track; this.age = 0; this.initial = true; this.tracking = false; }
  setMode(mode) { this.mode = mode; this.initial = this.motion.matches; }
  update(session, dt, alpha = 1) {
    const c = this.camera;
    if (this.garage) {
      const angle = this.garageAngle ?? .8, small = c.aspect < .9;
      const width = c.aspect * 1000, height = 1000;
      c.setViewOffset(width, height, small ? 0 : -width * .19, small ? height * .30 : 0, width, height);
      const fit = small ? 1.2 / c.aspect : 1;
      c.position.set(Math.cos(angle) * .55 * fit, .35 * fit, Math.sin(angle) * .55 * fit);
      c.lookAt(0, .06, 0); c.fov = 43; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return true;
    }
    c.clearViewOffset();
    if (session.status === 'paused') return false;
    this.age += dt;
    const p = session.player.pose, aspect = Math.max(.2, c.aspect), b = this.track.bounds;
    const width = b.maxX - b.minX, height = b.maxY - b.minY;
    const span = Math.max(width / aspect, height) * 1.45;
    const ready = session.status === 'ready';
    const intro = ready && !this.motion.matches && this.age < 4.4;
    const tracking = !ready;
    let fov = 48;
    const pos = new THREE.Vector3((b.minX + b.maxX) / 2, span * .98, (b.minY + b.maxY) / 2 + span * .72);
    const look = new THREE.Vector3((b.minX + b.maxX) / 2, 0, (b.minY + b.maxY) / 2);
    const heading = p.angle ?? 0, tx = Math.cos(heading), ty = Math.sin(heading), ground = (p.z || 0) + .08;
    if (intro) {
      const u = smootherstep(clamp((this.age - .7) / 3.7, 0, 1));
      const close = new THREE.Vector3(p.x + tx * .5 - ty * .65, ground + .32, p.y + ty * .5 + tx * .65);
      pos.lerpVectors(close, pos, u);
      look.lerpVectors(new THREE.Vector3(p.x, ground + .06, p.y), look, u);
    } else if (tracking) {
      carCameraTarget(session.player, alpha, look);
      const v = Math.max(0, session.player.speed), portrait = aspect < .9;
      const tunnel = !!this.track.tunnelAt?.(session.player.distance, 1.6);
      // Offset smoothing is independent of the focus: even a crash, respawn or
      // a sharp turn cannot leave the subject behind the moving camera.
      const offset = new THREE.Vector3();
      if (this.mode === 'top') {
        offset.set(0, Math.max(4.8, 4.8 / aspect), .001); fov = 50;
      } else if (this.mode === 'iso' || this.motion.matches) {
        const distance = Math.max(4.2, 3.8 / aspect);
        offset.set(-distance * .65, distance, distance * .8); fov = 48;
      } else if (this.mode === 'rail') {
        offset.set(-tx * .65 - ty * 1.5, .65, -ty * .65 + tx * 1.5); fov = 52;
      } else {
        const behind = 1.6 + v * .10;
        offset.set(-tx * behind - ty * .12, (portrait ? 1.2 : .95) + v * .045, -ty * behind + tx * .12);
        fov = clamp(54 + v * 1.1, 54, 65);
      }
      if (tunnel && ['drone', 'rail'].includes(this.mode) && !this.motion.matches) {
        offset.set(-tx * .85, .29, -ty * .85); fov = 66;
      }
      const t = this.initial || !this.tracking || this.motion.matches || tunnel !== this.inTunnel
        ? 1 : 1 - Math.exp(-Math.max(0, dt) * 6);
      this.offset.lerp(offset, t);
      this.inTunnel = tunnel;
      c.fov = this.initial || !this.tracking ? fov : THREE.MathUtils.lerp(c.fov, fov, t);
      // A bounding sphere around P1 must fit horizontally as well as vertically.
      // For shared overview modes it also encloses every other human car, while
      // keeping P1 at the optical centre rather than the midpoint of the field.
      let radius = .31;
      if (session.isLocal && ['top', 'iso'].includes(this.mode)) {
        for (const car of session.players) radius = Math.max(radius, carCameraTarget(car, alpha).distanceTo(look) + .45);
      }
      const halfV = THREE.MathUtils.degToRad(c.fov) / 2;
      const halfH = Math.atan(Math.tan(halfV) * aspect);
      const minimum = radius / Math.sin(Math.min(halfV, halfH)) * 1.18;
      if (this.offset.length() < minimum) this.offset.setLength(minimum);
      c.position.copy(look).add(this.offset);
      this.focus.copy(look); c.lookAt(this.focus); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      this.initial = false; this.tracking = true;
      return true;
    }
    const t = this.initial || this.motion.matches ? 1 : 1 - Math.exp(-dt * 3.8);
    c.position.lerp(pos, t); this.focus.lerp(look, t); c.lookAt(this.focus);
    c.fov = THREE.MathUtils.lerp(c.fov, fov, t); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    this.initial = false; this.tracking = false;
    return intro;
  }
}
