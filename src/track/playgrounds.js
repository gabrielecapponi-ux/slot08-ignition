import {EnduranceTrack} from './endurance.js';
import {SpiralTrack} from './scenic.js';
import {stuntBase} from './stunts.js';
import {smootherstep} from '../core/math.js';
import {stuntRange} from './stunt-zones53.js';
import {absurdSpec,absurdBase,finishAbsurd} from './absurd53.js';

// Side events have their own identity and records; campaign IDs never move.
export const PLAYGROUNDS=Object.freeze([
 {id:'playroom',rivalPace:.94,name:'Cameretta Turbo',tag:'01 / A CASA',feature:'Ponte fra i giochi · chicane del tappeto',brief:'Prendi il ritmo nelle due chicane e prepara lo scambio sul rettilineo.',bank:.16},
 {id:'garden',rivalPace:.97,name:'Giardino Segreto',tag:'02 / ALL’APERTO',feature:'Esse fra i vasi · galleria della serra',brief:'Lega le Esse senza perdere il pattino. Con la pioggia cerca la corsia asciutta.',bank:.23},
 {id:'seaside',rivalPace:.99,name:'Marea Sprint',tag:'03 / SUL MARE',feature:'Salto del pontile · tubi sotto la marea',brief:'Supera il pontile, poi scendi nella galleria asciutta sotto il mare.',bank:.18},
 {id:'orbital',rivalPace:1,name:'Orbita 08',tag:'04 / SULLA LUNA',feature:'Loop della base · doppia chicane',brief:'Porta velocità nel loop e dosala nei cambi di direzione. La regolite scivola.',bank:.22},
 {id:'underwater',rivalPace:.985,name:'Abissi di Vetro',tag:'05 / SOTT’ACQUA',feature:'Spirale in discesa · osservatorio sommerso',brief:'La pista è asciutta dentro l’osservatorio. Frena prima del fondo della spirale.',bank:.30},
 {id:'arcade',rivalPace:.97,name:'Neon Arcade',tag:'06 / SALA GIOCHI',feature:'Portale flipper · slalom dei cabinati',brief:'Cerca il ritmo fra i cabinati e prepara lo scambio prima del portale.',bank:.19},
 {id:'paddock',rivalPace:.97,name:'Paddock GP',tag:'07 / MOTORSPORT',feature:'Tribune · ponte del paddock · doppia Esse',brief:'Allunga davanti ai box e dosa il gas nelle due Esse del settore tecnico.',bank:.24},
 {id:'galleon',rivalPace:.99,name:'Isola del Galeone',tag:'08 / PORTO CORSARO',feature:'Passaggio sotto lo scafo · curva del faro',brief:'Attraversa il cantiere del galeone e prepara il rientro sul pontile.',bank:.21}
].map(Object.freeze));
export const playgroundSpec=id=>PLAYGROUNDS.find(world=>world.id===id)??absurdSpec(id);
// Real frames of each world, taken in the game with the HUD hidden.
export const playgroundCard=id=>new URL('../../assets/environments53/cards/'+id+'.webp?v=56.0.0',import.meta.url).href;

export function playgroundBase(id){
 if(absurdSpec(id))return absurdBase(id);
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
  seaside:{points:[[-20,-8],[20,-8],[20,10],[10,10],[4,3],[-3,10],[-10,3],[-20,3]],radius:2.5},
  arcade:{points:[[-14,-7],[14,-7],[14,7],[7,7],[3,1],[-3,7],[-14,7]],radius:2.3},
  paddock:{points:[[-24,-8],[24,-8],[24,9],[13,9],[7,2],[0,9],[-6,2],[-13,9],[-24,9]],radius:2.8},
  galleon:{points:[[-17,-7],[17,-7],[22,0],[17,8],[6,8],[0,3],[-7,8],[-17,8]],radius:2.5}
 };
 if(!layouts[id])return null;
 base=new EnduranceTrack(layouts[id]);const sample=base.sample.bind(base);
 if(id==='seaside')base.jump={start:15,length:1.15,minSpeed:135/64.8};
 base.sample=distance=>{
  const p=sample(distance);let z=0;
  if(base.jump){const d=p.s-base.jump.start,span=base.jump.length;z=.28*(d<0?smootherstep(Math.max(0,Math.min(1,(d+4)/4))):d<=span?1:1-smootherstep(Math.max(0,Math.min(1,(d-span)/4))));}
  else{const u=(p.s/base.length-.25)/.65;if(u>0&&u<1)z=(id==='playroom'?.55:id==='paddock'||id==='arcade'?.12:.7)*Math.sin(Math.PI*u)**2;}
  if(id==='seaside')z-=1.85*smootherstep(Math.max(0,Math.min(1,(p.y-5)/4.2)));
  return{...p,z,bridge:z>.08};
 };
 return base;
}

/** Career roads carry several stunts: the portal goes where the road is flat and clear. */
function freeSpot58(base,line,span){
 if(!base.stunts53)return null;
 for(let s=line.start+line.length*.45;s+span<line.start+line.length-.65;s+=.4)if(base.stunts53.every(z=>{const [a,b]=stuntRange(z);return s+span<a-1.2||s>b+1.2;}))return s;
 for(let s=line.start+1;s+span<line.start+line.length-.65;s+=.4)if(base.stunts53.every(z=>{const [a,b]=stuntRange(z);return s+span<a-1.2||s>b+1.2;}))return s;
 return null;
}

export function finishPlayground(track,spec){
 if(absurdSpec(spec.id))return finishAbsurd(track,spec);
 track.playground=spec;track.theme=spec.id;track.maxBank=spec.bank;
 track.level={...track.level,name:spec.name,subtitle:spec.feature};
 track.jump=track.base.jump;
 track.landmarks=[];
 if(spec.id==='seaside'){
  track.seaLevel=-.25;track.shorelineY=5;
  // Portals stay on the dry approach. The entire descending/ascending route is sealed.
  const ranges=[];let start=null;const steps=Math.ceil(track.length/.12);
  for(let i=0;i<=steps;i++){const s=i/steps*track.length,inside=track.base.sample(s).y>4.65;if(inside&&start===null)start=s;if(!inside&&start!==null){ranges.push({start:Math.max(0,start-.25),end:Math.min(track.length,s+.25),kind:'glass-tube'});start=null;}}
  track.tunnels=ranges.map((t,id)=>({...t,id,transparent:true}));track.landmarks=ranges.map(t=>({...t}));
 }else{
  const kind={playroom:'book-bridge',orbital:'orbital-hangar',arcade:'arcade-gate',paddock:'paddock-bridge',galleon:'galleon-dock'}[spec.id];
  if(kind){
   const avoid=track.jump??track.base.loopZone;
   const lines=(track.base.segments??[]).filter(s=>s.type==='line'&&s.length>7).sort((a,b)=>b.length-a.length);
   for(const line of lines){const span=kind==='galleon-dock'?5:kind==='paddock-bridge'?2.2:3.3,start=freeSpot58(track.base,line,span)??line.start+Math.max(4.5,line.length*.55),end=Math.min(line.start+line.length-.65,start+span);
    if(end-start<1.6||avoid&&start<(avoid.end??avoid.start+avoid.length)+2&&end>avoid.start-2)continue;
    track.tunnels=track.tunnels.filter(t=>t.end<start-.5||t.start>end+.5);const landmark={kind,start,end};track.landmarks.push(landmark);track.tunnels.push({...landmark,id:track.tunnels.length});break;
   }
  }
 }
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
