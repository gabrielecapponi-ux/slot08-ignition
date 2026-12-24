// A small race score. It observes normal physics and never modifies a car.
export const SKILL_RULES=Object.freeze({chainSeconds:12,maxChain:5,maxCredits:60,pointsPerCredit:5,
 passPoints:20,driftPoints:10,lapPoints:30,stuntPoints:Object.freeze({loop:15,roll:12,jump:10}),driftsPerLap:3,driftSeconds:.35,recoverySeconds:.25,passSettleSeconds:.45});
const finite=value=>Number.isFinite(value)?value:0;
const STUNT_NAME={loop:'GIRO DELLA MORTE',roll:'AVVITAMENTO',jump:'VOLO'};
const TIMES={2:' DOPPIO',3:' TRIPLO'};
export class SkillRun{
 constructor(track,{enabled=true,onEvent=()=>{}}={}){
  this.track=track;this.enabled=enabled;this.onEvent=onEvent;this.points=0;this.chain=0;this.bestChain=0;
  this.passes=0;this.drifts=0;this.cleanLaps=0;this.last=null;this.lastAward=-Infinity;this.rivals=new Map();
  this.stunts=0;this.lapStunts=new Set();
  this.lapDrifts=0;this.driftSections=new Set();this.lapDirty=false;this.lastLap=0;this.lastCrashes=0;this.lastContact=0;
  this.lastTime=null;this.lastDistance=null;this.lastState=null;this.clearDrift();this.result=null;
 }
 get credits(){return Math.min(SKILL_RULES.maxCredits,Math.floor(this.points/SKILL_RULES.pointsPerCredit));}
 clearDrift(){this.driftTime=0;this.driftDistance=0;this.recovered=0;this.driftSection=null;}
 breakChain(){this.chain=0;this.clearDrift();for(const rival of this.rivals.values()){rival.armed=false;rival.settled=0;}}
 award(kind,label,base,elapsed){
  this.chain=elapsed-this.lastAward<=SKILL_RULES.chainSeconds?Math.min(SKILL_RULES.maxChain,this.chain+1):1;
  this.lastAward=elapsed;this.bestChain=Math.max(this.bestChain,this.chain);
  const points=Math.round(base*(1+.25*(this.chain-1)));this.points+=points;
  this.last={type:'skill',kind,label,chain:this.chain,points,total:this.points,credits:this.credits,time:elapsed};
  this.onEvent(this.last);
 }
 update(dt,{player,cars=[],elapsed,active=true}){
  if(!this.enabled||this.result||!active||!player||!Number.isFinite(elapsed)||!Number.isFinite(dt)||dt<=0)return;
  if(this.lastTime===null){
   this.lastTime=elapsed;this.lastDistance=player.distance;this.lastState=player.state;
   this.lastLap=player.laps||0;this.lastCrashes=player.crashes||0;this.lastContact=player.contactUntil||0;
   // Contacts resolve before this observer, including the very first race tick.
   this.lapDirty=this.lastCrashes>0||this.lastContact>elapsed;
  }
  const step=Math.max(0,elapsed-this.lastTime),travel=player.distance-this.lastDistance;
  if(elapsed<this.lastTime||travel<-.4||travel>Math.max(.5,finite(player.speed)*step*2+.1)){
   this.breakChain();this.lapDirty=true;
  }
  if(elapsed-this.lastAward>SKILL_RULES.chainSeconds)this.chain=0;
  const crashed=(player.crashes||0)>this.lastCrashes,contact=(player.contactUntil||0)>this.lastContact;
  if(crashed||contact||player.state!=='slotted'){
   this.breakChain();this.lapDirty=true;
  }
  const valid=step>0&&!crashed&&!contact&&player.state==='slotted'&&this.lastState==='slotted'
    &&!(player.rejoinUntil>elapsed)&&travel>=0&&travel<=Math.max(.5,finite(player.speed)*step*2+.1);
  if(valid){
   this.checkPasses(player,cars,elapsed,step);
   this.checkDrift(player,travel,elapsed,step);
  }
  const lap=player.laps||0;
  if(lap>this.lastLap){
   // Only observed full laps count. A jump across several lap numbers is not a lap.
   if(lap===this.lastLap+1&&!this.lapDirty){this.cleanLaps++;this.award('lap','GIRO PULITO',SKILL_RULES.lapPoints,elapsed);}
   this.lapDirty=false;this.lastLap=lap;this.lapDrifts=0;this.lapStunts.clear();this.driftSections.clear();this.clearDrift();
  }
  this.lastCrashes=player.crashes||0;this.lastContact=player.contactUntil||0;
  this.lastTime=elapsed;this.lastDistance=player.distance;this.lastState=player.state;
 }
 /** Called when the car leaves a stunt section on its wheels; each section
  * pays once per lap, so shuttling back and forth earns nothing. */
 clearStunt(zone,elapsed){
  if(!this.enabled||this.result||this.lapStunts.has(zone))return;
  const base=SKILL_RULES.stuntPoints[zone.kind];if(!base)return;
  this.lapStunts.add(zone);this.stunts++;
  const n=zone.kind==='loop'?zone.count||1:zone.kind==='roll'?zone.turns||1:1;
  this.award('stunt',zone.hold?'A TESTA IN GIÙ':STUNT_NAME[zone.kind]+(TIMES[n]??(n>3?' ×'+n:'')),base*Math.min(n,4),elapsed);
 }
 checkPasses(player,cars,elapsed,dt){
  for(const other of cars){
   if(other===player)continue;
   let rival=this.rivals.get(other.id);
   if(!rival){rival={armed:false,settled:0,credited:false,lastDistance:other.distance};this.rivals.set(other.id,rival);}
   const gap=other.distance-player.distance,otherTravel=other.distance-rival.lastDistance;rival.lastDistance=other.distance;
   if(rival.credited)continue;
   const safe=elapsed>=3&&other.state==='slotted'&&other.finishedAt==null&&other.eliminatedAt==null
     &&!(other.rejoinUntil>elapsed)&&other.speed>.8&&player.speed>1
     &&otherTravel>=-.05&&otherTravel<=Math.max(.5,other.speed*dt*2+.1)
     &&!(other.contactUntil>elapsed)&&!(player.contactUntil>elapsed)&&player.instability<.65;
   if(!safe){rival.armed=false;rival.settled=0;continue;}
   if(gap>.45&&gap<3){rival.armed=true;rival.settled=0;}
   else if(rival.armed&&gap<-.45&&gap>-3){
    rival.settled+=dt;
    if(rival.settled+1e-9>=SKILL_RULES.passSettleSeconds){
     rival.credited=true;this.passes++;this.award('pass','SORPASSO PULITO',SKILL_RULES.passPoints,elapsed);
    }
   }else if(Math.abs(gap)>3){rival.armed=false;rival.settled=0;}
   else rival.settled=0;
  }
 }
 checkDrift(player,travel,elapsed,dt){
  const pose=player.pose,section=pose?.section??Math.floor((pose?.s??player.distance)%this.track.length/4);
  const sliding=player.speed>1.2&&player.skid>.18&&Math.abs(pose?.curvature||0)>.035&&player.instability<.65;
  if(player.instability>=.65){this.clearDrift();return;}
  if(sliding){
   if(this.driftSection===null)this.driftSection=section;
   this.driftTime+=dt;this.driftDistance+=travel;this.recovered=0;
  }else if(this.driftTime){
   if(player.skid<.10&&player.instability<.20&&player.speed>1)this.recovered+=dt;else this.recovered=0;
   if(this.recovered+1e-9>=SKILL_RULES.recoverySeconds){
    if(this.driftTime+1e-9>=SKILL_RULES.driftSeconds&&this.driftDistance>=.6&&this.lapDrifts<SKILL_RULES.driftsPerLap&&!this.driftSections.has(this.driftSection)){
     this.driftSections.add(this.driftSection);this.lapDrifts++;this.drifts++;
     this.award('drift','DERAPATA RIPRESA',SKILL_RULES.driftPoints,elapsed);
    }
    this.clearDrift();
   }
  }
 }
 finish(player){
  if(this.result)return this.result;
  if(!this.enabled||player?.finishedAt==null||!(player.laps>=1))return {points:this.points,credits:0,passes:this.passes,drifts:this.drifts,cleanLaps:this.cleanLaps,bestChain:this.bestChain};
  this.result=Object.freeze({points:this.points,credits:this.credits,passes:this.passes,drifts:this.drifts,cleanLaps:this.cleanLaps,bestChain:this.bestChain});
  return this.result;
 }
}
