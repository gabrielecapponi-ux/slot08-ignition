import {clamp,mod} from '../core/math.js';
import {pitPose49} from '../track/pit-lane49.js';

export const PIT_RULES=Object.freeze({crashes:3,repairSeconds:5,speed:1.5,mergeClearance:.48});
const MODES=new Set(['race','campaign','grandprix','masone','riviera','playground','local2','local3']);
const active=car=>car.finishedAt==null&&car.eliminatedAt==null;
export const pitTraffic=car=>car.state==='slotted'||car.state==='pit'&&car.pit?.phase!=='repairing';

/** One policy for every driver. Crash serials, not bounce/contact ticks, cause damage. */
export class PitStops49{
 constructor(track,{mode='race',onEvent=()=>{}}={}){this.track=track;this.enabled=MODES.has(mode)&&Boolean(track.pitLane);this.onEvent=onEvent;}
 reset(car){car.pit={phase:'none',health:1,damage:0,remaining:0,stops:0,lastCrashes:car.crashes||0,side:-1,offset:0,phaseTime:0};}
 observe(car,time,enabled=true){
  const p=car.pit;if(!p)return;
  const crashes=car.crashes||0,delta=Math.max(0,crashes-p.lastCrashes);p.lastCrashes=crashes;
  if(!this.enabled||!enabled||!active(car))return;
  if(delta){p.damage=Math.min(PIT_RULES.crashes,p.damage+delta);p.health=1-p.damage/PIT_RULES.crashes;
   if(p.damage>=PIT_RULES.crashes&&(p.phase==='none'||car.state==='derailed')){
    p.phase='requested';p.remaining=PIT_RULES.repairSeconds;p.phaseTime=0;this.nextEntry(car);
    this.onEvent({type:'pit-required',car,time});
   }
  }
 }
 nextEntry(car){
  const p=car.pit,spec=this.track.pitLane;
  const delta=mod(spec.entry-car.distance,this.track.length);
  p.entryDistance=car.distance+(delta<1e-6?this.track.length:delta);
  p.stallDistance=p.entryDistance+spec.stall-spec.entry;p.exitDistance=p.entryDistance+spec.exit-spec.entry;
  p.exitLane=this.track.laneCount===4&&car.lane>=2?3:0;p.fromLane=p.exitLane;
  p.side=p.exitLane===3?1:-1;p.offset=Math.abs(spec.offset)*p.side;
 }
 laneClear(car,cars,target,duration=.7,distance=car.distance,speed=car.speed){
  return cars.every(other=>{
   if(other===car||!active(other)||!pitTraffic(other))return true;
   if(other.lane!==target&&other.change?.to!==target)return true;
   const gap=mod(other.distance-distance+this.track.length/2,this.track.length)-this.track.length/2;
   const future=gap+(other.speed-speed)*duration;
   return Math.min(gap,future)>PIT_RULES.mergeClearance||Math.max(gap,future)<-PIT_RULES.mergeClearance;
  });
 }
 input(car,input,cars){
  const p=car.pit;if(!this.enabled||p?.phase!=='requested'||car.state!=='slotted')return input;
  let ahead=p.entryDistance-car.distance;
  if(ahead<-.001){this.nextEntry(car);ahead=p.entryDistance-car.distance;}
  // One adjacent crossover to the outer slot; bodies remain in normal physics.
  if(ahead<=2&&ahead>=1.5&&!car.change&&car.lane!==p.exitLane&&this.laneClear(car,cars,p.exitLane,1.3)){
   car.change={from:car.lane,to:p.exitLane,start:car.distance,length:ahead-.3};car.switchQueued=false;
  }
  if(ahead<.25&&(car.lane!==p.exitLane||car.change)){this.nextEntry(car);return {...input,switchLane:false};}
  const cfg=car.setup,decel=(cfg.engineBrake+cfg.rollingResistance)/cfg.mass;
  const target=Math.sqrt(PIT_RULES.speed**2+2*decel*Math.max(0,ahead-.6));
  const throttle=car.speed>target?0:input.throttle;
  return {...input,throttle,switchLane:false};
 }
 capture(car,beforeDistance,dt,time,cars){
  const p=car.pit;
  if(!this.enabled||p?.phase!=='requested'||car.state!=='slotted'||car.change||car.lane!==p.exitLane||beforeDistance>p.entryDistance||car.distance<p.entryDistance)return false;
  const span=car.distance-beforeDistance,fraction=span>0?clamp((p.entryDistance-beforeDistance)/span,0,1):1;
  // Eight independent bays cover even the entire field arriving on one side.
  // Cars follow the same single service slot and cannot pass a stopped car.
  const bays=this.track.pitLane.bays??8;
  let bay=bays-1;
  while(bay>=0&&cars.some(other=>other!==car&&other.state==='pit'&&other.pit.side===p.side&&other.pit.bay===bay))bay--;
  if(bay<0)return false;
  p.bay=bay;p.stallDistance=p.entryDistance+1+bay*(this.track.pitLane.baySpacing??.4);
  p.phase='entering';p.phaseTime=0;p.entrySpeed=Math.max(.15,car.speed);p.duration=2*(p.stallDistance-p.entryDistance)/p.entrySpeed;
  car.state='pit';car.distance=p.entryDistance;car.change=null;car.switchQueued=false;car.throttle=0;car.skid=0;car.driftAngle=0;car.instability=0;
  car.pose=pitPose49(this.track,car.distance,p);
  this.onEvent({type:'pit-enter',car,time:time-dt+dt*fraction});
  this.advance(car,dt*(1-fraction),time,cars);
  return true;
 }
 advance(car,dt,time,cars){
  const p=car.pit;if(car.state!=='pit'||!p)return false;
  let left=dt;
  while(left>1e-10){
   if(p.phase==='repairing'){
    const used=Math.min(left,p.remaining);p.remaining=Math.max(0,p.remaining-used);left-=used;
    if(p.remaining>1e-9)break;
    p.remaining=0;p.health=1;p.damage=0;p.stops++;p.phase='exiting';p.phaseTime=0;p.duration=2*(p.exitDistance-p.stallDistance)/PIT_RULES.speed;
    this.onEvent({type:'pit-repaired',car,time:time-left});continue;
   }
   if(p.phase!=='entering'&&p.phase!=='exiting')break;
   // Wait clear of the main slot before starting the outward merge. The same
   // gap prediction applies to humans and AI; a busy exit can add waiting time.
   if(p.phase==='exiting'&&p.phaseTime===0){
    if(!this.laneClear(car,cars,p.exitLane,p.duration+.35,p.exitDistance,PIT_RULES.speed)){car.speed=0;break;}
   }
   const used=Math.min(left,p.duration-p.phaseTime);p.phaseTime+=used;left-=used;
   const u=clamp(p.phaseTime/p.duration,0,1),entering=p.phase==='entering';
   const span=entering?p.stallDistance-p.entryDistance:p.exitDistance-p.stallDistance;
   const nextDistance=entering?p.entryDistance+span*(2*u-u*u):p.stallDistance+span*u*u;
   const blocked=cars.some(other=>{
    if(other===car||other.state!=='pit'||other.pit.side!==p.side)return false;
    const ahead=p.entryDistance+(other.distance-other.pit.entryDistance);
    return ahead>car.distance+1e-8&&ahead-nextDistance<.36;
   });
   if(blocked){p.phaseTime-=used;car.speed=0;break;}
   car.distance=nextDistance;
   car.speed=entering?p.entrySpeed*(1-u):PIT_RULES.speed*u;car.pose=pitPose49(this.track,car.distance,p);
   if(u<1-1e-10)break;
   if(entering){p.phase='repairing';p.remaining=PIT_RULES.repairSeconds;car.speed=0;this.onEvent({type:'pit-stop',car,time:time-left});}
   else{
    car.state='slotted';car.lane=p.exitLane;car.pose=this.track.pose(car.distance,car.lane);car.previousPose=car.pose;p.phase='none';
    if(car.pendingFinishAt!=null){car.finishedAt=time-left;car.speed=0;}
    this.onEvent({type:'pit-exit',car,time:time-left});break;
   }
  }
  return true;
 }
}
