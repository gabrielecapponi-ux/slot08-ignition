import {playgroundSpec,playgroundCard} from './playgrounds.js';
import {careerBase58,careerFeature58} from './career58.js';

// A new identity: no old forest/canyon result can become a bedroom victory.
export const CAREER_REVISION=50;
const identities=[['playroom','Cameretta Turbo','#ff8a4c'],['arcade','Neon Arcade','#e667ff'],['garden','Giardino Segreto','#5fd46b'],['seaside','Marea Sprint','#35c3ff'],['paddock','Paddock GP','#5b94ff'],['orbital','Orbita 08','#a79bff'],['underwater','Abissi di Vetro','#2fe0d0'],['galleon','Isola del Galeone','#ffb83d']];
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
export const CAREER_COURSES=Object.freeze(CAREER_WORLDS.flatMap(w=>names[w.world].map((name,round)=>Object.freeze({id:w.world*10+round,world:w.world,round,playground:w.id,name,feature:(w.id==='seaside'?'Tubi sommersi · ':'')+careerFeature58(w.world,round),revision:CAREER_REVISION}))));
export const careerCourse=id=>Number.isInteger(id)?CAREER_COURSES[id]??null:null;
export const careerName=id=>careerCourse(id)?.name??'Carriera';
export function careerBase(id){const course=careerCourse(id);return course?careerBase58(course):null;}
