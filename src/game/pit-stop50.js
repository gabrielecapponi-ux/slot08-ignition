import {clamp,mod} from '../core/math.js';
import {pitPose49} from '../track/pit-lane49.js';
import {PHYSICS} from '../core/config.js';

export const PIT_RULES=Object.freeze({crashes:3,totalSeconds:5,entrySeconds:1.8,repairSeconds:1.4,exitSeconds:1.8,speed:1.5,mergeClearance:.48});
const MODES=new Set(['race','campaign','grandprix','masone','riviera','playground','local2','local3']);
const active=car=>car.finishedAt==null&&car.eliminatedAt==null;
export const pitTraffic=car=>car.state==='slotted'||car.state==='pit'&&car.pit?.phase!=='repairing';
const relative=(track,a,b)=>mod(a-b+track.length/2,track.length)-track.length/2;
const deceleration=car=>(car.setup.engineBrake+car.setup.rollingResistance)/car.setup.mass;
const stoppingDistance=car=>car.speed*car.speed/(2*deceleration(car))+car.speed*(car.setup.throttleFall+.12)+.12;

/** Five seconds from physical entry to exit. Any queue remains before entry.
 * One reservation per siding; the main slot is protected only when its crossing
 * would conflict with entry/exit. A permitted early crossing clears a short
 * powered guide before the reserved exit window, equally for every driver. */
export class PitStops49{
 constructor(track,{mode='race',onEvent=()=>{}}={}){this.track=track;this.enabled=MODES.has(mode)&&Boolean(track.pitLane);this.onEvent=onEvent;}
 reset(car){car.pit={phase:'none',health:1,damage:0,remaining:0,stops:0,lastCrashes:car.crashes||0,side:-1,offset:0,phaseTime:0,elapsed:0,waiting:false,waitReason:'',stopAt:null,clearTo:null};}
 observe(car,time,enabled=true){
  const p=car.pit;if(!p)return;
  const crashes=car.crashes||0,delta=Math.max(0,crashes-p.lastCrashes);p.lastCrashes=crashes;
  if(!this.enabled||!enabled||!active(car))return;
  if(delta){p.damage=Math.min(PIT_RULES.crashes,p.damage+delta);p.health=1-p.damage/PIT_RULES.crashes;
   const interrupted=car.state==='derailed'&&['entering','repairing','exiting'].includes(p.phase);
   if(interrupted||p.damage>=PIT_RULES.crashes&&(p.phase==='none'||car.state==='derailed')){
    // A real impact can interrupt the manoeuvre, but cannot leave a stale exit
    // phase after recovery or count a service that never reached its exit.
    if(interrupted){p.damage=PIT_RULES.crashes;p.health=0;}
    p.phase='requested';p.remaining=PIT_RULES.totalSeconds;p.phaseTime=0;p.elapsed=0;p.waiting=false;p.clearTo=null;this.nextEntry(car);
    this.onEvent({type:'pit-required',car,time});
   }
  }
 }
 nextEntry(car){
  const p=car.pit,spec=this.track.pitLane,delta=mod(spec.entry-car.distance,this.track.length);
  p.entryDistance=car.distance+(delta<1e-6?this.track.length:delta);
  p.stallDistance=p.entryDistance+spec.stall-spec.entry;p.exitDistance=p.entryDistance+spec.exit-spec.entry;
  p.exitLane=this.track.laneCount===4&&car.lane>=2?3:0;p.fromLane=p.exitLane;
  p.side=p.exitLane===3?1:-1;p.offset=Math.abs(spec.offset)*p.side;
 }
 laneClear(car,cars,target,duration=.7,distance=car.distance,speed=car.speed){
  return cars.every(other=>{
   if(other===car||!active(other)||!pitTraffic(other))return true;
   if(other.lane!==target&&other.change?.to!==target)return true;
   const gap=relative(this.track,other.distance,distance),future=gap+(other.speed-speed)*duration;
   return Math.min(gap,future)>PIT_RULES.mergeClearance||Math.max(gap,future)<-PIT_RULES.mergeClearance;
  });
 }
 availability(car,cars){
  const p=car.pit;
  for(const other of cars){
   if(other===car)continue;
   if(other.state==='pit'&&other.pit.side===p.side)return 'busy';
   // A real wreck beside the service road, including its current momentum,
   // prevents admission. A wreck on a separate bridge does not.
   if(other.state==='derailed'&&other.crash){
    const w=other.crash;
    for(let d=p.entryDistance;d<=p.exitDistance+.05;d+=.3){
     const q=pitPose49(this.track,d,p),r=this.track.pose(d,p.exitLane);
     for(const v of [q,r])if(Math.abs(w.z-v.z)<.5&&Math.hypot(w.x-v.x,w.y-v.y)<.48+Math.min(.8,Math.hypot(w.vx||0,w.vy||0)*.35))return 'wreck';
    }
   }
   if(!active(other)||other.state!=='slotted'||other.lane!==p.exitLane&&other.change?.to!==p.exitLane)continue;
   const gap=relative(this.track,other.distance,p.entryDistance),span=p.exitDistance-p.entryDistance;
   // A stopped queue must admit its front car. Bumper contact can leave a
   // tiny residual speed on the follower, which is not approaching traffic.
   // Once entry commits, guard() holds that follower behind the same signal.
   const queuedBehind=other.pit?.phase==='requested'&&other.pit.exitLane===p.exitLane&&
    Math.abs(relative(this.track,other.pit.entryDistance,p.entryDistance))<.01&&
    gap<=-PHYSICS.carLength&&other.speed<.25;
   if(queuedBehind)continue;
   // A moving car already at the far end can clear long before our exit. It
   // receives the same short powered-guide clearance when admission commits.
   const early=gap>=span-1.10&&gap<span+.55&&other.speed>=1.5&&!other.change;
   if(gap>-PHYSICS.carLength&&gap<span+.65&&!early)return 'traffic';
   if(gap<=-PHYSICS.carLength&&gap>-(stoppingDistance(other)+.45)&&other.speed>.08)return 'traffic';
  }
  return '';
 }
 guard(car,cars){
  const p=car.pit;p.stopAt=null;
  if(p.clearTo!=null){if(car.distance>=p.clearTo){p.clearTo=null;}else return true;}
  for(const owner of cars){
   const r=owner.pit;
   if(owner===car||owner.state!=='pit'||!r||car.lane!==r.exitLane&&car.change?.to!==r.exitLane)continue;
   const entry=car.distance+relative(this.track,r.entryDistance,car.distance),exit=entry+r.exitDistance-r.entryDistance;
   if(r.elapsed<.65&&car.distance<entry+.2){
    const stop=Math.max(car.distance,entry-.45);p.stopAt=p.stopAt==null?stop:Math.min(p.stopAt,stop);
   }
   const gate=exit-1.10,clear=exit+.55,ahead=gate-car.distance;
   if(car.distance>=clear)continue;
   const beforeExit=PIT_RULES.entrySeconds+PIT_RULES.repairSeconds-r.elapsed;
   // Once admitted to this 1.65m guide, minimum power clears it before the
   // reserved exit window: a late lift cannot park across an admitted car.
   const crossingSeconds=(clear-gate)/1.5+.25;
   const canPass=beforeExit>Math.max(0,ahead)/Math.max(1.5,car.speed)+crossingSeconds&&car.speed>=1.5;
   if(canPass&&ahead<=Math.max(.06,car.speed/25)&&p.stopAt==null){p.clearTo=clear;return true;}
   if(!canPass&&ahead>=-.05){const stop=Math.max(car.distance,gate);p.stopAt=p.stopAt==null?stop:Math.min(p.stopAt,stop);}
  }
  return false;
 }
 input(car,input,cars){
  const p=car.pit;if(!this.enabled||!p||car.state!=='slotted')return input;
  const clearing=this.guard(car,cars);
  if(clearing)return {...input,throttle:Math.max(input.throttle,.85),switchLane:false};
  if(p.phase==='requested'){
   let ahead=p.entryDistance-car.distance;
   if(ahead<-.001){this.nextEntry(car);ahead=p.entryDistance-car.distance;}
   if(ahead<=2&&ahead>=1.5&&!car.change&&car.lane!==p.exitLane&&this.laneClear(car,cars,p.exitLane,1.3)){
    car.change={from:car.lane,to:p.exitLane,start:car.distance,length:ahead-.3};car.switchQueued=false;
   }
   if(ahead<.25&&(car.lane!==p.exitLane||car.change)){this.nextEntry(car);return {...input,switchLane:false};}
   const reason=ahead<Math.max(2,stoppingDistance(car)+.5)?this.availability(car,cars):'';
   p.waitReason=reason;p.waiting=Boolean(reason);
   if(reason&&car.lane===p.exitLane&&!car.change){const stop=Math.max(car.distance,p.entryDistance-.08);p.stopAt=p.stopAt==null?stop:Math.min(p.stopAt,stop);}
   const target=Math.sqrt(PIT_RULES.speed**2+2*deceleration(car)*Math.max(0,ahead-.6));
   input={...input,throttle:car.speed>target?0:input.throttle,switchLane:false};
  }
  if(p.stopAt!=null&&p.stopAt-car.distance<=stoppingDistance(car))return {...input,throttle:0,switchLane:false};
  return input;
 }
 constrain(car,beforeDistance){
  const p=car.pit;
  if(car.state!=='slotted'||p?.stopAt==null||car.distance<=p.stopAt)return;
  // Swept signal boundary after real engine braking; never move backwards.
  car.distance=Math.max(beforeDistance,p.stopAt);car.speed=0;car.throttle=0;car.pose=this.track.pose(car.distance,car.lane,car.change);
 }
 capture(car,beforeDistance,dt,time,cars){
  const p=car.pit;
  if(!this.enabled||p?.phase!=='requested'||car.state!=='slotted'||car.change||car.lane!==p.exitLane||beforeDistance>p.entryDistance||car.distance<p.entryDistance)return false;
  const reason=this.availability(car,cars);if(reason){p.waiting=true;p.waitReason=reason;car.distance=Math.max(beforeDistance,p.entryDistance);car.speed=0;car.throttle=0;car.pose=this.track.pose(car.distance,car.lane);return false;}
  const span=car.distance-beforeDistance,fraction=span>0?clamp((p.entryDistance-beforeDistance)/span,0,1):1;
  p.bay=3.5;p.stallDistance=p.entryDistance+this.track.pitLane.stall-this.track.pitLane.entry;
  p.phase='entering';p.phaseTime=0;p.elapsed=0;p.remaining=PIT_RULES.totalSeconds;p.waiting=false;p.waitReason='';p.stopAt=null;
  p.entrySpeed=Math.min(3*(p.stallDistance-p.entryDistance)/PIT_RULES.entrySeconds,Math.max(0,car.speed));
  for(const other of cars){
   if(other===car||other.state!=='slotted'||other.lane!==p.exitLane||!other.pit)continue;
   const exit=other.distance+relative(this.track,p.exitDistance,other.distance);
   if(other.distance>=exit-1.10&&other.distance<exit+.55&&other.speed>=1.5)other.pit.clearTo=exit+.55;
  }
  car.state='pit';car.distance=p.entryDistance;car.change=null;car.switchQueued=false;car.throttle=0;car.skid=0;car.driftAngle=0;car.instability=0;
  car.pose=pitPose49(this.track,car.distance,p);
  this.onEvent({type:'pit-enter',car,time:time-dt+dt*fraction});
  this.advance(car,dt*(1-fraction),time,cars);return true;
 }
 advance(car,dt,time){
  const p=car.pit;if(car.state!=='pit'||!p)return false;
  let left=dt;
  while(left>1e-10){
   const duration=p.phase==='entering'?PIT_RULES.entrySeconds:p.phase==='repairing'?PIT_RULES.repairSeconds:PIT_RULES.exitSeconds;
   const used=Math.min(left,duration-p.phaseTime);p.phaseTime+=used;p.elapsed+=used;p.remaining=Math.max(0,PIT_RULES.totalSeconds-p.elapsed);left-=used;
   if(p.phase!=='repairing'){
    const entering=p.phase==='entering',start=entering?p.entryDistance:p.stallDistance,span=entering?p.stallDistance-p.entryDistance:p.exitDistance-p.stallDistance;
    const u=clamp(p.phaseTime/duration,0,1),u2=u*u,u3=u2*u,v0=entering?p.entrySpeed:0,v1=entering?0:PIT_RULES.speed;
    car.distance=start+span*(3*u2-2*u3)+duration*(v0*(u3-2*u2+u)+v1*(u3-u2));
    car.pose=pitPose49(this.track,car.distance,p);
    car.speed=Math.max(0,span*(6*u-6*u2)/duration+v0*(3*u2-4*u+1)+v1*(3*u2-2*u));
   }
   if(p.phaseTime<duration-1e-10)break;
   p.phaseTime=0;
   if(p.phase==='entering'){p.phase='repairing';car.speed=0;this.onEvent({type:'pit-stop',car,time:time-left});}
   else if(p.phase==='repairing'){
    p.phase='exiting';p.health=1;p.damage=0;this.onEvent({type:'pit-repaired',car,time:time-left});
   }else{
    p.remaining=0;p.elapsed=PIT_RULES.totalSeconds;p.stops++;p.phase='none';
    car.state='slotted';car.lane=p.exitLane;car.pose=this.track.pose(car.distance,car.lane);car.previousPose=car.pose;
    if(car.pendingFinishAt!=null){car.finishedAt=time-left;car.speed=0;}
    this.onEvent({type:'pit-exit',car,time:time-left});break;
   }
  }
  return true;
 }
}
