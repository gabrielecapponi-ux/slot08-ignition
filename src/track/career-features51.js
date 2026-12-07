import {clamp,smootherstep} from '../core/math.js';

export const CAREER_FEATURES51=Object.freeze([
 'Primo salto · imbuto a due corsie','Monocorsia · chicane a due apici','Salto lungo · bivio',
 'Tre esse concatenate · corsie divise','Avvitamento · doppio tornante','Salto lungo · curva di raccolta',
 'Parabolica · ponte a due rami','Monocorsia · slalom tecnico','Salto massimo · ponte di ritorno','Avvitamento · finale a ritmo variabile'
]);

export function installCareerFeatures51(base,course){
 const {round,playground}=course,sample=base.sample.bind(base);
 const jumpIndex=[0,2,5,8].indexOf(round);
 base.jump=null;
 if(playground!=='orbital'&&jumpIndex>=0){
  const length=[.32,.95,1.25,1.55][jumpIndex],height=[.30,.55,.72,1.10][jumpIndex],approach=[3,4,5,9][jumpIndex],slope=[.06,.28,.25,.12][jumpIndex];
  base.jump={start:16,length,minSpeed:[1.35,2.4,2.85,3.1][jumpIndex],height,approach,slope,ballistic:true,landingLength:5,funnelWidth:1.30};
 }
 if(playground!=='orbital'&&[4,9].includes(round))base.rollZone={start:13,end:27,height:1.15,span:14,radius:1.15,axial:true};
 base.sample=distance=>{
  const p=sample(distance),jump=base.jump,roll=base.rollZone;
  if(jump){
   const d=p.s-jump.start;
   if(d<0&&d>=-jump.approach){
    const u=(d+jump.approach)/jump.approach;
    p.z+=jump.height*(-2*u**3+3*u*u)+jump.approach*jump.slope*(u**3-u*u);
   }
   if(d>=0&&d<jump.length){p.z+=jump.height*(1-d/jump.length);p.airGap=true;}
   // The deck is genuinely absent through the gap. A wide, flat collection
   // zone follows it; camera and airborne cars use their actual height.
   if(d>=jump.length&&d<jump.length+jump.landingLength){
    const u=(d-jump.length)/jump.landingLength;
    p.landingWidth=1+(jump.funnelWidth-1)*(1-smootherstep(u));
   }
  }
  if(roll&&p.s>=roll.start&&p.s<=roll.end){
   const u=clamp((p.s-roll.start)/(roll.end-roll.start),0,1);
   p.z+=roll.height*Math.sin(Math.PI*u)**2;p.stuntRoll=2*Math.PI*smootherstep(u);
  }
  p.bridge=p.z>.08;return p;
 };
 // Protect the complete ramp/roll before later pit and route placement.
 const reserved=base.jump?{start:base.jump.start-base.jump.approach,end:base.jump.start+base.jump.length+base.jump.landingLength}:base.rollZone;
 if(reserved)base.switches=base.switches.filter(g=>g.end<reserved.start-1||g.start>reserved.end+1);
 return base;
}
