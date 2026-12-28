import {CAPTAINS} from './story53.js';
import {upgradeStage51,UPGRADE_STAGES51} from './upgrade-stages51.js';
import {carSetup} from './setup.js';

/* The ladder. Each world is a racing category: its cars, the player's included,
 * share the same base. Parts add a small, equal step on top, so a purchase is
 * worth a place or two and the driving is worth the rest. */
export const PART_KEYS62=Object.freeze(['motor','grip','brake','brush','gearing','diffuser']);
const SHARE={motor:1,grip:1,brake:1,brush:.52,gearing:.68,diffuser:.58};
/** Physical levels added by one stage of each part. */
export const STEP62=Object.freeze({motor:.5,grip:.8,brake:.9,brush:.9,gearing:.8,diffuser:1});
/** How much of a chassis' advantage survives the category rules. */
export const CHASSIS62=.3;
export const categoryStage=world=>Math.min(6,Math.max(0,world)+1);
export const categoryBase=(world,round=0)=>world*1.65+round*.13;
/** Rivals arrive with the parts a steady player would own by then. */
export const rivalStage=(world,round=0)=>Math.min(6,world*.74+round*.09);
/** Stage of a part once the category limit is applied. */
export const legalStage=(level,world)=>Math.min(categoryStage(world),upgradeStage51(level));

export function careerLevels62(stages,world,round=0){
 const base=categoryBase(world,round),out={};
 for(const key of PART_KEYS62)out[key]=base*SHARE[key]+STEP62[key]*(stages[key]||0);
 return out;
}
export const playerStages62=(upgrades,world)=>Object.fromEntries(PART_KEYS62.map(k=>[k,legalStage(upgrades?.[k]||0,world)]));
export function rivalStages62(meeting,index=0,rating=0,difficulty='club'){
 const base=rivalStage(meeting.world,meeting.round)+Math.max(-1,Math.min(2,Number(rating)||0))*.4+(difficulty==='hyper'?1:difficulty==='pro'?.4:0);
 // Everyone has a strong point: the same total, spent differently.
 return Object.fromEntries(PART_KEYS62.map((k,i)=>[k,Math.max(0,Math.min(6.5,base+(i===index%6?.8:i===(index+3)%6?-.8:0)))]));
}
/** One number for the garage, the grid and the podium. */
export function strength62(stages,world,round=0,chassis=1){
 const total=PART_KEYS62.reduce((n,k)=>n+(stages[k]||0),0);
 return Math.round(100+world*50+round*3+total*4+(chassis-1)*CHASSIS62*300);
}
export const classSpec62=spec=>({speed:1+(spec.speed-1)*CHASSIS62,drive:1+(spec.drive-1)*CHASSIS62,grip:1+(spec.grip-1)*CHASSIS62});

/** Six of the ten races put a part at stake, carried by a named rival. */
const STAKES=Object.freeze({1:'grip',2:'motor',3:'brake',5:'gearing',6:'brush',7:'diffuser'});
const CARRIERS=['Volt','Nitro','Kiro','Apex','Vega','Nyx','Sol'];
export function stake62(meeting){
 const key=STAKES[meeting?.round];if(!key)return null;
 const captain=CAPTAINS[meeting.world].name,list=CARRIERS.filter(n=>n!==captain);
 return Object.freeze({key,rival:list[(meeting.world*2+meeting.round)%list.length],stage:categoryStage(meeting.world)});
}
/** Real change of a part inside the present category, for the garage. */
export function partGain62(key,upgrades,world){
 const now=playerStages62(upgrades,world),limit=categoryStage(world),field={motor:'motorForce',grip:'gripForce',brake:'engineBrake',brush:'motorForce',gearing:'maxSpeed',diffuser:'aerodynamicDrag'}[key];
 const a=carSetup('club',careerLevels62(now,world)),b=carSetup('club',careerLevels62({...now,[key]:Math.min(6,now[key]+1)},world));
 return {stage:now[key],limit,locked:now[key]>=limit&&limit<6,gain:(b[field]/a[field]-1)*100,level:UPGRADE_STAGES51[Math.min(6,now[key]+1)]};
}
