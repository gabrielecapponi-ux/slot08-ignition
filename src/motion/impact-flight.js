// Kept in ExtendScript-compatible syntax so the AE composition can use the same trajectories.
export function chipFlight(index, age, speed, target) {
  var launch = .68 + (index % 4) * .19;
  var flight = 2 * launch / 7.8;
  var bounce = flight * .41;
  var travel = .36 + .18 * (index % 3) + Math.min(3, speed) * .13;
  var angle = index * 2.39996;
  var first = Math.min(age, flight);
  var second = Math.max(0, Math.min(age - flight, bounce));
  var slide = Math.max(0, age - flight - bounce);
  var distance = travel * (first + .62 * second + .062 * (1 - Math.exp(-5 * slide)));
  target.x = Math.cos(angle) * distance + Math.min(3, speed) * .065 * (1 - Math.exp(-age * 5));
  target.z = Math.sin(angle) * distance;
  target.y = Math.max(0, launch * first - 3.9 * first * first + launch * .41 * second - 3.9 * second * second);
  target.rotation = (index % 2 ? 1 : -1) * (4 + index) * (first + second + .06 * (1 - Math.exp(-6 * slide)));
  target.fade = Math.max(0, Math.min(1, (.96 - age) / .24));
  return target;
}
