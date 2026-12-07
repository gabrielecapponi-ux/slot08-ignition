import {applyTyreProfile51} from './tyres51.js';
// Fractions are relative to the installed running gear. These coefficients
// are shared by the purchase description and race application; V46 unchanged.
export const partEffects=Object.freeze({
 wheels:[['grip',.005]],wing:[['grip',.006],['drag',.003]],
 hood:[['drive',.0025]],aero:[['drag',-.006]],exhaust:[['speed',.002]]
});
const labels={grip:'tenuta',drag:'resistenza all’aria',drive:'spinta',speed:'regime massimo'};
const partLevel=value=>Math.min(10,Math.max(0,Math.floor(Number(value)||0)));
export function describePart(key,level){
 if(key==='lights')return 'Personalizzazione luminosa · nessun effetto su velocità o tenuta.';
 if(!partEffects[key])return '';
 const value=partLevel(level);
 if(!value)return ['wheels','hood','aero','exhaust'].includes(key)
  ?'Aspetto automatico dai livelli meccanici · nessun bonus esterno aggiuntivo.'
  :'Componente di serie · nessun bonus esterno aggiuntivo.';
 return partEffects[key].map(([stat,rate])=>
  labels[stat]+' '+(rate>=0?'+':'−')+(Math.abs(rate)*value*100).toLocaleString('it-IT',{maximumFractionDigits:2})+'%'
 ).join(' · ');
}
export function partMultipliers(appearance={}){
 const scale={grip:1,drag:1,drive:1,speed:1};
 for(const [key,effects] of Object.entries(partEffects)){
  const level=partLevel(appearance?.[key]);
  for(const [stat,rate] of effects)scale[stat]+=rate*level;
 }
 return scale;
}
// Only selected parts that modify running gear participate in records.
export const functionalPartKey=appearance=>['wheels','wing','hood','aero','exhaust'].map(key=>partLevel(appearance?.[key])).join(',')+','+Math.max(0,Math.min(5,Math.floor(Number(appearance?.tyres)||0)));
export function applyParts(car){
 applyTyreProfile51(car);
 const scale=partMultipliers(car.appearance);
 car.maxGrip*=scale.grip;car.setup.aerodynamicDrag*=scale.drag;
 car.setup.motorForce*=scale.drive;car.setup.maxSpeed*=scale.speed;
}
