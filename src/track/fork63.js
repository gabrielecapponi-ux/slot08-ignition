import {mod} from '../core/math.js';

// C3 step: position, slope, curvature and curvature rate all vanish at the ends.
const step7=t=>{
 const q=1-t;return {f:t**4*(35-84*t+70*t*t-20*t**3),a:140*(t*q)**3,b:420*(t*q)**2*(1-2*t),c:840*t*q*(1-5*t+5*t*t)};
};
/** Distance between the two branches at s, with three derivatives. */
export function forkGap63(fork,s){
 const u=(s-fork.start)/fork.length;if(u<=0||u>=1)return {offset:0,first:0,second:0,third:0};
 const r=fork.length/2,up=u<.5,e=step7(up?2*u:2-2*u),k=up?1:-1;
 return {offset:fork.gap*e.f,first:k*fork.gap*e.a/r,second:fork.gap*e.b/(r*r),third:k*fork.gap*e.c/(r**3)};
}
/** The road centre follows half of the swing, so the short branch stays straight. */
export function centreShift63(fork,s){
 const g=forkGap63(fork,s),k=fork.side63/2;return {offset:k*g.offset,first:k*g.first,second:k*g.second,third:k*g.third};
}
/** The slot a car expects to follow at station s: whoever is still before the
 * points counts on the short branch, whatever logical slot he arrives with. */
export function guideLane63(track,car,s,lane){
 const d=track.detour63;if(!d?.speed)return lane;
 return s-car.distance>=mod(d.gate-car.distance,track.length)?d.pair*2+lane%2:lane;
}
