import {CAPTAINS} from './story53.js';
export const BOSS_ROUND=9;
/** Points needed in the nine races of a world before its captain accepts the duel. */
export const WORLD_GATES=Object.freeze([7000,8500,9500,10300,10900,11500,12000,12500]);
export const RACE_POINTS=Object.freeze({position:[1500,1200,1000,750,550,350,200,100],clean:250,cell:10,skill:2.5,skillCap:450});
export const LEVEL_FACTOR=Object.freeze({rookie:.8,club:1,pro:1.25,hyper:1.5});
export const isBossRace=meeting=>meeting?.round===BOSS_ROUND;
/** Same inputs, same score: position and driving, multiplied once by the level. */
export function raceScore({rank,crashes=0,skillPoints=0,cells=0,difficulty='club'}){
 const P=RACE_POINTS,parts={position:P.position[rank-1]??0,driving:Math.min(P.skillCap,Math.round(Math.max(0,skillPoints)*P.skill)),clean:crashes===0?P.clean:0,cells:Math.max(0,cells)*P.cell};
 const factor=LEVEL_FACTOR[difficulty]??1;
 return Object.freeze({...parts,factor,total:Math.round((parts.position+parts.driving+parts.clean+parts.cells)*factor/10)*10});
}
const whole=(n,max=99999)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
export const freshArcade=()=>({opened:0,scores:{},equipped:'turbo',seen:{},rivals:{}});
export function sanitizeArcade(raw,opened=0){
 const clean=freshArcade();clean.opened=whole(raw?.opened??opened,CAPTAINS.length-1);
 if(!raw||typeof raw!=='object')return clean;
 for(let id=0;id<80;id++){const score=whole(raw.scores?.[id]);if(score)clean.scores[id]=score;}
 if(typeof raw.equipped==='string')clean.equipped=raw.equipped;
 if(raw.swapped===true)clean.swapped=true;
 for(const key of Object.keys(raw.parts62??{}))if(/^[0-7][0-9]$|^[0-9]$/.test(key)&&raw.parts62[key]===true)(clean.parts62??={})[key]=true;
 for(const [key,value] of Object.entries(raw.seen??{}))if(value===true&&/^(prologue|power|rewind|(intro|duel|win)[0-7]|beat[0-7][0-9])$/.test(key))clean.seen[key]=true;
 for(const {id} of CAPTAINS)if(typeof raw.allies?.[id]==='boolean')(clean.allies??={})[id]=raw.allies[id];
 for(const {id} of CAPTAINS){const r=raw.rivals?.[id];if(Array.isArray(r))clean.rivals[id]=[whole(r[0],999),whole(r[1],999)];}
 return clean;
}
export const bossBeaten=(results,world)=>(Number(results?.[world*10+BOSS_ROUND])||0)>=2;
export function worldPoints(arcade,world){let sum=0;for(let i=0;i<BOSS_ROUND;i++)sum+=whole(arcade?.scores?.[world*10+i]);return sum;}
export function bossGate(results,arcade,world){
 const points=worldPoints(arcade,world),gate=WORLD_GATES[world],beaten=bossBeaten(results,world);
 return {points,gate,missing:Math.max(0,gate-points),beaten,open:beaten||points>=gate||world<(arcade?.opened??0)};
}
export function arcadeWorld(results,arcade){let w=0;while(w<CAPTAINS.length-1&&(w<(arcade?.opened??0)||bossBeaten(results,w)))w++;return w;}
/** Finishing a race opens the next; points open the captain; the captain opens the next world. */
export function raceOpen(results,arcade,id){
 const world=Math.floor(id/10),round=id%10;if(!Number.isInteger(id)||id<0||id>79||world>arcadeWorld(results,arcade))return false;
 return round===0||(round===BOSS_ROUND?bossGate(results,arcade,world).open:whole(arcade?.scores?.[id-1])>0||(Number(results?.[id-1])||0)>=1||(Number(results?.[id])||0)>=1);
}
export function nextArcadeRace(id,results,arcade){
 const world=Math.floor(id/10),round=id%10;
 if(round===BOSS_ROUND)return bossBeaten(results,world)?(world===CAPTAINS.length-1?null:(world+1)*10):id;
 if(bossGate(results,arcade,world).open)return world*10+BOSS_ROUND;
 if(round<BOSS_ROUND-1)return id+1;
 // Points are missing: go back where there is most to gain.
 let best=world*10;for(let i=1;i<BOSS_ROUND;i++)if((arcade?.scores?.[world*10+i]??0)<(arcade?.scores?.[best]??0))best=world*10+i;
 return best;
}
