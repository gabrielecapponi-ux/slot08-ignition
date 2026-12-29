import {planSpeed} from '../../src/ai/line-planner.js';
import {getNextLaneGate} from '../../src/track/lane-gate.js';
import {trafficAhead,passingLaneClear} from '../../src/game/club.js';

/** Three people with a thumb, not three rivals: they see the road late, press
 * all or nothing, forget to lift, and use turbo and crossovers as they can. */
export const PEOPLE63=Object.freeze({
 principiante:{aim:.80,noise:.10,see:.30,lapse:.085,late:.55,pass:.25,power:.15,sign:.45,shop:.55,eyes:.45},
 medio:{aim:.92,noise:.055,see:.19,lapse:.030,late:.40,pass:.6,power:.6,sign:.78,shop:.8,eyes:.75},
 bravo:{aim:1.015,noise:.022,see:.10,lapse:.006,late:.30,pass:.95,power:.95,sign:.96,shop:1,eyes:.95}
});
const next=s=>{s.state=(Math.imul(1664525,s.state)+1013904223)>>>0;return s.state/4294967296;};
/** Metres to something standing on his slot: a toy block, or a car on its side. */
function thingAhead(track,me,things){
 let best=Infinity;const reach=1+me.speed*1.2;
 for(const w of things){if(Math.hypot(w.x-me.pose.x,w.y-me.pose.y)>reach+.5)continue;
  for(let d=.2;d<reach;d+=.25){const p=track.pose(me.distance+d,me.lane),dx=w.x-p.x,dy=w.y-p.y;if(Math.abs(dx*p.tx+dy*p.ty)<.14&&Math.abs(dx*p.ty-dy*p.tx)<.17&&Math.abs(w.z-p.z)<.5){best=Math.min(best,d);break;}}}
 return best;
}
export class Person63{
 constructor(track,kind='medio',seed=7){this.track=track;this.kind=kind;this.p={...PEOPLE63[kind]};this.r={state:(seed*2654435761)>>>0};for(let i=0;i<4;i++)next(this.r);
  this.wait=0;this.gas=0;this.corner=false;this.aim=this.p.aim;this.blind=0;this.gate=-1;this.sign=-1;this.reads=true;this.powerAt=0;}
 input(g,dt){
  const me=g.player,p=this.p,out={throttle:0,switchLane:false,usePower:false};
  if(me.state!=='slotted'){this.gas=0;this.wait=p.see;return out;}
  const bend=Math.abs(me.pose?.curvature||0)>.13;
  if(bend&&!this.corner){this.aim=p.aim+(next(this.r)-.5)*2*p.noise;}
  if(!bend&&this.corner&&next(this.r)<p.lapse)this.blind=p.late; // next bend: the thumb stays down a moment too long
  this.corner=bend;this.wait-=dt;
  if(this.wait<=0){
   this.wait=p.see*(.75+next(this.r)*.5);
   let want=planSpeed(this.track,me,this.aim,p.see*.6);
   const late=this.blind>0&&want<me.speed;if(late){want=Infinity;this.blind=0;this.wait=p.late*.6;}
   // A sign on the road works only on who reads it.
   const sign=g.track.detour63?.speed&&g.signAhead63?.(me);
   if(sign&&sign.distance<9){const key=me.laps*10+1;if(key!==this.sign){this.sign=key;this.reads=next(this.r)<p.sign;}
    if(this.reads){const brake=(me.setup.engineBrake+me.setup.rollingResistance)/me.setup.mass,limit=sign.limit*(.90+.06*p.aim);want=Math.min(want,Math.sqrt(limit*limit+2*brake*.8*Math.max(0,sign.distance-me.speed*p.see)));}}
   const blocks=g.chaos?.blocks??[],wrecks=g.cars.filter(c=>c!==me&&c.crash&&c.state==='derailed').map(c=>c.crash),key=(blocks[0]?.until??0)+wrecks.length*1e3;
   if(blocks.length||wrecks.length){if(key!==this.seen){this.seen=key;this.looks=next(this.r)<p.eyes;}
    if(this.looks)for(const [things,v] of [[blocks.filter(b=>!b.hit),2.0],[wrecks,0]]){const d=thingAhead(this.track,me,things),brake=(me.setup.engineBrake+me.setup.rollingResistance)/me.setup.mass;if(d<Infinity)want=Math.min(want,Math.sqrt(v*v+2*brake*.75*Math.max(0,d-.4-me.speed*p.see)));}}
   const gap=trafficAhead(this.track,me,g.cars);if(gap<.55+me.speed*p.see*.5){const lead=g.cars.find(c=>c!==me&&c.state==='slotted'&&Math.abs(((c.distance-me.distance)%this.track.length+this.track.length)%this.track.length-gap)<.03);if(lead)want=Math.min(want,lead.speed+(gap-.42)*1.5);}
   // Anyone lifts for a much slower car in front: how early is his eyes and his thumb.
   const slow=g.cars.find(c=>c!==me&&c.state==='slotted'&&Math.abs(((c.distance-me.distance)%this.track.length+this.track.length)%this.track.length-gap)<.03);
   if(slow&&slow.speed<me.speed-.6&&gap<1.5+me.speed*.45){const brake=(me.setup.engineBrake+me.setup.rollingResistance)/me.setup.mass;want=Math.min(want,Math.sqrt(slow.speed**2+2*brake*(.55+.35*p.eyes)*Math.max(0,gap-.40-(me.speed-slow.speed)*p.see*.5)));}
   this.gas=me.speed<want-.03?1:me.instability>.75?0:me.speed>want+.02?0:.55;
   const at=getNextLaneGate(this.track,me);
   if(at&&!me.change&&!me.switchQueued&&at.distance<3){
    const key=Math.round((me.distance+at.distance)*10);
    if(key!==this.gate){this.gate=key;
     const short=g.track.detour63?.pair,side=l=>Math.floor(l/2),onLong=short!=null&&side(me.lane)!==short&&(((g.track.fork.start-me.distance)%this.track.length)+this.track.length)%this.track.length<26;
     const toward=onLong&&Math.abs(at.to-(short*2+.5))<Math.abs(me.lane-(short*2+.5));
     if((gap<2.4||toward)&&next(this.r)<(toward?p.sign:p.pass)&&passingLaneClear(this.track,me,g.cars))out.switchLane=true;}
   }
   if(g.elapsed>this.powerAt){this.powerAt=g.elapsed+.8;const straight=[0,1.5,3,4.5].every(m=>Math.abs(this.track.sample(me.distance+m).curvature||0)<.06);if(straight&&me.energy>=.5&&next(this.r)<p.power)out.usePower=true;}
  }
  out.throttle=this.gas;return out;
 }
}
/** What a steady buyer owns when he gets to that race. */
export function garage63(meeting,share=.8){
 const stage=Math.min(6,Math.min(meeting.world+1,Math.round((meeting.world*.74+meeting.round*.09+.35)*share)));
 return Object.fromEntries(['motor','grip','brake','brush','gearing','diffuser'].map(k=>[k,stage*5]));
}
