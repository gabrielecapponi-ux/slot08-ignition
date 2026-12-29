import { surfaceGrip } from '../track/conditions.js';
import { safeSpeed } from '../physics/engine.js';
import { PHYSICS } from '../core/config.js';
import { mod } from '../core/math.js';
import { guideLane63 } from '../track/fork63.js';
import { DETOUR63 } from '../track/detour63.js';

/** Coaching is information only. It never changes throttle or grip. Distances
 * are model metres; the recommended speed uses the HUD's 1:18 equivalent. */
export function brakingAdvice(track, car) {
  const cfg = car.setup || PHYSICS, braking = (cfg.engineBrake + cfg.rollingResistance) / cfg.mass * .78;
  const lookahead = Math.max(12, car.speed * 3, car.speed**2/(2*braking)+car.speed*.65), grip = car.maxGrip * (1 - cfg.powerGripLoss * .55);
  let best = null;
  for (let ahead = 0; ahead <= lookahead; ahead += .15) {
    const p = track.pose(car.distance + ahead, car.change?car.lane:guideLane63(track,car,car.distance+ahead,car.lane), car.change);
    if (Math.abs(p.curvature) < .06) continue;
    const limit = safeSpeed(p.curvature, grip*surfaceGrip(track,car.distance+ahead,car.change?null:car.lane,cfg),p.bank||0) * .82;
    const elevationGain=p.z-(car.pose?.z??p.z);
    const distanceToBrake = ahead - Math.max(0, (car.speed ** 2 - limit ** 2 - 2*PHYSICS.gravity*elevationGain) / (2 * braking)) - car.speed * (car.speed>4.4?.55:.25);
    if (!best || distanceToBrake < best.distanceToBrake) best = { distance: ahead, distanceToBrake, limit, point: car.distance + ahead };
  }
  // Points on a single guide are a braking point like a bend: same words, same colours.
  const d=track.detour63,gate=d?.speed?mod(d.gate-car.distance,track.length):Infinity;
  if(gate<=DETOUR63.warn){
    const limit=d.limit*.97,distanceToBrake=gate-Math.max(0,(car.speed**2-limit**2)/(2*braking))-car.speed*.22;
    // Near the points their number comes first; both ask for the same thumb.
    if(!best||distanceToBrake<best.distanceToBrake+(gate<6?1.2:0)||car.speed<=best.limit+.1)best={distance:gate,distanceToBrake,limit,point:car.distance+gate,points:d.kmh};
  }
  if (!best) return { action: 'go', label: 'ACCELERA · RETTILINEO LIBERO', distance: Infinity, distanceToBrake: Infinity, limit: cfg.maxSpeed, point: null };
  const tooFast = car.speed > best.limit + .1;
  const action = car.instability > .05 || tooFast && best.distanceToBrake <= .3 ? 'brake' : tooFast && best.distanceToBrake < car.speed * 1.25 ? 'prepare' : 'go';
  const speed = Math.round(best.limit * 3.6 * PHYSICS.modelScale);
  if(best.points)return {...best,action,label:action==='brake'?`RILASCIA ORA · SCAMBIO A ${best.points} KM/H`:`SCAMBIO TRA ${best.distance.toFixed(0)} M · SOTTO ${best.points} KM/H`};
  const label = action === 'brake' ? `RILASCIA ORA · CURVA A ${speed} KM/H` : action === 'prepare' ? `FRENA TRA ${Math.max(0,best.distanceToBrake).toFixed(1)} M · ${speed} KM/H` : best.distance < 1 ? 'CURVA · DOSA IL GAS' : `PROSSIMA CURVA · ${best.distance.toFixed(0)} M`;
  return { ...best, action, label };
}
