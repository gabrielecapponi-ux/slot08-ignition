// One-thumb driving: the thumb that holds the gas flicks sideways to book the
// next crossover. A slow drift of the thumb is ignored, and so is its way back.
export const SWIPE=Object.freeze({distance:34,window:170,rest:600,slope:1.4});
export class SwipeLane53{
 constructor(){this.points=new Map();}
 down(id,x,y,time){this.points.set(id,{x,y,time,rest:0});}
 /** Returns 'lane' for a sideways flick, 'power' for an upward one, or false. */
 move(id,x,y,time){
  const p=this.points.get(id);if(!p)return false;
  if(time<p.rest){p.x=x;p.y=y;p.time=time;return false;}
  const dx=Math.abs(x-p.x),dy=Math.abs(y-p.y),up=p.y-y;
  if(dx>=SWIPE.distance&&dx>dy*SWIPE.slope){p.x=x;p.y=y;p.time=time;p.rest=time+SWIPE.rest;return 'lane';}
  if(up>=SWIPE.distance*1.25&&up>dx*SWIPE.slope){p.x=x;p.y=y;p.time=time;p.rest=time+SWIPE.rest;return 'power';}
  if(time-p.time>SWIPE.window){p.x=x;p.y=y;p.time=time;}
  return false;
 }
 up(id){this.points.delete(id);}
 clear(){this.points.clear();}
}
