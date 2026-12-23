// A short burst of motor torque the driver earns: a clean launch, or leaving
// the tow at a crossover. Top speed is unchanged, so a corner is still a corner.
export const TURBO=Object.freeze({force:.3,fade:.25,perfect:1.1,good:.55,sling:1.0,draft:.5,early:.12,sharp:.22,late:.42});
/** Reaction in seconds from the green light. Holding the gas from before is a normal start. */
export function launchGrade(reaction){
 if(!Number.isFinite(reaction)||reaction<-TURBO.early||reaction>TURBO.late)return null;
 return reaction<=TURBO.sharp?'perfect':'good';
}
// The Turbo power, unlike a good launch, also stretches the top speed a little.
export const boostSpeed=car=>car.boost>0?1.13:1;
export const turboForce=car=>1+TURBO.force*Math.min(1,Math.max(0,car.turbo??0)/TURBO.fade)+(car.boost>0?.6:0);
export function giveTurbo(car,seconds){car.turbo=Math.max(car.turbo??0,seconds);}
export function fadeTurbo(car,dt){if(car.turbo>0)car.turbo=car.state==='slotted'?Math.max(0,car.turbo-dt):0;}
/** Watches one driver's pedal around the green light and grades it once. */
export class Launch53{
 constructor(){this.pressedAt=null;this.done=false;}
 wait(throttle,remaining){if(!(throttle>0))this.pressedAt=null;else this.pressedAt??=-remaining;}
 go(throttle,elapsed){
  if(this.done)return null;
  if(throttle>0)this.pressedAt??=elapsed;
  if(this.pressedAt===null){if(elapsed>TURBO.late)this.done=true;return null;}
  this.done=true;return launchGrade(this.pressedAt);
 }
}
