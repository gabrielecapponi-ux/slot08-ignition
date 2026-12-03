import {createLandscape} from './landscape.js';

export const WATER_STEP = 1 / 20;
export const MAX_WATER_CELLS = 384;
export const MAX_WATER_DEPTH_MM = 6;
export const MIN_WATER_GRIP = .68;
const clamp01=value=>Math.max(0,Math.min(1,value));
const wrap=(value,length)=>(value%length+length)%length;

/** Exact rain masking shared by falling drops and surface accumulation. A deck
 * above this point intercepts rain; roofs do not hide rain outside their mouths. */
export function createRainExposure(track){
 const field=createLandscape(track),half=(track.width??.70)*.5;
 return (distance,x,y,z)=>{
  const s=wrap(distance,track.length),p=track.sample(s);
  if(p.tunnel||track.tunnelAt?.(s)||p.loopMetric||Math.abs(p.stuntRoll||0)>.05)return false;
  if(track.jump&&s>=track.jump.start&&s<=track.jump.start+track.jump.length)return false;
  for(const other of field.nearby(x,y)){
   const along=(x-other.x)*other.tx+(y-other.y)*other.ty;
   if(Math.abs(along)>.22)continue;
   let across=(x-other.x)*other.nx+(y-other.y)*other.ny;
   if(other.fork?.offset)across-=Math.sign(across)*other.fork.offset*.5;
   if(Math.abs(across)>half*Math.cos(other.bank||0)+.025)continue;
   const deck=other.z-across*Math.sin(other.bank||0);
   if(deck>z+.20)return false;
  }
  return true;
 };
}

/** Small conservative runoff grid, in millimetres of water over equal lane
 * areas. Rain is accelerated for a short race; gravity, drainage and a 6 mm
 * cap keep it a surface film rather than an unbounded flood simulation. */
export class RainWater {
 constructor(track,{maxCells=MAX_WATER_CELLS,cellLength=1.6}={}){
  this.track=track;this.lanes=track.laneCount??2;
  this.stations=Math.max(2,Math.min(Math.floor(Math.min(maxCells,MAX_WATER_CELLS)/this.lanes),Math.ceil(track.length/cellLength)));
  this.count=this.stations*this.lanes;this.spacing=track.length/this.stations;
  this.laneWidth=Math.abs(track.laneOffset(1)-track.laneOffset(0));
  this.depthMM=new Float64Array(this.count);this.wetness=new Float64Array(this.count);
  this.elevation=new Float64Array(this.count);this.x=new Float64Array(this.count);this.y=new Float64Array(this.count);
  this.exposed=new Uint8Array(this.count);this.delta=new Float64Array(this.count);
  this.neighbours=new Int32Array(this.count*4);this.neighbours.fill(-1);
  this.drain=new Float64Array(this.count);this.isExposed=createRainExposure(track);
  this.accumulator=0;this.elapsed=0;this.version=0;this.rainAdded=0;this.drained=0;this.meanWetness=0;
  for(let station=0;station<this.stations;station++)for(let lane=0;lane<this.lanes;lane++){
   const i=station*this.lanes+lane,s=(station+.5)*this.spacing,p=track.pose(s,lane);
   this.x[i]=p.x;this.y[i]=p.y;this.elevation[i]=p.z;
   this.exposed[i]=Number(this.isExposed(s,p.x,p.y,p.z));
   this.neighbours[i*4]=wrap(station-1,this.stations)*this.lanes+lane;
   this.neighbours[i*4+1]=wrap(station+1,this.stations)*this.lanes+lane;
   if(lane>0)this.neighbours[i*4+2]=i-1;
   if(lane+1<this.lanes)this.neighbours[i*4+3]=i+1;
   // A narrow shoulder drains slowly; banked runoff can first collect there.
   this.drain[i]=lane===0||lane===this.lanes-1?.035:.008;
  }
 }
 reset(){
  this.depthMM.fill(0);this.wetness.fill(0);this.delta.fill(0);this.accumulator=0;this.elapsed=0;this.rainAdded=0;this.drained=0;this.meanWetness=0;this.version++;
 }
 update(dt,raining=this.track.weather==='rain'){
  if(!Number.isFinite(dt)||dt<=0)return;
  const rain=clamp01(Number(raining));this.accumulator+=dt;
  while(this.accumulator>=WATER_STEP-1e-10){this.step(rain);this.accumulator-=WATER_STEP;}
  if(this.accumulator<0)this.accumulator=0;
 }
 step(rain){
  const h=WATER_STEP;this.delta.fill(0);let changed=false,totalWet=0,wetCount=0;
  for(let i=0;i<this.count;i++){
   if(!this.exposed[i])continue;
   const input=.085*rain*h;this.depthMM[i]+=input;this.rainAdded+=input;
   const film=this.wetness[i];this.wetness[i]=rain?1-(1-film)*Math.exp(-rain*.11*h):film*Math.exp(-.018*h);
  }
  for(let i=0;i<this.count;i++){
   const depth=this.depthMM[i];if(!depth||!this.exposed[i])continue;
   let outgoing=0;
   for(let edge=0;edge<4;edge++){
    const other=this.neighbours[i*4+edge];if(other<0)continue;
    // Covered/inverted cells are dry sinks: no puddle can grow under a roof.
    if(!this.exposed[other])continue;
    const head=(this.elevation[i]-this.elevation[other])*1000+depth-this.depthMM[other];
    if(head<=0)continue;
    const distance=edge<2?this.spacing:this.laneWidth;
    const flow=depth*h*Math.min(3.2,head/Math.max(.05,distance)*.055);
    outgoing+=flow;this.delta[other]+=flow;
   }
   const drain=Math.min(depth-outgoing,h*(.003+depth*this.drain[i]));
   this.delta[i]-=outgoing+drain;this.drained+=drain;
  }
  for(let i=0;i<this.count;i++){
   if(!this.exposed[i])continue;
   const old=this.depthMM[i],next=Math.max(0,old+this.delta[i]);
   if(next>MAX_WATER_DEPTH_MM)this.drained+=next-MAX_WATER_DEPTH_MM;
   this.depthMM[i]=Math.min(MAX_WATER_DEPTH_MM,next);
   if(rain||Math.abs(this.delta[i])>1e-10||this.wetness[i]>.0001)changed=true;
   // Runoff can wet a lower cell before direct rain has saturated its surface.
   this.wetness[i]=Math.max(this.wetness[i],clamp01(this.depthMM[i]/.6));
   totalWet+=this.wetness[i];wetCount++;
  }
  this.meanWetness=wetCount?totalWet/wetCount:0;this.elapsed+=h;if(changed)this.version++;
 }
 sample(array,distance,lane){
  if(this.track.tunnelAt?.(distance))return 0;
  const position=wrap(distance,this.track.length)/this.spacing-.5,first=Math.floor(position),blend=position-first;
  const a=wrap(first,this.stations)*this.lanes,b=wrap(first+1,this.stations)*this.lanes;
  if(lane==null){let value=0;for(let l=0;l<this.lanes;l++)value=Math.max(value,array[a+l]*(1-blend)+array[b+l]*blend);return value;}
  const l=Math.max(0,Math.min(this.lanes-1,Math.round(lane)));
  return array[a+l]*(1-blend)+array[b+l]*blend;
 }
 depthAt(distance,lane){return this.sample(this.depthMM,distance,lane);}
 wetnessAt(distance,lane){return this.sample(this.wetness,distance,lane);}
 gripAt(distance,lane){return Math.max(MIN_WATER_GRIP,1-.22*this.wetnessAt(distance,lane)-.10*clamp01(this.depthAt(distance,lane)/MAX_WATER_DEPTH_MM));}
}
