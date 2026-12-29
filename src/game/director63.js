import {clamp} from '../core/math.js';
import {RACE} from '../core/config.js';
import {roadShape63,roadTime63} from '../ai/ideal63.js';

/* The race director. It compares the player with the ideal time of his own car,
 * then asks every rival for the pace that brings him to the flag at a chosen
 * distance: one to chase, one alongside, others who press. It writes only the
 * driving choices of AIDriver - pace, reactions, slips, will to defend. It never
 * touches grip, power, speed or position, and in the last stretch it lets go. */
export const DIRECTOR63=Object.freeze({
 every:.5,free:.82,slew:.014,
 // Seconds at the flag for a fair driver: positive is ahead of the player.
 roles:[1.6,.4,-.7,-2.1,-3.8,-5.7,-7.8],
 shift:{rookie:-1.9,club:0,pro:1.3,hyper:2.6},
 // Pace a rival may be asked for. The bands keep the difficulties in order.
 pace:{rookie:[.46,.90],club:[.54,1.055],pro:[.68,1.075],hyper:[.80,1.095]},
 defend:{rookie:0,club:.25,pro:.5,hyper:.7},
 skill:.84,real:1.085,learn:16,flat:5
});
const GRID=[.46,.56,.68,.80,.92,1.04,1.12];
/** Slow hands are slow on the straights too. */
export const cruise63=pace=>clamp(1-(.88-pace)*.5,.79,1);
export const CAUSES63=Object.freeze({
 turbo:{memory:'il tuo turbo',answer:'stavolta tiene il suo per risponderti'},
 scia:{memory:'la tua scia',answer:'stavolta cambia corsia per spezzarla'},
 scambio:{memory:'il tuo sorpasso allo scambio',answer:'stavolta chiude quella corsia'},
 curva:{memory:'il tuo sorpasso in curva',answer:'stavolta frena più tardi'}
});
const near=(a,b,t)=>a+(b-a)*t;
function paceFor(times,wanted){
 // Times fall as pace grows: walk the table once.
 if(wanted>=times[0])return GRID[0];
 for(let i=1;i<GRID.length;i++)if(wanted>=times[i])return near(GRID[i-1],GRID[i],(times[i-1]-wanted)/Math.max(1e-6,times[i-1]-times[i]));
 return GRID.at(-1);
}
export class Director63{
 constructor(session){
  this.session=session;this.memory=cleanMemory63(session.memory63);this.ready=false;this.next=0;this.rivals=[];this.note=null;this.mood=null;this.dull=0;this.trouble=0;
  const s=session;this.enabled=s.drivers.size>0&&!s.isLocal&&!!s.meeting&&s.mode==='campaign';
  if(this.enabled)this.remind();
 }
 /** Rivals beaten in a known way come back prepared for it. */
 remind(){
  const s=this.session,foes=this.memory?.foes??{};let loudest=null;
  for(const car of s.cars){
   const known=car.ai&&foes[car.name];if(!known)continue;
   const [cause,times]=known,driver=s.drivers.get(car.id);if(!driver)continue;
   driver.grudge63={[cause]:true};car.wary63=cause==='turbo';
   if(!loudest||times>loudest.times)loudest={name:car.name,cause,times};
  }
  if(loudest){const c=CAUSES63[loudest.cause];this.note={...loudest,text:`${loudest.name.toUpperCase()} RICORDA ${c.memory.toUpperCase()}`,answer:c.answer};}
 }
 /** Once, at the lights: how long this lap takes to each car and to each pace. */
 prepare(){
  if(this.ready||!this.enabled)return;this.ready=true;
  const s=this.session,me=s.player,shape=roadShape63(s.track,{step:.34}),lap=(car,pace,cruise=1)=>roadTime63(shape,car.setup,car.maxGrip,pace,{cruise});
  this.lap=lap(me,1);this.total=RACE.laps*s.track.length;
  const bots=s.cars.filter(c=>c.ai&&s.drivers.has(c.id));if(!bots.length){this.enabled=false;return;}
  const first=bots[0],table=GRID.map(p=>lap(first,p,cruise63(p))),middle=lap(first,.92,cruise63(.92));
  const strength=c=>s.drivers.get(c.id).pace+(s.boss||c.name===s.stake?.rival?.02:0);
  const order=[...bots].sort((a,b)=>strength(b)-strength(a)||a.id.localeCompare(b.id));
  const skill=this.memory?.skill??DIRECTOR63.skill,base=lap(me,.92),roles=DIRECTOR63.roles;
  let field=0;
  this.rivals=order.map((car,i)=>{
   const driver=s.drivers.get(car.id),own=lap(car,.92,cruise63(.92));field+=own;
   return {car,driver,name:car.name,role:i===0?'lepre':i===1?'pari':i<4?'cacciatore':'gruppo',goal:bots.length===1?.3:roles[Math.min(i,roles.length-1)],
    times:table.map(t=>t*own/middle*DIRECTOR63.real),base:driver.pace-(s.boss?s.boss.rage[0]-(s.boss.rage[0]+s.boss.rage[1]+s.boss.rage[2])/3:0),
    start:(car.distance-me.distance)/s.track.length*this.lap/skill,ahead:car.distance>me.distance,pace:null,cause:null};
  });
  // Better parts than theirs, or a better hand than usual, still pay at the flag.
  const parts=clamp((field/order.length-base)*RACE.laps*.62,-4,4),hand=clamp((skill-DIRECTOR63.skill)*7,-1.1,1.1);
  this.shift=(DIRECTOR63.shift[s.difficulty]??0)-parts-hand+(this.memory?.edge??0);
  this.skill=skill;this.from=me.distance;this.steer(0,true);
 }
 estimate(elapsed,progress){
  // The first metres include the standing start: the estimate takes over slowly.
  const seen=progress>.03?clamp(progress*RACE.laps*this.lap/Math.max(1,elapsed-1),.35,1.15):this.skill;
  return this.eff=near(seen,this.skill,DIRECTOR63.learn/(DIRECTOR63.learn+elapsed));
 }
 steer(elapsed,sudden=false){
  const s=this.session,me=s.player,D=DIRECTOR63,progress=clamp((me.distance-this.from)/this.total,0,1),eff=this.estimate(elapsed,progress);
  if(!sudden&&progress>D.free)return;
  const lap=this.lap/eff,speed=s.track.length/lap,rest=(1-progress)*RACE.laps*lap,[low,high]=D.pace[s.difficulty]??D.pace.club;
  const form=clamp((eff/this.skill-1)*10,-.7,1.2),horizon=clamp(rest,11,26);
  for(const r of this.rivals){
   if(r.car.finishedAt!=null||r.car.eliminatedAt!=null)continue;
   const gap=(r.car.distance-me.distance)/speed,then=clamp(progress+horizon/(RACE.laps*lap),0,1);
   const goal=near(r.start,r.goal+this.shift-form,then*(1.35-.35*then));
   const miss=clamp(goal-gap,-6,5),wanted=clamp(paceFor(r.times,lap/(1+miss/horizon)),low,high);
   if(r.pace===null||sudden)r.pace=wanted;else r.pace+=clamp(wanted-r.pace,-D.slew*D.every,D.slew*D.every);
   const strain=clamp((r.pace-.80)/.24,0,1);
   r.driver.direct63={trim:r.pace-r.base,cruise:cruise63(r.pace),error:near(1.55,.7,strain),reaction:near(1.3,.88,strain),defend:D.defend[s.difficulty]*near(.6,1.2,strain)};
  }
 }
 /** Which way he went by: the last thing the player used, in order of merit. */
 cause(me,elapsed){
  if(me.boost>0||elapsed-(this.boostAt??-9)<1.2)return 'turbo';
  if(elapsed-(this.towAt??-9)<1.6||me.turbo>0)return 'scia';
  if(elapsed-(this.moveAt??-9)<1.8)return 'scambio';
  return Math.abs(me.pose?.curvature??0)>.13?'curva':null;
 }
 watch(elapsed){
  const s=this.session,me=s.player;if(me.state!=='slotted')return;
  if(me.boost>0)this.boostAt=elapsed;if((me.draft??0)>.45)this.towAt=elapsed;if(me.change)this.moveAt=elapsed;
  for(const r of this.rivals){
   const c=r.car,gap=c.distance-me.distance;
   if(r.ahead&&gap<-.3){r.ahead=false;r.cause=c.state==='slotted'?this.cause(me,elapsed):null;}
   else if(!r.ahead&&gap>.3)r.ahead=true;
  }
 }
 update(dt){
  const s=this.session;if(!this.enabled||s.phase!=='race'||s.tutorial){if(s.chaos)s.chaos.mood63=null;return;}
  if(!this.ready)this.prepare();if(!this.enabled)return;
  this.watch(s.elapsed);this.next-=dt;if(this.next>0)return;this.next=DIRECTOR63.every;
  this.steer(s.elapsed);this.judge();
 }
 /** Is it dull, tight, or going badly? The surprises follow from this. */
 judge(){
  const s=this.session,me=s.player,D=DIRECTOR63,speed=s.track.length*(this.eff??this.skill)/this.lap;let nearest=9,lead=-9;
  for(const r of this.rivals)if(r.car.finishedAt==null&&r.car.eliminatedAt==null){const gap=(r.car.distance-me.distance)/speed;nearest=Math.min(nearest,Math.abs(gap));lead=Math.max(lead,gap);}
  if(me.state==='derailed')this.trouble=10;else this.trouble=Math.max(0,this.trouble-D.every);
  this.dull=nearest>1.3?this.dull+D.every:Math.max(0,this.dull-2*D.every);this.lead=lead;this.nearest=nearest;
  const late=(me.distance-this.from)/this.total>.93;
  this.mood=late?null:nearest<.4&&this.trouble===0&&lead<2.5?'lotta':lead>3.2&&nearest>.5||this.trouble>0&&lead>2?'aiuto':this.dull>=D.flat?'piatta':null;
  if(s.chaos)s.chaos.mood63=this.mood;
 }
 /** What stays after the flag: a few numbers and who was passed, and how. */
 remember(old=this.memory){
  const s=this.session,me=s.player;if(!this.enabled||!this.ready||s.phase!=='race'||s.status!=='finished')return null;
  const memory=cleanMemory63(old)??{skill:DIRECTOR63.skill,races:0,edge:0,foes:{}},progress=clamp((me.distance-this.from)/this.total,.05,1);
  const seen=clamp(progress*RACE.laps*this.lap/Math.max(5,(me.finishedAt??s.elapsed)-1),.4,1.15);
  memory.skill=round(near(memory.skill,seen,memory.races?.35:.7));memory.races=Math.min(999,memory.races+1);
  const rank=s.standings().indexOf(me)+1,strong=s.cars.length<3?rank===1:rank<=2;
  memory.edge=round(clamp(memory.edge*.85+(rank===1?.55:strong?.15:rank>=5||s.cars.length<3?-.55:0),-2.2,2.2));
  for(const r of this.rivals){
   const beat=r.car.finishedAt!=null&&me.finishedAt!=null?r.car.finishedAt<me.finishedAt:r.car.distance>me.distance;
   if(beat)delete memory.foes[r.name];
   else if(r.cause)memory.foes[r.name]=[r.cause,memory.foes[r.name]?.[0]===r.cause?Math.min(9,memory.foes[r.name][1]+1):1];
  }
  return memory;
 }
}
const round=v=>Math.round(v*1000)/1000;
/** Old saves have no such field, and a broken one is simply forgotten. */
export function cleanMemory63(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isFinite(value.skill))return undefined;
 const foes={};
 for(const [name,row] of Object.entries(value.foes??{}).slice(0,24))if(/^[\p{L} .'-]{2,18}$/u.test(name)&&Array.isArray(row)&&Object.hasOwn(CAUSES63,row[0]))foes[name]=[row[0],clamp(Math.floor(Number(row[1])||1),1,9)];
 return {skill:clamp(value.skill,.4,1.15),races:clamp(Math.floor(Number(value.races)||0),0,999),edge:clamp(Number(value.edge)||0,-2.2,2.2),foes};
}
