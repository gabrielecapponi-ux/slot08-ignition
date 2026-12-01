import { HAZARDS } from '../core/config.js';
import { clamp, mod, smootherstep } from '../core/math.js';

export const HAZARD_TYPES = Object.freeze({
  oil: { label: 'OLIO', color: '#34204e', grip: .48, drag: .008, lateral: 0, impact: 0, advice: 'RILASCIA · POCO GRIP' },
  water: { label: 'ACQUA', color: '#32c9fb', grip: .64, drag: .026, lateral: 0, impact: 0, advice: 'RALLENTA · AQUAPLANING' },
  gravel: { label: 'GHIAIA', color: '#e6b76a', grip: .70, drag: .085, lateral: 0, impact: 0, advice: 'RALLENTA · FONDO MOBILE' },
  debris: { label: 'DETRITI', color: '#ff8848', grip: .82, drag: .035, lateral: 0, impact: .24, advice: 'RALLENTA O CAMBIA CORSIA' },
  gust: { label: 'RAFFICA', color: '#c4f5ff', grip: .90, drag: 0, lateral: .13, impact: 0, advice: 'RILASCIA · VENTO LATERALE' },
});
export function randomRaceSeed() {
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
}
function laneOccupancy(car, distance) {
  if (!car.change) return car.lane;
  const change = car.change, t = smootherstep((distance - change.start) / change.length);
  return change.from + (change.to - change.from) * t;
}
const clearSurface = () => ({ grip: 1, drag: 0, lateral: 0, impact: 0, hazard: null });

/** Timed, seeded track conditions. A zone affects every car by the same rules.
 * Spawning picks a random moving car as a spatial anchor, never the leader/player.
 * The warning is visible before contact; the other lane remains usable. */
export class HazardDirector {
  constructor(track, { seed = 808, onEvent = () => {}, enabled = true } = {}) {
    this.track = track; this.random = seededRandom(seed); this.onEvent = onEvent;
    this.enabled = enabled; this.active = []; this.serial = 0; this.elapsed = 0;
    this.nextIn = this.range(...HAZARDS.firstDelay);
  }
  range(min, max) { return min + (max - min) * this.random(); }
  update(dt, cars = []) {
    if (!this.enabled) return;
    this.elapsed += dt;
    for (const hazard of this.active) {
      if (hazard.phase === 'warning') {
        hazard.warning = Math.max(0, hazard.warning - dt);
        if (hazard.warning <= 1e-8) { hazard.phase = 'active'; this.onEvent({ type: 'hazard-active', hazard }); }
      } else hazard.ttl -= dt;
    }
    this.active = this.active.filter(h => h.ttl > 0);
    this.nextIn -= dt;
    if (this.nextIn > 0) return;
    const moving = cars.filter(c => c.state === 'slotted' && c.finishedAt === null && c.speed > .3);
    if (!moving.length) { this.nextIn = .5; return; }
    if (this.active.length < HAZARDS.maxActive) this.spawn(moving);
    this.nextIn = this.random() < HAZARDS.clusterChance
      ? this.range(...HAZARDS.clusterInterval) : this.range(...HAZARDS.interval);
  }
  spawn(cars) {
    const anchor = cars[Math.floor(this.random() * cars.length)];
    const types = Object.keys(HAZARD_TYPES), type = types[Math.floor(this.random() * types.length)];
    const length = this.range(...HAZARDS.length);
    const distance = mod(anchor.distance + this.range(5.5, 11.5), this.track.length);
    // Never stack opposite-lane patches into an unavoidable full-width roadblock.
    if (this.active.some(h => Math.min(mod(h.distance - distance, this.track.length), mod(distance - h.distance, this.track.length)) < h.length + length + 1)) return null;
    const hazard = { id: ++this.serial, type, ...HAZARD_TYPES[type], lane: this.random() < .5 ? 0 : 1,
      distance, length, phase: 'warning', warning: this.range(...HAZARDS.warning),
      ttl: this.range(...HAZARDS.duration), severity: this.range(.85, 1.15), direction: this.random() < .5 ? -1 : 1 };
    hazard.pose = this.track.pose(distance + length * .5, hazard.lane);
    this.active.push(hazard); this.onEvent({ type: 'hazard-warning', hazard });
    return hazard;
  }
  surface(car, distance = car.distance) {
    const result = clearSurface(), lane = laneOccupancy(car, distance);
    for (const h of this.active) {
      if (h.phase !== 'active' || mod(distance - h.distance, this.track.length) > h.length) continue;
      const weight = clamp(1 - Math.abs(lane - h.lane) * 1.6, 0, 1);
      if (!weight) continue;
      const strength = h.severity * weight;
      result.grip = Math.min(result.grip, clamp(1 - (1 - h.grip) * strength, .35, 1));
      result.drag += h.drag * strength;
      result.lateral += h.lateral * strength * h.direction;
      result.impact = Math.max(result.impact, h.impact * strength);
      result.hazard = h;
    }
    return result;
  }
  ahead(car, horizon = 12) {
    const lane = laneOccupancy(car, car.distance);
    let nearest = null;
    for (const h of this.active) {
      if (Math.abs(lane - h.lane) > .65) continue;
      const inside = mod(car.distance - h.distance, this.track.length) <= h.length;
      const distance = inside ? 0 : mod(h.distance - car.distance, this.track.length);
      if (distance > horizon || nearest && distance >= nearest.distanceAhead) continue;
      nearest = { ...h, distanceAhead: distance };
    }
    return nearest;
  }
}
