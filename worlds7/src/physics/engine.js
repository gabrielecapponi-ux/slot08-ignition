import { PHYSICS } from '../core/config.js';
import { clamp } from '../core/math.js';
import { updateGrip, bodyPose } from './grip.js';

export const lateralDemand = (speed, curvature, mass = PHYSICS.mass) => mass * speed * speed * Math.abs(curvature);
export const safeSpeed = (curvature, force = PHYSICS.gripForce, bank = 0) => Math.abs(curvature) < 1e-9
  ? Infinity : Math.sqrt((force + PHYSICS.mass * 9.81 * Math.sin(Math.abs(bank))) / (PHYSICS.mass * Math.abs(curvature) * Math.cos(bank)));

/** Pure simulation service: no DOM, renderer, clock or persistence dependency. */
export class PhysicsEngine {
  constructor(track, { hazards = null } = {}) { this.track = track; this.hazards = hazards; }

  changeLane(car) {
    if (car.state !== 'slotted' || car.change || !this.track.switchAt(car.distance)) return false;
    const gate = this.track.switchAt(car.distance);
    const local = this.track.sample(car.distance).s;
    car.change = { from: car.lane, to: 1 - car.lane, start: car.distance, length: gate.end - local };
    return true;
  }

  derail(car, pose) {
    const body = bodyPose(pose, car.driftAngle);
    car.state = 'derailed'; car.recoverIn = PHYSICS.recoverySeconds; car.crashes++;
    const direction = -Math.sign(pose.curvature || car.hazard?.direction || 1), severity = clamp(car.speed / 4, .15, 1.6);
    car.crash = { x: body.x, y: body.y, z: pose.z + 0.077, vx: pose.tx * car.speed,
      vy: pose.ty * car.speed, vz: .45 + severity * .65, angle: body.angle,
      spin: direction * car.speed * 1.6, bridge: pose.bridge,
      roll: pose.bank || 0, pitch: pose.pitch || 0, rollSpeed: direction * severity * 5.5,
      pitchSpeed: severity * 1.4, impact: severity, severity, age: 0, bounces: 0,
      speedAtImpact: car.speed, travel: 0, phase: 'airborne',
      kind: severity > .8 ? 'tumble' : 'spin', recoveryProgress: 0 };
    car.hazard = null; car.hazardAhead = null; car.surfaceGrip = 1; car.surfaceDrag = 0;
    // Keep centreline distance fixed: a crash cannot advance checkpoint/lap progress.
    // A crash in a switch returns to its original lane at the SAME position.
    car.change = null; car.switchQueued = false; car.speed = 0; car.throttle = 0; car.skid = 0;
  }

  step(car, throttle, dt) {
    if (car.finishedAt !== null) return null;
    if (car.state === 'derailed') {
      const c = car.crash;
      c.age += dt; c.impact *= Math.exp(-dt * 9);
      car.recoverIn = Math.max(0, car.recoverIn - dt);
      if (car.recoverIn < .5) {
        // The marshalled return is animated while checkpoint progress stays frozen.
        if (!c.returnFrom) c.returnFrom = { x:c.x, y:c.y, z:c.z, angle:c.angle, roll:c.roll, pitch:c.pitch };
        const t = clamp((.5 - car.recoverIn) / .5, 0, 1), ease = t * t * (3 - 2 * t);
        const p = this.track.pose(car.distance, car.lane), from = c.returnFrom;
        const turn = Math.atan2(Math.sin(p.angle - from.angle), Math.cos(p.angle - from.angle));
        c.x = from.x + (p.x - from.x) * ease; c.y = from.y + (p.y - from.y) * ease;
        c.z = from.z + (p.z + .077 - from.z) * ease + Math.sin(t * Math.PI) * .22;
        c.angle = from.angle + turn * ease; c.roll = from.roll * (1 - ease) + (p.bank || 0) * ease;
        c.pitch = from.pitch * (1 - ease) + (p.pitch || 0) * ease;
        c.phase = 'recovering'; c.recoveryProgress = ease;
      } else {
        const fade = Math.exp(-PHYSICS.slideFriction * dt), previousZ = c.z;
        c.x += c.vx * dt; c.y += c.vy * dt; c.travel += Math.hypot(c.vx, c.vy) * dt;
        c.vx *= fade; c.vy *= fade; c.angle += c.spin * dt; c.spin *= fade;
        c.roll += c.rollSpeed * dt; c.pitch += c.pitchSpeed * dt;
        c.rollSpeed *= Math.exp(-1.1 * dt); c.pitchSpeed *= Math.exp(-1.8 * dt);
        c.vz -= 9.81 * dt; c.z += c.vz * dt;
        // Catch the nearby track deck at bridges; outside the road, fall to ground.
        const deck = this.track.sample(car.distance + c.travel);
        const onDeck = Math.hypot(c.x - deck.x, c.y - deck.y) < .42;
        const floor = onDeck && previousZ >= deck.z + .035 ? deck.z + .035 : .035;
        if (c.z <= floor && c.vz < 0) {
          const impactSpeed = -c.vz; c.z = floor;
          if (impactSpeed > .7) { c.bounces++; c.impact = clamp(impactSpeed / 3, 0, 1); c.phase = 'impact'; }
          c.vz = impactSpeed > .7 ? impactSpeed * .34 : 0;
          c.rollSpeed *= .48; c.pitchSpeed *= .42; c.vx *= .82; c.vy *= .82;
          const rest = c.kind === 'tumble' ? Math.round(c.roll / Math.PI) * Math.PI : 0;
          c.roll += (rest - c.roll) * (1 - Math.exp(-dt * 14));
          c.pitch *= Math.exp(-dt * 14);
          if (c.vz === 0) c.phase = 'sliding';
        } else c.phase = 'airborne';
      }
      if (car.recoverIn <= 1e-8) {
        car.state = 'slotted'; car.crash = null; car.recoverIn = 0; car.gripRatio = 0; car.instability = 0; car.driftAngle = 0; car.previousDrift = 0;
        car.pose = this.track.pose(car.distance, car.lane); car.previousPose = car.pose;
        return 'respawn';
      }
      return null;
    }
    const cfg = car.setup || PHYSICS;
    const requested=clamp(throttle,0,1),response=requested>car.throttle?cfg.throttleRise:cfg.throttleFall;
    car.throttle+=(requested-car.throttle)*(1-Math.exp(-dt/response));
    const v = car.speed;
    const drive = cfg.motorForce * car.throttle * Math.max(0, 1 - v / cfg.maxSpeed);
    const resistance = cfg.rollingResistance + cfg.aerodynamicDrag * v * v
      + cfg.engineBrake * (1 - car.throttle) + cfg.skidDrag * car.skid
      + (this.hazards?.surface(car).drag ?? 0);
    car.speed = Math.max(0, v + (drive - resistance) / PHYSICS.mass * dt);
    const before = this.track.pose(car.distance, car.lane, car.change);
    car.distance += ((v + car.speed) * 0.5 * dt) / before.metric;
    if (car.change && car.distance >= car.change.start + car.change.length) {
      car.lane = car.change.to; car.change = null;
    }
    const pose = this.track.pose(car.distance, car.lane, car.change);
    car.pose = pose;
    const surface = this.hazards?.surface(car);
    car.hazard = surface?.hazard ?? null; car.surfaceGrip = surface?.grip ?? 1; car.surfaceDrag = surface?.drag ?? 0;
    const enteredHazard = car.hazard && car.lastHazardId !== car.hazard.id;
    if (enteredHazard) {
      car.lastHazardId = car.hazard.id; car.hazardHits++;
      // Debris knocks speed off and unsettles the guide once on entry, not every frame.
      const energy = clamp(car.speed / 3, 0, 1.5);
      car.speed *= 1 - (surface.impact || 0) * energy;
      car.instability = clamp(car.instability + (surface.impact || 0) * energy * .7, 0, .85);
      car.driftAngle += (surface.impact || 0) * energy * car.hazard.direction * .35;
    }
    if (!car.hazard) car.lastHazardId = null;
    const horizontalSpeed=car.speed*(pose.horizontalMetric??pose.metric)/pose.metric,bank=Math.abs(pose.bank||0);
    car.lateralForce = Math.max(0,lateralDemand(horizontalSpeed, pose.curvature)*Math.cos(bank)-cfg.mass*9.81*Math.sin(bank)) + Math.abs(surface?.lateral ?? 0) * clamp(horizontalSpeed / 2, 0, 1.6);
    if (updateGrip(car, pose.curvature, dt)) { this.derail(car, pose); return 'derail'; }
    return enteredHazard ? 'hazard-hit' : null;
  }
}
