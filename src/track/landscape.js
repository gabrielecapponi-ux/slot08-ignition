import { clamp, smootherstep } from '../core/math.js';
import FastNoiseLite from '../../vendor/noise/FastNoiseLite.js';

/** Ground is never a sine wave: broad dunes bent by a slow warp, plus small
 * lumps. One seed per circuit, the same field for wheels, props and eyes. */
export function relief61(seed){
 const wide=new FastNoiseLite(1301+seed*17),fine=new FastNoiseLite(9176+seed*31),warp=new FastNoiseLite(4409+seed*13),T=FastNoiseLite;
 wide.SetNoiseType(T.NoiseType.OpenSimplex2);wide.SetFrequency(.052);wide.SetFractalType(T.FractalType.FBm);wide.SetFractalOctaves(3);wide.SetFractalGain(.42);
 fine.SetNoiseType(T.NoiseType.OpenSimplex2);fine.SetFrequency(.21);warp.SetNoiseType(T.NoiseType.OpenSimplex2);warp.SetFrequency(.03);
 return(x,y)=>{const a=warp.GetNoise(x,y)*3.4,b=warp.GetNoise(x+71,y-37)*3.4;return .40+.62*wide.GetNoise(x+a,y+b)+.10*fine.GetNoise(x,y);};
}

/** A deterministic terrain field. The complete road footprint stays level and clear,
 * including all decks of a crossing. Shared by terrain and prop placement. */
export function createLandscape(track) {
 const samples=Array.from({length:Math.ceil(track.length/.3)},(_,i)=>track.sample(i/Math.ceil(track.length/.3)*track.length));
 const bins=new Map(),cell=3;
 for(const p of samples){const key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p);}
 const distance=(x,y)=>{let d=100;const bx=Math.floor(x/cell),by=Math.floor(y/cell);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(const p of bins.get((bx+a)+','+(by+b))??[]){
    // Props and ground relief respect the actual split road, not only its old centreline.
    const spread=(p.fork?.offset||0)/2;
    if(spread>.001)for(const side of [-1,1])d=Math.min(d,(p.x+side*p.nx*spread-x)**2+(p.y+side*p.ny*spread-y)**2);
    else d=Math.min(d,(p.x-x)**2+(p.y-y)**2);
  }return Math.sqrt(d);};
 const relief=relief61(track.career?.id??track.index??0);
 const amplitude={forest:.85,alpine:1.6,harbor:.2,coast:.45,canyon:1.35,desert:.8,night:.55,garden:.308,seaside:.084}[track.theme]??.7;
 const bounds=track.bounds,island=track.theme==='galleon'&&bounds?{x:(bounds.minX+bounds.maxX)/2,y:(bounds.minY+bounds.maxY)/2,rx:(bounds.maxX-bounds.minX)/2+7,ry:(bounds.maxY-bounds.minY)/2+7}:null;
 const height=(x,y)=>{
  if(track.theme==='playroom'||track.theme==='orbital'||track.theme==='arcade'||track.theme==='paddock')return 0;
  // The rendered seabed and the collision floor are the same field. Water is
  // not a solid plane: submerged crashes must never be projected to altitude 0.
  if(track.theme==='seaside'&&track.shorelineY!==undefined&&y>track.shorelineY)return -2.5;
  // Match the island shader's exact shoreline, including its small irregularity.
  if(island&&Math.hypot((x-island.x)/island.rx,(y-island.y)/island.ry)+.025*Math.sin(x*.37)*Math.cos(y*.46)>1)return -2.5;
  if(track.theme==='underwater'){
   const b=track.bounds,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
   const radius=Math.hypot((b.maxX-b.minX)/2,(b.maxY-b.minY)/2)+2.4;
   return Math.hypot(x-cx,y-cy)<=radius?0:-1.6;
  }
  const clearance=smootherstep(clamp((distance(x,y)-1.15-(track.extraWidth??0))/2.5,0,1));
  return clearance?Math.max(0,relief(x,y))*amplitude*clearance:0;
 };
 function* nearby(x,y){
  const bx=Math.floor(x/cell),by=Math.floor(y/cell);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)yield* bins.get((bx+a)+','+(by+b))??[];
 }
 return {samples,distance,height,nearby};
}
