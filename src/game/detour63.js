import {mod} from '../core/math.js';
import {giveTurbo,TURBO} from '../physics/turbo53.js';
import {DETOUR63} from '../track/detour63.js';

/** What a good or a brave arrival earns. Losing costs only the metres. */
export const PRIZE63=Object.freeze({perfect:.14,funnel:.07,sling:.7,points:10,near:1.5});
export const pairOf=lane=>Math.floor(lane/2);

/** The points of a race. They read speed or slot at one station and send the car
 * down a branch of the same road: the player and the rivals by one rule. Nothing
 * here touches speed, grip or distance. */
export class Detours63{
 constructor(track,{onEvent=()=>{}}={}){
  Object.assign(this,{track,onEvent,detour:track.detour63??null,mono:track.monorail63??null});
  const d=this.detour;this.reach=0;if(!d)return;
  // Enough warning to act: before the lift, or before the last crossover to the other pair.
  this.reach=DETOUR63.warn;
  if(d.kind==='corsia'){
   const last=Math.min(...track.switches.filter(g=>g.id%2).map(g=>mod(d.gate-g.start,track.length)));
   this.last=Number.isFinite(last)?last:0;this.reach=Math.min(34,Math.max(16,this.last+11));
  }
 }
 passed(car,before,station){
  const travel=car.distance-before;if(!(travel>0))return false;
  const to=mod(station-before,this.track.length);return to>0&&to<=travel;
 }
 /** Right after the car has moved from `before`. */
 cross(car,before,cars=[]){
  if(car.state!=='slotted'||car.finishedAt!=null)return null;
  const d=this.detour,m=this.mono;let event=null;
  if(d&&this.passed(car,before,d.gate)){
   const fast=d.speed&&car.speed>d.limit,short=d.speed?!fast:pairOf(car.lane)===d.pair;
   if(d.speed&&!car.change){
    // All four slots are one guide here: changing name moves nobody.
    const lane=(short?d.pair:1-d.pair)*2+car.lane%2;if(lane!==car.lane){car.lane=lane;car.switchQueued=false;}
   }
   const perfect=short&&d.speed&&car.speed>=d.limit*DETOUR63.perfect;
   car.branches63??={short:0,long:0,perfect:0};car.branches63[short?'short':'long']++;if(perfect)car.branches63.perfect++;
   event={type:'detour',kind:d.kind,car,short,perfect,metres:d.metres,speed:car.speed,limit:d.limit??null};this.onEvent(event);
  }
  if(m){
   if(this.passed(car,before,m.start)){
    const rival=cars.some(o=>o!==car&&o.state==='slotted'&&o.finishedAt==null&&car.distance-o.distance>0&&car.distance-o.distance<PRIZE63.near);
    this.onEvent({type:'monorail',phase:'in',car,first:rival,role:m.role});
   }
   // A long single guide is a queue: whoever kept the tow to its end is thrown out of it.
   if(m.role==='scia'&&this.passed(car,before,m.end)&&(car.draft??0)>=TURBO.draft){giveTurbo(car,PRIZE63.sling);this.onEvent({type:'monorail',phase:'sling',car,role:m.role});}
  }
  return event;
 }
 /** The sign in front of this car, or null. Metres of the model, speed on the dial. */
 ahead(car){
  const d=this.detour;if(!d||car?.state!=='slotted')return null;
  const distance=mod(d.gate-car.distance,this.track.length);if(distance>this.reach)return null;
  const ready=d.speed?car.speed<=d.limit:pairOf(car.change?.to??car.lane)===d.pair;
  return {distance,kind:d.kind,limit:d.limit??null,kmh:d.kmh??0,pair:d.pair,side:d.side,metres:d.metres,ready,last:d.speed?0:this.last};
 }
}
