import { safeSpeed } from '../physics/engine.js';
import { PHYSICS } from '../core/config.js';

/** Braking envelope along the actual lane, including a queued crossover. */
export function planSpeed(track, car, pace = .88) {
  const cfg = car.setup || PHYSICS;
  const braking = (cfg.engineBrake + cfg.rollingResistance) / cfg.mass;
  let target = cfg.maxSpeed * .95;
  const lookahead = Math.max(2, car.speed ** 2 / (2 * braking) + 1);
  let change = car.change;
  if (!change && car.switchQueued) {
    const ahead = track.nextSwitchDistance(car.distance);
    const gate = track.switches.find(g => Math.abs(((g.start - track.sample(car.distance).s + track.length) % track.length) - ahead) < .001);
    if (gate) change = { from: car.lane, to: 1 - car.lane, start: car.distance + ahead, length: gate.end - gate.start };
  }
  for (let ahead = 0; ahead <= lookahead; ahead += .10) {
    const p = track.pose(car.distance + ahead, car.lane, change);
    const limit = safeSpeed(p.curvature, car.maxGrip * (1 - cfg.powerGripLoss * .55),p.bank||0) * pace;
    target = Math.min(target, Math.sqrt(limit ** 2 + 2 * braking * ahead * .78));
  }
  const hazard = car.hazardAhead;
  if (hazard) {
    const hazardPose = track.pose(car.distance + hazard.distanceAhead + hazard.length * .5, car.lane, change);
    const grip = car.maxGrip * Math.max(.35, 1 - (1 - hazard.grip) * hazard.severity);
    const cornerLimit = safeSpeed(hazardPose.curvature, grip * .85, hazardPose.bank || 0) * Math.min(pace, .9);
    const surfaceLimit = hazard.type === 'debris' ? 1.8 : hazard.type === 'gust' ? 2.0 : 2.5;
    const limit = Math.min(cornerLimit, surfaceLimit);
    target = Math.min(target, Math.sqrt(limit ** 2 + 2 * braking * Math.max(0, hazard.distanceAhead - .5) * .7));
  }
  return target;
}
