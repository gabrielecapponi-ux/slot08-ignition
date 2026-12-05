import {EnduranceTrack} from './endurance.js';
import {SpiralTrack} from './scenic.js';
import {stuntBase} from './stunts.js';
import {smootherstep} from '../core/math.js';

// Side events have their own identity and records; campaign IDs never move.
export const PLAYGROUNDS=Object.freeze([
 {id:'playroom',rivalPace:.94,name:'Cameretta Turbo',tag:'01 / A CASA',feature:'Ponte fra i giochi · chicane del tappeto',brief:'Prendi il ritmo nelle due chicane e prepara lo scambio sul rettilineo.',bank:.16},
 {id:'garden',rivalPace:.97,name:'Giardino Segreto',tag:'02 / ALL’APERTO',feature:'Esse fra i vasi · galleria della serra',brief:'Lega le Esse senza perdere il pattino. Con la pioggia cerca la corsia asciutta.',bank:.23},
 {id:'seaside',rivalPace:.99,name:'Marea Sprint',tag:'03 / SUL MARE',feature:'Salto del pontile · curve sul lungomare',brief:'Arriva al salto sopra 135 km/h, poi rilascia prima della curva.',bank:.24},
 {id:'orbital',rivalPace:1,name:'Orbita 08',tag:'04 / SULLA LUNA',feature:'Loop della base · doppia chicane',brief:'Porta velocità nel loop e dosala nei cambi di direzione. La regolite scivola.',bank:.22},
 {id:'underwater',rivalPace:1.015,name:'Abissi di Vetro',tag:'05 / SOTT’ACQUA',feature:'Spirale in discesa · osservatorio sommerso',brief:'La pista è asciutta dentro l’osservatorio. Frena prima del fondo della spirale.',bank:.30}
].map(Object.freeze));
export const playgroundSpec=id=>PLAYGROUNDS.find(world=>world.id===id)??null;
export const playgroundCard=id=>id==='garden'?new URL('../../assets/environments46/cards/garden.webp',import.meta.url).href:new URL('../../assets/environments45/cards/'+id+'.webp',import.meta.url).href;

export function playgroundBase(id){
 let base;
 if(id==='orbital')return stuntBase({points:[[-16,-7],[16,-7],[16,8],[6,8],[1,2],[-5,8],[-16,8]],turnRadius:2.4,radius:1.15,loops:1});
 if(id==='underwater'){
  base=new SpiralTrack({radius:3.1,turns:1,width:12,height:7,lift:2.5});
  const sample=base.sample.bind(base);base.sample=distance=>{const p=sample(distance);return{...p,z:2.5-p.z,bridge:2.5-p.z>.1};};
  return base;
 }
 const layouts={
  playroom:{points:[[-11,-5],[11,-5],[11,6],[4,6],[4,0],[-2,0],[-2,6],[-11,6]],radius:1.9},
  garden:{points:[[-19,-8],[19,-8],[19,10],[11,10],[5,3],[-1,10],[-7,3],[-13,10],[-19,10]],radius:2.4},
  seaside:{points:[[-20,-8],[20,-8],[20,10],[10,10],[4,3],[-3,10],[-10,3],[-20,3]],radius:2.5}
 };
 if(!layouts[id])return null;
 base=new EnduranceTrack(layouts[id]);const sample=base.sample.bind(base);
 if(id==='seaside')base.jump={start:15,length:1.15,minSpeed:135/64.8};
 base.sample=distance=>{
  const p=sample(distance);let z=0;
  if(base.jump){const d=p.s-base.jump.start,span=base.jump.length;z=.28*(d<0?smootherstep(Math.max(0,Math.min(1,(d+4)/4))):d<=span?1:1-smootherstep(Math.max(0,Math.min(1,(d-span)/4))));}
  else{const u=(p.s/base.length-.25)/.65;if(u>0&&u<1)z=(id==='playroom'?.55:.9)*Math.sin(Math.PI*u)**2;}
  return{...p,z,bridge:z>.08};
 };
 return base;
}

export function finishPlayground(track,spec){
 track.playground=spec;track.theme=spec.id;track.maxBank=spec.bank;
 track.level={...track.level,name:spec.name,subtitle:spec.feature};
 track.jump=track.base.jump;
 const stunt=track.jump??track.base.loopZone;
 if(stunt){const end=stunt.end??stunt.start+stunt.length;
  track.switches=track.switches.filter(g=>g.end<stunt.start-3||g.start>end+3);
  track.tunnels=track.tunnels.filter(t=>t.end<stunt.start-3||t.start>end+3);
 }
 // Never put a lane gate under a portal or on top of a helical crossing.
 const helix=track.base.spiral;
 if(helix)track.tunnels=track.tunnels.filter(t=>t.end<helix.start||t.start>helix.start+helix.length);
 track.switches=track.switches.filter(g=>!track.tunnels.some(t=>g.start<t.end+.35&&g.end>t.start-.35));
}
