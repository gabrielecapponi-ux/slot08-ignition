import { forkAt } from './fork.js';
import {routeProfile49} from './routes49.js';
import {chicaneSample52} from './chicanes52.js';
import { SlotTrack } from './base.js';
import { EnduranceTrack } from './endurance.js';
import { mod, clamp, smootherstep } from '../core/math.js';

/** A real helix: extra revolutions share XY but never the same road elevation.
 * The exit descends along the remaining circuit, closing smoothly at the start. */
export class SpiralTrack extends EnduranceTrack {
  constructor({radius=3.3,turns=1,width=12,height=7,lift=2.2}={}){
    super({points:[[-width,-height],[width,-height],[width,height],[width*.2,height],[width*.2,height*.2],[-width,height*.2]],radius:[2.15,radius,2.15,2.15,2.15,2.15]});
    this.spiral=this.segments[1];this.spiral.length+=turns*Math.PI*2*radius;
    this.length=0;for(const segment of this.segments){segment.start=this.length;this.length+=segment.length;}
    this.spiralEnd=this.spiral.start+this.spiral.length;this.lift=lift;this.turns=turns;
    this.switches=this.segments.filter(s=>s.type==='line'&&s.length>6).map((s,id)=>({id,start:s.start+.7,activationEnd:s.start+1.2,end:s.start+3.9}));
  }
  sample(distance){const p=super.sample(distance),s=p.s;let z=0;
    if(s>=this.spiral.start&&s<=this.spiralEnd)z=this.lift*smootherstep((s-this.spiral.start)/this.spiral.length);
    else if(s>this.spiralEnd)z=this.lift*(1-smootherstep((s-this.spiralEnd)/(this.length-this.spiralEnd)));
    return {...p,z,bridge:z>.1};
  }
}

export class ScenicTrack extends SlotTrack {
  constructor(base,{bank=.2,tunnelCount=1,theme='forest',feature='curve sopraelevate'}={}){
    super();this.base=base;this.length=base.length;this.width=.70;this.switches=base.switches;this.segments=base.segments;for(const key of ['straightLength','halfLength','arcLength','radius'])if(base[key]!==undefined)this[key]=base[key];this.maxBank=bank;this.theme=theme;this.feature=feature;
    let lines=base.segments?.filter(s=>s.type==='line'&&s.length>5)??[];
    if(!lines.length&&base.straightLength)lines=[{start:0,length:base.straightLength},{start:base.halfLength??base.straightLength+Math.PI*base.radius,length:base.straightLength}];
    if(!lines.length)lines=[{start:3,length:5}];
    this.tunnels=lines.slice(-tunnelCount).map((l,i)=>({start:l.start+Math.max(2.1,l.length*.42),end:l.start+Math.min(l.length-.5,Math.max(2.1,l.length*.42)+Math.min(5,l.length*.32)),id:i})).filter(t=>t.end-t.start>1);
    const bend=base.segments?.find(seg=>seg.type==='arc' && seg.start>base.length*.52 && seg.length>2 && seg.radius>1.6 && !this.tunnels.some(t=>seg.start<t.end+2 && seg.start+seg.length>t.start-2));
    if(bend)this.tunnels.push({start:bend.start+.2,end:bend.start+Math.min(6,bend.length)-.2,id:this.tunnels.length});
  }
  bankAt(p){
    // Two branches metres apart cannot share one tilt: the road lies flat there.
    if(p.chicane52)return clamp(p.curvature*.30,-.08,.08)*(1-smootherstep(p.swing63));
    if(Math.abs(p.curvature)<.015)return 0;
    let u;
    if(this.base.segments){const seg=this.base.segments[p.section];u=(p.s-seg.start)/seg.length;}
    else if(this.base.arcLength){const start=p.section===1?this.base.straightLength:2*this.base.straightLength+this.base.arcLength;u=(p.s-start)/this.base.arcLength;}
    else if(this.base.radius&&this.base.straightLength){const L=this.base.straightLength,A=Math.PI*this.base.radius;u=(p.s-(p.section===1?L:2*L+A))/A;}
    else return this.maxBank*Math.tanh(p.curvature*3);
    if(this.arcBank53)return Math.sign(p.curvature)*(this.arcBank53[p.section]??0)*Math.sin(Math.PI*clamp(u,0,1))**2;
    let amount=this.base.spiral?(this.base.segments[p.section]===this.base.spiral?this.maxBank:.09):(p.section%4===3?Math.min(.10,this.maxBank):this.maxBank);
    if((this.variant>=0||this.career)&&this.base.segments)amount*=Math.min(1,this.base.segments[p.section].length/4);
    if(this.base.spiral && this.base.segments[p.section]===this.base.spiral)amount=Math.min(1.08,amount*1.20);
    const transition=this.meeting ? smootherstep(clamp(Math.min(u,1-u)/.32,0,1)) : Math.sin(Math.PI*clamp(u,0,1))**2;
    return Math.sign(p.curvature)*amount*transition;
  }
  sample(distance){const s=mod(distance,this.length),p=chicaneSample52(this.base.sample(s),this.chicane52,this.fork),e=.025,a=chicaneSample52(this.base.sample(s-e),this.chicane52,this.fork),b=chicaneSample52(this.base.sample(s+e),this.chicane52,this.fork),bank=this.bankAt(p),ba=this.bankAt(a),bb=this.bankAt(b);
    const lift=angle=>(.38+this.extraWidth)*Math.abs(Math.sin(angle));
    // At a physical lip the missing deck must not bend the last ramp tangent
    // downward. Use the supported side for grade; airborne motion is ballistic.
    const grade=!p.airGap&&b.airGap?(p.z+lift(bank)-a.z-lift(ba))/e:!p.airGap&&a.airGap?(b.z+lift(bb)-p.z-lift(bank))/e:(b.z+lift(bb)-a.z-lift(ba))/(2*e);
    return {...p,pitOpening:this.pitLane&&s>=this.pitLane.entry&&s<=this.pitLane.exit?this.laneCount:0,route:routeProfile49(this.routes49,s),fork:forkAt(this.fork,s),z:p.z+lift(bank),bank,grade,bankDerivative:(bb-ba)/(2*e),bankSecondDerivative:(bb-2*bank+ba)/(e*e),tunnel:this.tunnels.find(t=>s>=t.start&&s<=t.end)??null};
  }
  pose(distance,lane,change=null){
    const pose=super.pose(distance,lane,change);
    if(!pose.stuntRoll)return pose;
    const rolled=(p,d)=>{const axis=this.sample(d),offset=(p.x-axis.x)*axis.nx+(p.y-axis.y)*axis.ny,shift=offset*(Math.cos(p.stuntRoll||0)-1);return {...p,x:p.x+axis.nx*shift,y:p.y+axis.ny*shift,z:p.z-offset*Math.sin(p.stuntRoll||0)};};
    const h=.002,a=rolled(super.pose(distance-h,lane,change),distance-h),b=rolled(super.pose(distance+h,lane,change),distance+h),p=rolled(pose,distance);
    const dx=(b.x-a.x)/(2*h),dy=(b.y-a.y)/(2*h),dz=(b.z-a.z)/(2*h),horizontalMetric=Math.hypot(dx,dy),ddx=(b.x-2*p.x+a.x)/(h*h),ddy=(b.y-2*p.y+a.y)/(h*h);
    return {...p,tx:dx/horizontalMetric,ty:dy/horizontalMetric,angle:Math.atan2(dy,dx),metric:Math.hypot(horizontalMetric,dz),horizontalMetric,pitch:Math.atan2(dz,horizontalMetric),curvature:(dx*ddy-dy*ddx)/horizontalMetric**3};
  }
  tunnelAt(distance,padding=0){const s=mod(distance,this.length);return this.tunnels.find(t=>s>=t.start-padding&&s<=t.end+padding)??null;}
}
