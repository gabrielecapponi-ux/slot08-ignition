import {RACE} from '../core/config.js';

/** The current racing centreline, projected from the same samples as the road. */
export function loadingTrack(track){
 if(!track?.sample||!(track.length>0))return null;
 const width=640,height=360,pad=40,b=track.bounds;
 const scale=Math.min((width-pad*2)/Math.max(.1,b.maxX-b.minX),(height-pad*2)/Math.max(.1,b.maxY-b.minY));
 const ox=width/2-(b.minX+b.maxX)*scale/2,oy=height/2-(b.minY+b.maxY)*scale/2;
 const point=p=>({x:Number((ox+p.x*scale).toFixed(2)),y:Number((oy+p.y*scale).toFixed(2))});
 const points=Array.from({length:257},(_,i)=>point(track.sample(RACE.startDistance+track.length*i/256)));
 return{path:points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ')+' Z',start:points[0],
  name:track.level?.name??'Il tuo circuito',detail:`${Math.round(track.length)} m · ${track.laneCount??2} corsie`,points};
}
