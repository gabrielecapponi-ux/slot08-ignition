import * as THREE from 'three';
import { smokeOpacity, smokePixels } from './smoke-profile.js';

export function waterUnderTyres(track,car){
  if(!track?.length)return false;
  for(const zone of track.conditions??[]){
    if((zone.type!=='water'&&zone.type!=='damp')||(zone.lane!==car.lane&&zone.lane!==car.change?.to))continue;
    const distance=((car.distance-zone.start)%track.length+track.length)%track.length;
    if(distance<=zone.length)return true;
  }
  return false;
}

/** Two bounded draw calls. All attributes and shader variants exist before
 * shader preparation: the first slide/contact only changes pooled data. */
export class SkidEffects {
  constructor(scene) {
    this.matrix = new THREE.Object3D(); this.cursor = 0; this.puffCursor = 0; this.clock = 0;
    this.turn = new THREE.Quaternion(); this.axis = new THREE.Vector3(0, 0, 1); this.tint = new THREE.Color();
    this.last = new Map(); this.marks = Array.from({ length: 320 }, () => ({ life: 0 }));
    this.puffs = Array.from({ length: 128 }, () => ({ life: 0 }));
    const rubber = new THREE.MeshBasicMaterial({ color: '#202427', transparent: true, opacity: .42, depthWrite: false });
    // Feather the tread deposit itself, not a second decal/blur pass. Adjacent
    // .09 m marks already overlap at the .055 m spacing: soft ends blend them.
    rubber.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec2 vTyreUv;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTyreUv = uv;');
      shader.fragmentShader = 'varying vec2 vTyreUv;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 tyreEdge = min(vTyreUv, vec2(1.0) - vTyreUv);
        diffuseColor.a *= smoothstep(0.0, 0.18, tyreEdge.x) * smoothstep(0.0, 0.30, tyreEdge.y);`);
    };
    rubber.customProgramCacheKey = () => 'slot08-soft-rubber-v39';
    this.ink = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .014), rubber, this.marks.length);
    this.smokeTexture = new THREE.DataTexture(smokePixels(), 128, 128);
    this.smokeTexture.generateMipmaps = true; this.smokeTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.smokeTexture.magFilter = THREE.LinearFilter; this.smokeTexture.needsUpdate = true;
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.opacity = new THREE.InstancedBufferAttribute(new Float32Array(this.puffs.length), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('puffOpacity', this.opacity);
    const material = new THREE.MeshBasicMaterial({ color: '#ffffff', map: this.smokeTexture,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float puffOpacity;\nvarying float vPuffOpacity;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPuffOpacity = puffOpacity;');
      shader.fragmentShader = 'varying float vPuffOpacity;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vPuffOpacity;');
    };
    material.customProgramCacheKey = () => 'slot08-soft-smoke-v39';
    this.smoke = new THREE.InstancedMesh(geometry, material, this.puffs.length);
    for (let i = 0; i < this.puffs.length; i++) this.smoke.setColorAt(i, this.tint.set('#ffffff'));
    this.smoke.instanceColor.setUsage(THREE.DynamicDrawUsage);
    for (const mesh of [this.ink, this.smoke]) {
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
    }
    this.reset();
  }
  reset() {
    this.last.clear(); this.clock = 0; this.cursor = 0; this.puffCursor = 0;
    this.marks.forEach(p => p.life = 0); this.puffs.forEach(p => p.life = 0); this.opacity.array.fill(0);
    this.matrix.scale.setScalar(0); this.matrix.updateMatrix();
    for (const [mesh, pool] of [[this.ink, this.marks], [this.smoke, this.puffs]]) {
      pool.forEach((_, i) => mesh.setMatrixAt(i, this.matrix.matrix)); mesh.instanceMatrix.needsUpdate = true;
    }
    this.opacity.needsUpdate = true;
  }
  puff(x, y, z, vx, vz, strength, spray = false, dust = false) {
    const serial = this.puffCursor++, i = serial % this.puffs.length, p = this.puffs[i];
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vz = vz;
    p.duration = spray ? .43 : dust ? .76 : 1.18;
    p.life = p.duration; p.size = spray ? .027 : dust ? .046 : .035 + .015 * strength;
    p.growth = spray ? .09 : dust ? .14 : .12;
    p.lift = spray ? .045 : dust ? .075 : .12;
    p.density = spray ? .26 : dust ? .27 : .44 + strength * .28;
    p.rotation = serial * 2.399963; p.spin = (serial % 2 ? 1 : -1) * (.13 + serial % 3 * .04);
    this.smoke.setColorAt(i, this.tint.set(dust ? '#c4bbab' : spray ? '#dce4e8' : '#d7dce0'));
    this.smoke.instanceColor.needsUpdate = true;
  }
  update(cars, dt, camera, wet = false, reducedMotion = false, track = null) {
    if (reducedMotion) {
      this.smoke.visible = false;
      if (!this.motionReduced) {
        for (const p of this.puffs) p.life = 0;
        this.opacity.array.fill(0); this.opacity.needsUpdate = true;
      }
      this.motionReduced = true; return;
    }
    this.motionReduced = false; this.smoke.visible = true;
    if (dt <= 0) return;
    this.clock += dt;
    for (const car of cars) {
      let old = this.last.get(car.id);
      if (!old) { old = { x: Infinity, z: Infinity, emitted: -Infinity, crash: null, contacts: 0 }; this.last.set(car.id, old); }
      if (car.crash) {
        const c = car.crash, contacts = c.contacts || 0;
        if (old.crash !== c) { old.crash = c; old.contacts = 0; }
        // Dust only at a physical surface contact, never an explosion in midair.
        if (contacts > old.contacts) {
          for (let i = 0; i < 5; i++) {
            const a = c.angle + i * 2.399963;
            this.puff(c.x, c.z + .015, c.y, Math.cos(a) * .16, Math.sin(a) * .16, .6, false, true);
          }
        }
        old.contacts = contacts; old.x = Infinity; continue;
      }
      old.crash = null; old.contacts = 0;
      const p = car.pose, spray = (wet || waterUnderTyres(track,car)) && !p?.tunnel && car.speed > 1.15;
      if (!p || car.state !== 'slotted' || (!spray && car.skid < .10) || car.speed < .3) { old.x = Infinity; continue; }
      const angle = p.angle + (car.driftAngle || 0), tx = Math.cos(angle), ty = Math.sin(angle);
      const x = p.x + .105 * (p.tx - tx), z = p.y + .105 * (p.ty - ty);
      if (Math.hypot(x - old.x, z - old.z) < (spray ? .13 : .055)) continue;
      old.x = x; old.z = z;
      for (let side = -1; side <= 1; side += 2) {
        const wx = x - tx * .10 - ty * side * .058, wz = z - ty * .10 + tx * side * .058;
        const height = p.z + .079 - side * .058 * Math.sin(p.bank || 0);
        if (!spray) {
          const mark = this.marks[this.cursor++ % this.marks.length];
          mark.x = wx; mark.y = height; mark.z = wz; mark.angle = angle; mark.life = 12;
        }
      }
      if ((spray || car.skid > .16) && this.clock - old.emitted >= (spray ? .055 : .065)) {
        old.emitted = this.clock;
        // Alternating rear tyres preserve the trail with half the transparent overdraw.
        const side = this.puffCursor % 2 ? -1 : 1;
        this.puff(x - tx * .10 - ty * side * .058, p.z + .095 - side * .058 * Math.sin(p.bank || 0), z - ty * .10 + tx * side * .058,
          spray ? -tx * .28 - ty * side * .14 : -tx * .075 - ty * side * .025,
          spray ? -ty * .28 + tx * side * .14 : -ty * .075 + tx * side * .025, car.skid, spray);
      }
    }
    let inkChanged = false, smokeChanged = false;
    for (let i = 0; i < this.marks.length; i++) {
      const p = this.marks[i];
      if (!p.life) continue;
      const priorLife = p.life;
      p.life = Math.max(0, p.life - dt);
      if (priorLife < 12 && p.life >= 1) continue;
      inkChanged = true; this.matrix.position.set(p.x, p.y, p.z);
      this.matrix.rotation.set(-Math.PI / 2, 0, -p.angle); this.matrix.scale.setScalar(Math.min(1, p.life)); this.matrix.updateMatrix(); this.ink.setMatrixAt(i, this.matrix.matrix);
    }
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      if (!p.life) continue;
      p.life = Math.max(0, p.life - dt); smokeChanged = true;
      const age = p.duration - p.life;
      if (p.life) { p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.lift * dt; }
      this.opacity.array[i] = p.density * smokeOpacity(age, p.duration);
      this.matrix.position.set(p.x, p.y, p.z);
      if (camera) this.matrix.quaternion.copy(camera.quaternion); else this.matrix.quaternion.identity();
      this.turn.setFromAxisAngle(this.axis, p.rotation + age * p.spin); this.matrix.quaternion.multiply(this.turn);
      const radius = p.life ? p.size + p.growth * age : 0;
      this.matrix.scale.set(radius * 1.12, radius, radius); this.matrix.updateMatrix(); this.smoke.setMatrixAt(i, this.matrix.matrix);
    }
    if (inkChanged) this.ink.instanceMatrix.needsUpdate = true;
    if (smokeChanged) { this.smoke.instanceMatrix.needsUpdate = true; this.opacity.needsUpdate = true; }
  }
  destroy() { this.last.clear(); this.smokeTexture.dispose(); for (const mesh of [this.ink, this.smoke]) { mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); } }
}
