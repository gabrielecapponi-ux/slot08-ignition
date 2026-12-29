import {getNextLaneGate} from '../track/lane-gate.js';
import { surfaceGrip } from '../track/conditions.js';
import { safeSpeed } from '../physics/engine.js';
import { PHYSICS } from '../core/config.js';
import {guideLane63} from '../track/fork63.js';

/** Braking envelope along the actual lane, including a queued crossover. */
export function planSpeed(track, car, pace = .88, response = 0) {
  const cfg = car.setup || PHYSICS;
  const braking = (cfg.engineBrake + cfg.rollingResistance) / cfg.mass;
  let target = cfg.maxSpeed * .995;
  const responseDistance=car.speed*Math.max(0,response);
  const lookahead = Math.max(2, car.speed ** 2 / (2 * braking) + 1 + responseDistance);
  let change = car.change;
  if (!change && car.switchQueued) {
    const next=getNextLaneGate(track,car),gate=next?.gate;
    if (gate) change = { from: car.lane, to: next.to, start: car.distance + next.distance, length: gate.end - gate.start };
  }
  for (let ahead = 0; ahead <= lookahead; ahead += .10) {
    const p = track.pose(car.distance + ahead, change?car.lane:guideLane63(track,car,car.distance+ahead,car.lane), change);
    const limit = safeSpeed(p.curvature, car.maxGrip * surfaceGrip(track,car.distance+ahead,change?null:car.lane,cfg) * (1 - cfg.powerGripLoss * .55),p.bank||0) * pace;
    const elevationGain=p.z-(car.pose?.z??p.z);
    const approachLimit=limit**2+2*(braking*Math.max(0,ahead-responseDistance)*.91+PHYSICS.gravity*elevationGain);
    target=Math.min(target,Math.sqrt(Math.max(limit**2*.70,approachLimit)));
  }
  return target;
}
