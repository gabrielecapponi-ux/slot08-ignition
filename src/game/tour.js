import {CAREER_WORLDS,CAREER_COURSES} from '../track/career50.js';
import {arcadeWorld,nextArcadeRace} from './arcade53.js';
import {campaignFirstClearBonus} from './campaign-development.js';
export {legacyOpenWorld} from './legacy-tour49.js';
export const WORLDS=CAREER_WORLDS.map(w=>[w.name,Array(10).fill(0)]);
export const STAR_GATE=18;
export const COURSE_GATE=6;
export const COURSE_STARS=2;
export const FLEET=[
 // Existing chassis IDs are stable across saved garages.
 {name:'GT-08 Club',world:0,speed:1,drive:1,grip:1,type:'Coupé GT'},
 {name:'RS Touring',world:1,speed:1.09,drive:1.07,grip:1.02,type:'Turismo da circuito'},
 {name:'LM Prototipo',world:4,speed:1.18,drive:1.14,grip:1.04,type:'Sport prototipo'},
 {name:'Rally GT',world:2,speed:1.115,drive:1.095,grip:1.045,type:'Sportiva da rally'},
 {name:'Berlinetta S',world:6,speed:1.22,drive:1.19,grip:.975,type:'Berlinetta sportiva'},
 {name:'Endurance GT',world:3,speed:1.13,drive:1.10,grip:1.03,type:'Gran turismo endurance'},
 {name:'Targa R',world:5,speed:1.19,drive:1.17,grip:1.015,type:'Sport aperta'},
 {name:'Gruppo C 88',world:7,speed:1.24,drive:1.20,grip:1.05,type:'Prototipo a coda lunga'},
 {name:'Hypercar 09',world:7,speed:1.30,drive:1.23,grip:1.07,type:'Hypercar da competizione'}
];
export const raceId=(world,round)=>world*10+round;
export const MEETINGS=CAREER_COURSES.map(c=>({...c,career:c.id,level:0,difficulty:'club',rank:3,worldCount:CAREER_WORLDS.length,bonus:campaignFirstClearBonus(c.world,c.round)}));
const earnedStars=(results,id)=>Math.max(0,Math.min(3,Math.floor(Number(results?.[id])||0)));
export function worldStars(results,world){return WORLDS[world][1].reduce((sum,_,i)=>sum+earnedStars(results,raceId(world,i)),0);}
export function worldProgress(results,world){
 const stars=worldStars(results,world),completed=WORLDS[world][1].filter((_,i)=>earnedStars(results,raceId(world,i))>=COURSE_STARS).length;
 return {stars,completed,eligible:stars>=STAR_GATE&&completed>=COURSE_GATE,missingStars:Math.max(0,STAR_GATE-stars),missingCourses:Math.max(0,COURSE_GATE-completed)};
}
export function openWorld(results,arcade){
 if(arcade)return arcadeWorld(results,arcade);
 let w=0;
 while(w<WORLDS.length-1 && worldProgress(results,w).eligible)w++;
 return w;
}

export function nextCampaignRace(round, results, arcade) {
 if(arcade&&MEETINGS[round])return nextArcadeRace(round,results,arcade);
 const meeting = MEETINGS[round];
 if (!meeting || earnedStars(results,round) < COURSE_STARS) return round;
 if(meeting.round<9)return raceId(meeting.world,meeting.round+1);
 if(meeting.world===WORLDS.length-1)return null;
 if(worldProgress(results,meeting.world).eligible)return raceId(meeting.world+1,0);
 const ids=WORLDS[meeting.world][1].map((_,i)=>raceId(meeting.world,i));
 return ids.reduce((a,b)=>(results[a]||0)<=(results[b]||0)?a:b);
}
