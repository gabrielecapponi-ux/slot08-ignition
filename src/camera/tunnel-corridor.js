import {clamp} from '../core/math.js';

/** Cached inner tunnel sweep, matching the renderer's .18 m ribs and arch. */
export class TunnelCorridor{
 constructor(track){
  track??={};
  this.radius=.65+(track.extraWidth??0);this.hit={};this.nearest={};
  this.volumes=(track.tunnels??[]).map(tunnel=>{
   const steps=Math.max(1,Math.ceil((tunnel.end-tunnel.start)/.18)),points=[],box={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,low:Infinity,high:-Infinity};
   for(let i=0;i<=steps;i++){const s=tunnel.start+(tunnel.end-tunnel.start)*i/steps,p=track.sample(s);points.push({x:p.x,y:p.y,z:p.z,s});box.minX=Math.min(box.minX,p.x-this.radius);box.maxX=Math.max(box.maxX,p.x+this.radius);box.minZ=Math.min(box.minZ,p.y-this.radius);box.maxZ=Math.max(box.maxZ,p.y+this.radius);box.low=Math.min(box.low,p.z-.08);box.high=Math.max(box.high,p.z+1.24);}
   return{tunnel,points,box};
  });
 }
 project(point,volume,out){
  let best=Infinity;
  for(let i=1;i<volume.points.length;i++){
   const a=volume.points[i-1],b=volume.points[i],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;if(len2<1e-10)continue;
   const u=clamp(((point.x-a.x)*dx+(point.z-a.y)*dy)/len2,0,1),x=a.x+dx*u,y=a.y+dy*u;
   const distance=(point.x-x)**2+(point.z-y)**2;
   if(distance<best){const length=Math.sqrt(len2);best=distance;out.x=x;out.y=y;out.z=a.z+(b.z-a.z)*u;out.s=a.s+(b.s-a.s)*u;out.nx=-dy/length;out.ny=dx/length;out.distance=Math.sqrt(distance);out.volume=volume;out.side=(point.x-x)*out.nx+(point.z-y)*out.ny;}
  }
  return out;
 }
 locate(point){
  for(const volume of this.volumes){
   const b=volume.box;if(point.x<b.minX||point.x>b.maxX||point.z<b.minZ||point.z>b.maxZ||point.y<b.low||point.y>b.high)continue;
   const q=this.project(point,volume,this.hit),ceiling=q.z+.59+.65*Math.sqrt(Math.max(0,1-(q.side/this.radius)**2));
   if(q.s>volume.tunnel.start&&q.s<volume.tunnel.end&&q.distance<this.radius&&point.y>=q.z-.08&&point.y<ceiling-.015)return q;
  }
  return null;
 }
 constrain(eye,volume){
  const q=this.project(eye,volume,this.nearest);
  if(q.s<=volume.tunnel.start||q.s>=volume.tunnel.end)return false;
  const side=clamp(q.side,-this.radius+.09,this.radius-.09);
  const ceiling=q.z+.59+.65*Math.sqrt(Math.max(0,1-(side/this.radius)**2))-.09;
  const x=q.x+q.nx*side,z=q.y+q.ny*side,y=clamp(eye.y,q.z+.13,ceiling);
  const moved=Math.abs(eye.x-x)+Math.abs(eye.y-y)+Math.abs(eye.z-z)>1e-7;
  eye.set(x,y,z);return moved;
 }
}
