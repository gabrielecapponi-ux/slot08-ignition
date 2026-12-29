import {RaceSession} from '../../src/game/session.js';
import {Profile} from '../../src/game/profile.js';
import {Person63,garage63} from './player63.js';

const dice=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
const SHOP={principiante:.55,medio:.8,bravo:1};
/** One career race exactly as the game runs it, without a screen. */
export function grid63(id,{kind='medio',seed=1,difficulty='club',profile=new Profile(null),director=true,upgrades}={}){
 const g=new RaceSession({seed:seed*97+id,chance:seed*31+id,hazards:true,surfaceRandom:dice(seed*13+id)});g.difficulty=difficulty;
 g.rivalRating=profile.data.rivalRating;
 Object.defineProperty(g,'arcadeKit',{get:()=>profile.arcadeKit});Object.defineProperty(g,'memory63',{get:()=>profile.data.director63});
 g.clubRound=id;g.upgrades=upgrades??garage63({world:Math.floor(id/10),round:id%10},SHOP[kind]);g.reset('campaign');
 if(!director)g.director63.enabled=false;
 return g;
}
export function race63(id,options={}){
 const {kind='medio',seed=1,limit=420,each}=options,g=grid63(id,options),me=new Person63(g.track,kind,seed*7+id),events=[],old=g.onEvent,dt=1/60;
 g.onEvent=e=>{events.push({...e,at:g.elapsed});old(e);};g.start();
 let t=0;while(g.status!=='finished'&&t<limit){g.update(dt,me.input(g,dt));t+=dt;each?.(g,dt);}
 const p=g.player,rivals=g.cars.filter(c=>c.ai&&c.eliminatedAt==null),best=rivals.sort((a,b)=>(a.finishedAt??1e9)-(b.finishedAt??1e9)||b.distance-a.distance)[0],pace=g.track.length*3/Math.max(30,p.finishedAt??g.elapsed);
 const gap=!best?0:best.finishedAt!=null?best.finishedAt-(p.finishedAt??g.elapsed):(p.distance-best.distance)/pace;
 return {g,events,rank:g.standings().indexOf(p)+1,gap,finished:g.status==='finished',time:g.elapsed};
}
export const mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
