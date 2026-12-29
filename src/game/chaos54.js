import {clamp,mod} from '../core/math.js';
import {impactImpulse51} from '../physics/impact51.js';
import {absorbHit} from './powers53.js';

/** Race director. Each surprise is announced, can be answered by the driver
 * and treats every car alike. Seeded: the same race tells the same story. */
export const CHAOS=Object.freeze({first:[6,10],gentle:[14,20],gap:{rookie:[10,15],club:[6,11],pro:[5,9],hyper:[4,7]},
 surge:4.5,blackout:7,oil:9,blocks:7,blockHeight:3.4,chase:7.5,ballRadius:.33,rest63:4.5,hold63:3.5});
/** What suits the race of this moment; without a mood the bag stays the usual one. */
export const MOODS63=Object.freeze({
 piatta:['blocchi','blocchi','biglia','biglia','scossa','scossa','olio'],
 aiuto:['olio','olio','olio','scossa','scossa','blocchi'],
 lotta:['scossa','scossa','blackout','olio']
});
export const CHAOS_EVENTS=Object.freeze({
 scossa:{title:'SCOSSA ALLA PISTA',advice:'Tutti al massimo: attento alle curve',warning:1.3},
 blackout:{title:'BLACKOUT',advice:'Restano solo i fari',warning:.8},
 olio:{title:'MOTORE IN FUMO',advice:'Olio sulla sua corsia: cambia',warning:0},
 blocchi:{title:'PIOVONO BLOCCHI',advice:'Una corsia resta libera',warning:1.6},
 biglia:{title:'BIGLIA GIGANTE',advice:'È dietro di te: scappa!',warning:1.4}
});
const plain=p=>!p.loopMetric&&!p.stuntRoll&&!p.airGap&&!(p.fork?.offset>.01)&&Math.abs(p.bank||0)<.6;
/** A night race is moonlit: a blackout stays the only total darkness. */
export const NIGHT62=.7;
export class Chaos54{
 constructor(track,{enabled=false,seed=1,difficulty='club',gentle=false,storm=false,night=false,onEvent=()=>{}}={}){
  Object.assign(this,{track,enabled,onEvent});this.gap=CHAOS.gap[difficulty]??CHAOS.gap.club;if(gentle)this.gap=CHAOS.gentle;if(storm)this.gap=[2.2,4.5];this.night=night;
  let state=Math.imul((seed^0x54c4a05)>>>0,2654435761)>>>0;this.random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  this.active=null;this.gentle=gentle;this.mood63=null;this.quiet63=6;this.held63=false;this.dark=0;this.blocks=[];this.ball=null;this.last=null;this.serial=0;
  for(let i=0;i<4;i++)this.random();
  this.nextAt=(gentle?6:0)+CHAOS.first[0]+this.random()*(CHAOS.first[1]-CHAOS.first[0]);
 }
 // `lanes`: the event leaves another lane free, so there must be another lane.
 clear(from,length,lanes=false){
  const t=this.track,jump=t.jump,pit=t.pitLane;
  for(let d=0;d<=length;d+=.6){const s=mod(from+d,t.length),p=t.sample(s);if(!plain(p)||p.route&&(lanes||t.detour63?.speed)||jump&&s>jump.start-2&&s<jump.start+jump.length+2||pit&&s>pit.entry-1&&s<pit.exit+1)return false;}
  return true;
 }
 /** A driver in trouble sees the rain of blocks fall in front of the leader instead. */
 lead63(cars,player){
  if(this.mood63!=='aiuto')return player;
  const first=cars.filter(c=>c.ai&&c.state==='slotted'&&c.finishedAt==null).sort((a,b)=>b.distance-a.distance)[0];
  return first&&first.distance-player.distance>6?first:player;
 }
 choose(cars,player){
  const bag=(MOODS63[this.mood63]??['scossa','blackout','olio','olio','blocchi','blocchi','blocchi','biglia','biglia','biglia']).filter(k=>k!==this.last&&!(this.night&&k==='blackout'));
  for(let i=0;i<6;i++){const kind=bag[Math.floor(this.random()*bag.length)];if(this.begin(kind,cars,player))return kind;}
  return null;
 }
 begin(kind,cars,player){
  const t=this.track,time=this.time??0,rule=CHAOS_EVENTS[kind],event={kind,at:time+rule.warning,started:false,...rule};
  if(kind==='blocchi'){
   const front=this.lead63(cars,player);if(front===player&&this.mood63==='aiuto')return false;let from=null;for(let i=0;i<10&&from===null;i++){const ahead=Math.max(9,front.speed*3)+this.random()*7;if(this.clear(front.distance+ahead-1,3.5,true))from=mod(front.distance+ahead,t.length);}
   if(from===null)return false;
   event.from=from;event.free=Math.floor(this.random()*t.laneCount);
  }
  if(kind==='biglia'){
   if(player.state!=='slotted'||player.speed<1.5||!this.clear(player.distance-8,8+player.speed*CHAOS.chase))return false;
   event.distance=player.distance-7.5;
  }
  if(kind==='olio'){
   const car=cars.filter(c=>c.ai&&c.state==='slotted'&&c.finishedAt==null&&mod(c.distance-player.distance,t.length)<(this.mood63==='aiuto'?24:14)&&mod(c.distance-player.distance,t.length)>2.4).sort((a,b)=>a.distance-b.distance)[0];
   if(!car||!this.clear(car.distance-2.6,2.6,true))return false;event.car=car;
  }
  this.active=event;this.last=kind;this.serial++;this.onEvent({type:'chaos',phase:'warning',kind,title:rule.title,advice:rule.advice,car:event.car??player});return true;
 }
 start(event,cars){
  event.started=true;event.since=this.time;const t=this.track;
  if(event.kind==='scossa')for(const car of cars)if(car.state==='slotted'){car.boost=Math.max(car.boost??0,CHAOS.surge*.6);car.surge=CHAOS.surge;}
  if(event.kind==='olio'){
   const lane=event.car.lane,length=2.2,start=mod(event.car.distance-length-.35,t.length);
   if(start+length<t.length&&event.car.state==='slotted'){
    t.conditions=t.conditions.filter(z=>!z.temporary);
    const patch={type:'oil',label:'OLIO DI '+event.car.name.toUpperCase(),short:'Olio',grip:.46,color:'#48515c',start,length,lane,temporary:true,source:{kind:'vehicle',id:event.car.id,name:event.car.name}};
    t.activeSurface=patch;t.conditions.push(patch);event.car.smoking=CHAOS.oil;event.car.jam=Math.max(event.car.jam??0,1.1);
   }
  }
  if(event.kind==='blocchi'){
   let n=0;for(let row=0;row<3;row++)for(const lane of t.lanes){
    if(lane===event.free||this.random()<.28)continue;
    const p=t.sample(event.from+row*.95),off=t.laneOffset(lane)+(this.random()-.5)*.05,size=.075+this.random()*.035;
    this.blocks.push({id:n++,x:p.x+p.nx*off,y:p.y+p.ny*off,z:p.z+CHAOS.blockHeight+this.random()*1.6,floor:p.z+.077+size,vx:0,vy:0,vz:0,size,spin:(this.random()-.5)*9,turn:this.random()*6,color:Math.floor(this.random()*5),until:this.time+CHAOS.blocks+this.random(),hit:false,shower:this.serial});
   }
  }
  if(event.kind==='biglia'){this.ball={distance:event.distance,speed:0,until:this.time+CHAOS.chase,roll:0,pose:t.sample(event.distance)};}
  this.onEvent({type:'chaos',phase:'start',kind:event.kind,car:event.car??null});
 }
 strike(car,nx,ny,speed,physics,label){
  if(car.state!=='slotted'||car.finishedAt!=null||car.rejoinUntil>this.time||car.ghost>0||!plain(car.pose))return false;
  if(absorbHit(car)){car.rejoinUntil=this.time+.7;this.onEvent({type:'chaos-hit',car,saved:true,speed,label});return true;}
  const vx=car.pose.tx*car.speed,vy=car.pose.ty*car.speed;physics.derail(car,car.pose);
  impactImpulse51(car,{nx,ny,speed:Math.max(1.6,speed),vx:vx*.7+nx*speed*.35,vy:vy*.7+ny*speed*.35});
  // A block or a marble throws the car, it does not just stop it.
  car.crash.vz=Math.max(car.crash.vz,Math.min(3.1,1.5+speed*.36));
  this.onEvent({type:'chaos-hit',car,saved:false,speed,label});this.onEvent({type:'derail',car});return true;
 }
 update(dt,time,cars,player,physics,on=true){
  this.time=time;for(const car of cars){if(car.surge>0)car.surge=Math.max(0,car.surge-dt);if(car.smoking>0)car.smoking=Math.max(0,car.smoking-dt);}
  if(!this.enabled||!on){this.dark=this.night&&on?NIGHT62:0;return;}
  // The race director may bring a surprise forward in a dull race, or hold one
  // while two cars are already fighting. The warning before it never changes.
  if(!this.active&&!this.gentle){
   if(this.mood63==='piatta'||this.mood63==='aiuto')this.nextAt=Math.min(this.nextAt,Math.max(time,this.quiet63+CHAOS.rest63));
   else if(this.mood63==='lotta'&&time>=this.nextAt&&!this.held63){this.held63=true;this.nextAt=time+CHAOS.hold63;}
  }
  if(!this.active&&time>=this.nextAt&&!this.choose(cars,player))this.nextAt=time+1.5;
  const event=this.active;
  if(event&&!event.started&&time>=event.at)this.start(event,cars);
  const lasting={scossa:CHAOS.surge,blackout:CHAOS.blackout,olio:3,blocchi:CHAOS.blocks+1,biglia:CHAOS.chase+.8}[event?.kind];
  if(event?.started&&time-event.since>lasting){this.active=null;this.quiet63=time;this.held63=false;this.nextAt=time+this.gap[0]+this.random()*(this.gap[1]-this.gap[0]);this.onEvent({type:'chaos',phase:'end',kind:event.kind});}
  const dark=event?.kind==='blackout'&&event.started?1:this.night?NIGHT62:0;this.dark+=clamp(dark-this.dark,-dt*1.6,dt*7);
  this.moveBlocks(dt,cars,physics);this.moveBall(dt,cars,player,physics);
 }
 moveBlocks(dt,cars,physics){
  if(!this.blocks.length)return;
  for(const b of this.blocks){
   const falling=b.z>b.floor+.01;b.vz-=9.81*dt;b.z+=b.vz*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt;
   if(b.z<=b.floor){const v=-b.vz;b.z=b.floor;b.vz=v>.7?v*.34:0;b.vx*=.72;b.vy*=.72;b.spin*=.55;if(v>1.2&&falling)this.onEvent({type:'thud',x:b.x,y:b.y,z:b.z,speed:v});}
   if(b.hit)continue;
   for(const car of cars){
    const p=car.pose;if(car.state!=='slotted'||Math.abs(b.z-(p.z+.138))>.061+b.size)continue;
    const dx=b.x-p.x,dy=b.y-p.y,along=dx*p.tx+dy*p.ty,side=dy*p.tx-dx*p.ty;
    if(Math.abs(along)>.145+b.size+car.speed*dt||Math.abs(side)>.074+b.size)continue;
    const speed=Math.max(car.speed,-b.vz*.5);b.hit=true;b.vx=p.tx*speed*.9-p.ty*(side>=0?1:-1)*.8;b.vy=p.ty*speed*.9+p.tx*(side>=0?1:-1)*.8;b.vz=1.1+speed*.25;b.spin=8;
    if(car.speed>2.3||b.vz<-2)this.strike(car,-p.tx,-p.ty,speed,physics,'BLOCCO');
    else{car.speed*=.6;car.driftAngle=clamp(car.driftAngle+(side>=0?-.2:.2),-.5,.5);this.onEvent({type:'thud',x:b.x,y:b.y,z:b.z,speed});}
    break;
   }
  }
  this.blocks=this.track.blocks63=this.blocks.filter(b=>this.time<b.until);
 }
 moveBall(dt,cars,player,physics){
  const b=this.ball;if(!b)return;
  // It follows the driver's own speed from behind: hesitate and it arrives.
  const wanted=clamp(player.state==='slotted'?player.speed*.94+.35:2.2,2.2,4.6);b.speed+=(wanted-b.speed)*Math.min(1,dt*1.8);
  const before=b.distance;b.distance+=b.speed*dt;b.roll+=b.speed*dt/CHAOS.ballRadius;b.pose=this.track.sample(b.distance);
  if(this.time>b.until||!plain(b.pose)){this.ball=null;this.onEvent({type:'chaos-ball-end',x:b.pose.x,y:b.pose.y,z:b.pose.z});return;}
  for(const car of cars){
   if(car.state!=='slotted')continue;const gap=mod(car.distance-before,this.track.length),closing=b.speed-car.speed;
   if(gap<CHAOS.ballRadius+.13+b.speed*dt&&closing>-.2)this.strike(car,b.pose.tx+b.pose.nx*(this.random()-.5),b.pose.ty+b.pose.ny*(this.random()-.5),Math.max(2.4,b.speed),physics,'BIGLIA');
  }
 }
 /** Side knocks shake both cars; pushing a rival out is worth energy. */
 contact(e){
  if(!this.enabled)return;
  for(const [car,sign] of [[e.car,1],[e.other,-1]])if(car.state==='slotted'){car.driftAngle=clamp(car.driftAngle+sign*Math.min(.24,.06+e.speed*.09),-.55,.55);car.instability=Math.min(.75,car.instability+Math.min(.3,e.speed*.12));}
 }
}
