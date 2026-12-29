// Which body each rival wears in the race. The rules keep car.chassis: speed,
// grip and price are untouched. Only the eye sees seven different machines.
const REGULARS={Volt:3,Apex:1,Nitro:8,Nyx:5,Sol:2,Vega:7,Kiro:0},OTHERS=[3,8,5,1,2,7,4,6];
const worn=new WeakMap(),dressed=new WeakSet();
/** A rival always arrives with the same car, and never with the player's. */
export function dressGrid63(cars,boss){
 if(!cars||dressed.has(cars))return cars;dressed.add(cars);
 const mine=new Set(cars.filter(c=>!c.ai).map(c=>c.chassis??0)),taken=new Set(mine),late=[];
 for(const car of cars){
  if(!car.ai)continue;
  if(boss?.id==='zero'){worn.set(car,car.chassis??0);continue;}
  const code=[...String(car.name??car.id)].reduce((n,c)=>n+c.charCodeAt(0),0),id=REGULARS[car.name]??OTHERS[code%OTHERS.length];
  if(taken.has(id))late.push([car,code]);else{taken.add(id);worn.set(car,id);}
 }
 // Whoever finds his car taken picks what is left, or a twin in his own colour.
 for(const [car,code] of late){const free=OTHERS.filter(k=>!mine.has(k)),id=free.find(k=>!taken.has(k))??free[code%free.length];taken.add(id);worn.set(car,id);}
 return cars;
}
export const shell63=car=>worn.get(car)??car?.chassis??0;
/** The same car, seen by the workshop that builds its model. Tuning makes a car
 * faster, not uglier: only parts the player picked by hand change its shape,
 * and a rival always races the body exactly as it left the coachbuilder. */
const FACTORY={wing:0,wheels:0,hood:0,aero:0,lights:0,exhaust:0,tyres:0,decal:0};
export function wearing63(car){
 const extra={stock63:{value:true},chassis:{value:shell63(car),enumerable:true}};
 if(car.ai&&car.id!=='workshop'){extra.appearance={value:{...car.appearance,...FACTORY},enumerable:true};extra.upgrades={value:{},enumerable:true};}
 return Object.create(car,extra);
}
