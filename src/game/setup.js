import { PHYSICS } from '../core/config.js';

// Difficulty changes everyone's grip equally; only the opponent's driving differs.
export const DIFFICULTIES = Object.freeze({
  rookie: { label: 'Rookie', grip: 1.20, pace: .89, reaction: .18, errorRate: .14 },
  club: { label: 'Club', grip: 1, pace: .96, reaction: .14, errorRate: .12 },
  hyper: { label: 'Hyper Pro', grip: .92, pace: 1.025, reaction: .064, errorRate: .018 },
  pro: { label: 'Pro', grip: .92, pace: 1.015, reaction: .095, errorRate: .09 },
});
export function carSetup(difficulty = 'club', upgrades = {}) {
  const d = DIFFICULTIES[difficulty] || DIFFICULTIES.club;
  return { ...PHYSICS,
    surfaceSensitivity: difficulty === 'rookie' ? .45 : 1,
    slideRate: difficulty === 'rookie' ? .78 : 1,
    // More motor torque consumes more of the tyre's adhesion under power.
    // Tyre upgrades support it; brakes still work through their real deceleration.
    powerGripLoss: PHYSICS.powerGripLoss + Math.min(.055,Math.max(0,.06*(upgrades.motor||0)+.022*(upgrades.brush||0)-.027*(upgrades.grip||0))*.035),
    driftScale: difficulty === 'rookie' ? .90 : 1,
    motorForce: PHYSICS.motorForce * (1 + .06 * (upgrades.motor || 0) + .022*(upgrades.brush||0)),
    maxSpeed: PHYSICS.maxSpeed * (1 + .034 * (upgrades.motor || 0) + .018*(upgrades.gearing||0)),
    aerodynamicDrag: PHYSICS.aerodynamicDrag / (1+.035*(upgrades.diffuser||0)),
    gripForce: PHYSICS.gripForce * d.grip * (1 + .027 * (upgrades.grip || 0)),
    engineBrake: PHYSICS.engineBrake * (1 + .08 * (upgrades.brake || 0)),
  };
}

/** Garage information from the same running gear, not a second balance rule.
 * Release distance is a conservative flat-road estimate at 78% of top speed. */
export function setupBalance(upgrades={},difficulty='club'){
 const cfg=carSetup(difficulty,upgrades),power=cfg.motorForce/PHYSICS.motorForce,grip=cfg.gripForce/(PHYSICS.gripForce*(DIFFICULTIES[difficulty]?.grip??1)),brake=cfg.engineBrake/PHYSICS.engineBrake;
 const velocity=cfg.maxSpeed*.78,releaseDistance=cfg.mass*velocity*velocity/(2*(cfg.engineBrake+cfg.rollingResistance));
 const traction=power/grip,stopping=power/brake;
 const status=traction>1.40&&stopping>1.35?'power':traction>1.40?'grip':stopping>1.35?'brake':'balanced';
 const advice={power:'Molto motore: rilascia prima e accompagna il gas in curva.',grip:'La spinta supera le gomme: dosa il gas o migliora la tenuta.',brake:'Freno debole rispetto al motore: anticipa il rilascio.',balanced:'Spinta e controllo si sostengono: puoi cercare un ritmo regolare.'}[status];
 return {status,advice,power,grip,brake,releaseDistance,approachKmh:velocity*3.6*PHYSICS.modelScale};
}
