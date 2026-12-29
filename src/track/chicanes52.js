import {clamp} from '../core/math.js';
import {centreShift63} from './fork63.js';
/** Distinct rhythms, attached to a clear straight already reserved for routing.
 * Offset and its first three derivatives vanish at both ends. */
export const CHICANES52=Object.freeze([
 {label:'Esse larga di ingresso',amplitude:.40,cycles:1,sign:1},
 {label:'Monoguida a due apici',amplitude:.70,cycles:1,sign:-1},
 {label:'Bivio a doppio ritmo',amplitude:.54,cycles:2,sign:1},
 {label:'Quattro controcurve',amplitude:.78,cycles:2,sign:-1},
 {label:'Esse stretta dopo il tonneau',amplitude:.92,cycles:1,sign:1},
 {label:'Chicane di raccolta',amplitude:.62,cycles:2,sign:-1},
 {label:'Esse veloce invertita',amplitude:1.04,cycles:1,sign:-1},
 {label:'Monoguida a quattro apici',amplitude:.94,cycles:2,sign:1},
 {label:'Controcurve del ponte',amplitude:.82,cycles:2,sign:1},
 {label:'Esse finale tecnica',amplitude:1.14,cycles:2,sign:-1}
]);
const HARMONICS=[null,1,2].map(c=>c&&[2*c-1,2*c+1,2*c-3,2*c+3].map((n,i)=>({k:Math.PI*n,a:[.375,-.375,-.125,.125][i]})));

export function installChicane52(track){
 const route=track.routes49;if(!track.career||!route)return;
 const profile=CHICANES52[track.career.round],start=route.start+.25,end=route.end-.25,length=end-start;
 // Bound the extra curvature on short modules. More length permits a visibly
 // wider S, rather than forcing an impossible kink into an eight-metre section.
 const curvatureBudget=.16+track.career.round*.025;
 const amplitude=Math.min(profile.amplitude,curvatureBudget*length*length/(38*profile.cycles**2));
 track.chicane52={...profile,start,end,length,amplitude};
 track.level.subtitle+=' · '+profile.label;
}

export function chicaneOffset52(s,c){
 const u=(s-c.start)/c.length;if(u<=0||u>=1)return{offset:0,first:0,second:0,third:0};
 let offset=0,first=0,second=0,third=0;
 for(const h of HARMONICS[c.cycles]){const k=h.k,v=k*u,a=h.a*c.amplitude*c.sign;
  offset+=a*Math.cos(v);first-=a*k*Math.sin(v)/c.length;second-=a*k*k*Math.cos(v)/c.length**2;third+=a*k**3*Math.sin(v)/c.length**3;}
 return{offset,first,second,third};
}

export function chicaneSample52(p,c,fork=null){
 const swing=fork?.side63&&p.s>fork.start&&p.s<fork.end?centreShift63(fork,p.s):null,inside=c&&p.s>c.start&&p.s<c.end;
 if(!inside&&!swing)return p;
 const f=inside?chicaneOffset52(p.s,c):{offset:0,first:0,second:0,third:0};
 if(swing)for(const k of ['offset','first','second','third'])f[k]+=swing[k];
 const metric=Math.hypot(1,f.first),tx=(p.tx+p.nx*f.first)/metric,ty=(p.ty+p.ny*f.first)/metric;
 return{...p,x:p.x+p.nx*f.offset,y:p.y+p.ny*f.offset,tx,ty,nx:-ty,ny:tx,
  curvature:f.second/metric**3,curvatureDerivative:f.third/metric**3-3*f.first*f.second*f.second/metric**5,
  centerMetric:metric,centerMetricDerivative:f.first*f.second/metric,chicane52:true,swing63:swing?clamp(Math.min(p.s-fork.start,fork.end-p.s)/1.1,0,1):0};
}
