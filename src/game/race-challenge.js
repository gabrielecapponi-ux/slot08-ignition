import {RACE} from '../core/config.js';
import {LEVELS} from '../track/catalog.js';
import {PLAYGROUNDS} from '../track/playgrounds.js';
import {MEETINGS} from './tour.js';
import {ABSURD} from '../track/absurd53.js';

export const CHALLENGE_REWARD=40;
const MODES=new Set(['campaign','grandprix','race','masone','riviera','playground']);
const RULES=Object.freeze({
 lap:Object.freeze({kind:'lap',counter:'cleanLaps',target:1,label:'Completa un giro pulito',hint:'Un giro intero senza uscite né contatti.'}),
 pass:Object.freeze({kind:'pass',counter:'passes',target:1,label:'Completa un sorpasso pulito',hint:'Supera un rivale in movimento e staccalo senza contatti.'}),
 drift:Object.freeze({kind:'drift',counter:'drifts',target:2,label:'Riprendi due derapate',hint:'Dosa il gas in curva e riallinea la coda senza uscire.'})
});
const KINDS=['lap','pass','drift'];
const WORLD_KINDS={playroom:'lap',garden:'pass',seaside:'drift',orbital:'lap',underwater:'drift',arcade:'pass',paddock:'lap',galleon:'drift'};
const KEYS=new Set([
 ...MEETINGS.map((_,i)=>'career50:'+i),...Array.from({length:100},(_,i)=>'c:'+i),...LEVELS.map((_,i)=>'f:'+i),
 ...PLAYGROUNDS.map(world=>'p:'+world.id),...ABSURD.map(course=>'p:'+course.id),'s:masone','s:riviera'
]);
export const isChallengeKey=key=>typeof key==='string'&&KEYS.has(key);
export function sanitizeChallengeClaims(raw){
 const claims={};
 if(raw&&typeof raw==='object')for(const key of KEYS)if(raw[key]===true)claims[key]=true;
 return claims;
}
/** Identity belongs to the circuit: changing rules, hardware or retry seed
 * cannot reroll the objective or mint another first-clear reward. */
export function raceChallengeSpec(track,mode){
 if(!MODES.has(mode)||!track)return null;
 let key,kind;
 if(track.career){key='career50:'+track.career.id;kind=KINDS[track.career.round%3];}
 else if(track.playground?.id){key='p:'+track.playground.id;kind=track.playground.challenge??WORLD_KINDS[track.playground.id];}
 else if(mode==='masone'||mode==='riviera'){key='s:'+mode;kind=mode==='masone'?'lap':'drift';}
 else if(Number.isInteger(track.variant)&&track.variant>=0){key='c:'+track.variant;kind=KINDS[track.variant%3];}
 else if(Number.isInteger(track.index)){key='f:'+track.index;kind=KINDS[track.index%3];}
 if(!isChallengeKey(key)||!RULES[kind])return null;
 return Object.freeze({key,...RULES[kind],reward:CHALLENGE_REWARD});
}

/** A bounded observer of already validated SkillRun actions; never writes cars. */
export class RaceChallenge{
 constructor(track,{mode='race'}={}){
  const spec=raceChallengeSpec(track,mode);this.enabled=!!spec;
  if(spec)Object.assign(this,spec);
  else{this.key=null;this.kind=null;this.label='';this.hint='';this.target=0;this.reward=0;}
  this.progress=0;this.complete=false;this.result=null;
 }
 update(skill,active=true){
  if(!this.enabled||this.result||!active||!skill?.enabled)return;
  const wasComplete=this.complete,observed=skill[this.counter];
  if(Number.isFinite(observed))this.progress=Math.max(this.progress,Math.min(this.target,Math.max(0,Math.floor(observed))));
  this.complete=this.progress>=this.target;
  return !wasComplete&&this.complete;
 }
 finish(player){
  if(this.result)return this.result;
  const finished=this.enabled&&Number.isFinite(player?.finishedAt)&&player.finishedAt>=0&&player.laps>=RACE.laps;
  const result={key:this.key,kind:this.kind,label:this.label,target:this.target,progress:this.progress,complete:this.complete,
   credits:finished&&this.complete?this.reward:0};
  if(finished)this.result=Object.freeze(result);
  return result;
 }
}
