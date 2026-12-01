/** All simulation units are SI: metres, seconds, kilograms, newtons. */
export const PHYSICS = Object.freeze({
  fixedStep: 1 / 120,
  maxFrameTime: 0.1,
  mass: 0.085,
  motorForce: 0.40,
  maxSpeed: 4.9,
  rollingResistance: 0.022,
  aerodynamicDrag: 0.006,
  engineBrake: 0.19,
  gripForce: 0.245,
  powerGripLoss: 0.07,
  throttleRise: 0.26,
  throttleFall: 0.045,
  skidDrag: 0.022,
  recoverySeconds: 3,
  slideFriction: 2.8,
  laneOffset: 0.145,
  carLength: 0.29,
  modelScale: 18,
});
export const RACE = Object.freeze({ laps: 3, countdown: 3, startDistance: 0.08 });
export const COLORS = Object.freeze({ mint: '#c6f568', orange: '#ff854e', blue: '#8bbcff', pink: '#e7a8d7' });

/** Hazards use simulation seconds, so pause/countdown cannot consume warnings. */
export const HAZARDS = Object.freeze({
  firstDelay: [4.0, 6.0], interval: [3.5, 6.8], clusterInterval: [1.6, 2.8],
  clusterChance: .28, warning: [1.1, 1.8], duration: [10, 16],
  length: [1.5, 3.2], maxActive: 4,
});
