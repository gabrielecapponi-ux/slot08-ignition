import {pitPose49} from '../track/pit-lane49.js';

// The same opening mask as the physical rails and the WebGL extrusion.
export function railOpen49(p,side,inside=false){
 return inside?(p.fork?.offset??0)<=.06:Boolean(p.pitOpening&&(side<0||p.pitOpening===4));
}
export function railLift49(p){
 const t=Math.max(0,Math.min(1,((p.fork?.offset??0)-.06)/.14));
 return t*t*(3-2*t);
}

const pits=new WeakMap();
const point=(p,offset,height)=>({x:p.x-p.ty*offset,y:p.y+p.tx*offset,z:p.z+height});
// Geometry lives with its track, never a global history. Both compatibility
// views reuse these samples; the race loop only projects visible service bays.
export function pitGeometry49(track){
 if(pits.has(track))return pits.get(track);
 const segments=[],spec=track.pitLane;
 if(spec)for(const side of track.laneCount===4?[-1,1]:[-1]){
  const lane=side===1?3:0,path={entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:lane,exitLane:lane,offset:Math.abs(spec.offset)*side};
  const steps=48,poses=Array.from({length:steps+1},(_,i)=>pitPose49(track,spec.entry+(spec.exit-spec.entry)*i/steps,path));
  // Compatibility roads place the deck at sample.z, whereas WebGL adds .075.
  // Preserve the tiny layer separations without raising this lane above its road.
  const bands=[{d:0,width:spec.width,height:.0018,color:'#3c4651'},
   {d:0,width:.013,height:.006,color:'#070d12'}];
  for(const sign of [-1,1]){
   bands.push({d:sign*(spec.width/2-.022),width:.015,height:.004,color:'#ddf17b'},
    {d:sign*.013,width:.008,height:.008,color:'#a4aeb7'});
  }
  for(let i=0;i<steps;i++){
   const a=poses[i],b=poses[i+1],faces=bands.map(({d,width,height,color})=>({height,color,points:[point(a,d-width/2,height),point(b,d-width/2,height),point(b,d+width/2,height),point(a,d+width/2,height)]}));
   segments.push({station:spec.entry+(i+.5)*(spec.exit-spec.entry)/steps,side,a,b,faces});
  }
  for(let i=0;i<=(spec.bays??8);i++){
   const station=spec.entry+.8+i*(spec.baySpacing??.4),p=pitPose49(track,station,path);
   const a=point(p,-.16,.009),b=point(p,.16,.009);
   segments.push({station,side,a:p,b:p,faces:[{height:.009,color:'#f2edcc',points:[a,b,{x:b.x+p.tx*.015,y:b.y+p.ty*.015,z:b.z},{x:a.x+p.tx*.015,y:a.y+p.ty*.015,z:a.z}]}]});
  }
 }
 pits.set(track,segments);return segments;
}
export function drawPitTop49(ctx,track){
 for(const segment of pitGeometry49(track))for(const face of segment.faces){
  ctx.beginPath();face.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y-p.z*.45):ctx.moveTo(p.x,p.y-p.z*.45));
  ctx.closePath();ctx.fillStyle=face.color;ctx.fill();
 }
}
export function appendPitChase49(shapes,track,project,distance){
 for(const segment of pitGeometry49(track)){
  const ahead=(((segment.station-distance+4)%track.length)+track.length)%track.length-4;
  if(ahead>25)continue;
  const a=project(segment.a.x,segment.a.y,segment.a.z),b=project(segment.b.x,segment.b.y,segment.b.z);
  if(!a||!b)continue;
  const span={depth:(a.depth+b.depth)/2};
  for(const face of segment.faces){
   const points=face.points.map(p=>project(p.x,p.y,p.z));
   if(points.some(p=>!p))continue;
   shapes.push({points,color:face.color,height:face.height,depth:span.depth,span});
  }
 }
}
