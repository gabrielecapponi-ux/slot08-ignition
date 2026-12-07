import {EnduranceTrack} from './endurance.js';
import {stuntBase} from './stunts.js';
import {smootherstep} from '../core/math.js';
import {playgroundSpec,playgroundCard} from './playgrounds.js';
import {installCareerFeatures51,CAREER_FEATURES51} from './career-features51.js';

// A new identity: no old forest/canyon result can become a bedroom victory.
export const CAREER_REVISION=50;
const identities=[['playroom','Cameretta Turbo','#cc653a'],['arcade','Neon Arcade','#ae4fbe'],['garden','Giardino Segreto','#477c4f'],['seaside','Marea Sprint','#258fbd'],['paddock','Paddock GP','#2066ba'],['orbital','Orbita 08','#797bb8'],['underwater','Abissi di Vetro','#248e9b'],['galleon','Isola del Galeone','#ad7c38']];
export const CAREER_WORLDS=Object.freeze(identities.map(([id,name,accent],world)=>Object.freeze({id,name,accent,world,card:playgroundCard(id),spec:playgroundSpec(id)})));
const names=[
 ['La prima pista','Curva del tappeto','Fra i libri','Doppia esse dei mattoncini','Tornante del trenino','Rampa della scrivania','Giro del robot','Chicane dei cuscini','Ponte dei giocattoli','Coppa della cameretta'],
 ['Primo gettone','Viale dei cabinati','Ritorno al flipper','Neon incrociati','Slalom dei joystick','Rampa bonus','Curva del record','Tre controsterzi','Portale Turbo','Finale sala giochi'],
 ['Viale dei vasi','Ansa delle felci','Serra lunga','Esse del roseto','Tornante del pergolato','Dosso delle aiuole','Giro dell’annaffiatoio','Sentiero delle ombre','Ponte del giardino','Coppa della serra'],
 ['Discesa nella marea','Curva del corallo','Pontile e immersione','Esse sotto il mare','Tornante di vetro','Salto delle conchiglie','Ritorno alla riva','Chicane dei flutti','Galleria della baia','Coppa del faro'],
 ['Giro di installazione','Curva delle tribune','Rientro ai box','Doppia esse GP','Tornante del paddock','Dosso di qualifica','Parabolica del rettilineo','Chicane del cronometro','Ponte della griglia','Gran Premio finale'],
 ['Anello di lancio','Loop del satellite','Hangar di ritorno','Esse della regolite','Orbita della base','Doppia rivoluzione','Anello di attracco','Chicane lunare','Transito della navetta','Finale stellare'],
 ['Spirale del corallo','Vortice di vetro','Ritorno all’osservatorio','Esse dell’abisso','Tornante delle anfore','Rampa della laguna','Anello dei pesci','Chicane profonda','Spirale delle correnti','Coppa degli abissi'],
 ['Approdo al galeone','Curva delle vele','Ritorno alla banchina','Esse del cantiere','Tornante del timone','Dosso delle botti','Anello del porto','Chicane dei cannoni','Passaggio sotto la chiglia','Coppa del capitano']
];
// Ten authored return legs. Coordinates are fractions of the long straight;
// neither mirroring nor a new palette is counted as a new course.
const returns=[[],[[.45,1],[.12,.15],[-.25,.15],[-.55,1]],[[.5,1],[.5,.1],[-.1,.1],[-.1,1]],[[.62,1],[.32,.1],[0,1],[-.32,.1],[-.62,1]],[[.55,1],[.55,.05],[.2,.05],[.2,.9],[-.25,.9],[-.25,.2],[-.65,.2]],[[.55,1],[.20,.35],[-.22,.35],[-.58,1]],[[.65,1],[.2,1.25],[-.35,1.05],[-.7,.35]],[[.66,1],[.4,.15],[.15,.85],[-.15,.15],[-.42,.85],[-.70,.25]],[[.55,1],[.55,.25],[.1,.25],[.1,1.15],[-.4,1.15],[-.4,.35]],[[.7,1],[.45,.2],[.1,.2],[-.15,1],[-.45,.25],[-.72,.8]]];
const features=CAREER_FEATURES51;
const lunarFeatures=['Due corsie','Monocorsia · chicane','Bivio','Tre esse concatenate','Monocorsia · doppio tornante','Curva di raccolta','Parabolica · ponte a due rami','Monocorsia · slalom','Ponte di ritorno','Finale a ritmo variabile'];
export const CAREER_COURSES=Object.freeze(CAREER_WORLDS.flatMap(w=>names[w.world].map((name,round)=>Object.freeze({id:w.world*10+round,world:w.world,round,playground:w.id,name,feature:(w.id==='seaside'?'Tubi sommersi · ':w.id==='orbital'?(round===5||round===9?'Doppio loop · ':'Loop verticale · '):w.id==='underwater'?'Spirale reale · ':'')+(w.id==='orbital'?lunarFeatures[round]:features[round]),revision:CAREER_REVISION}))));
export const careerCourse=id=>Number.isInteger(id)?CAREER_COURSES[id]??null:null;
export const careerName=id=>careerCourse(id)?.name??'Carriera';
export function careerBase(id){
 const course=careerCourse(id);if(!course)return null;
 const {world,round,playground}=course,L=18+world*.85+round*.45,H=8+((round+world)%3)*1.1;
 const points=[[-L,-8],[L,-8],[L,H],...returns[round].map(([x,y])=>[x*L,1+y*(H-1)]),[-L,H]];
 const radius=round===0?3.2:round===6?3:2.1;
 let base=playground==='orbital'?stuntBase({points,turnRadius:radius,radius:1.15+round*.012,loops:round===5||round===9?2:1}):new EnduranceTrack({points,radius});
 if(playground==='underwater'){
  const arc=base.segments[1];arc.length+=Math.PI*2*arc.radius;base.length=0;for(const seg of base.segments){seg.start=base.length;base.length+=seg.length;}base.spiral=arc;
  base.switches=base.segments.filter(s=>s.type==='line'&&s.length>6).map((s,id)=>({id,start:s.start+.7,activationEnd:s.start+1.2,end:s.start+3.9}));
 }
 if(playground==='seaside'&&round>=2)base.jump={start:15,length:1.15,minSpeed:135/64.8};
 const sample=base.sample.bind(base);
 base.sample=distance=>{
  const p=sample(distance);let z=p.z;
  if(playground==='seaside'){
   if(base.jump&&!base.jump.ballistic){const d=p.s-base.jump.start,span=base.jump.length;z+=.28*(d<0?smootherstep(Math.max(0,Math.min(1,(d+4)/4))):d<=span?1:1-smootherstep(Math.max(0,Math.min(1,(d-span)/4))));}
   z-=1.85*smootherstep(Math.max(0,Math.min(1,(p.y-5)/4.2)));
  }else if(playground==='underwater'){
   const a=base.spiral,end=a.start+a.length,lift=2.8+round*.06;
   if(p.s<a.start)z=0;else if(p.s<=end)z=lift*smootherstep((p.s-a.start)/a.length);else z=lift*(1-smootherstep((p.s-end)/(base.length-end)));
  }else if(playground!=='orbital'&&round>=4){const u=(p.s/base.length-.35)/.60;if(u>0&&u<1)z+=(playground==='arcade'||playground==='paddock'?.12:.35+(round-4)*.06)*Math.sin(Math.PI*u)**2;}
  return {...p,z,bridge:z>.08};
 };
 return installCareerFeatures51(base,course);
}
