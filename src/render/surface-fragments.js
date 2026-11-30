// Bake each spill once. The two renderers share its footprint and its banked geometry.
const patterns=new WeakMap();
export function surfaceFragments(track,zone){
  if(patterns.has(zone))return patterns.get(zone);
  let seed=track.index*677+Math.floor(zone.start*133);
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const pieces=[],wet=zone.type==='damp',leaves=zone.type==='leaves';
  const base=parseInt(zone.color.slice(1,7),16),lane=track.laneOffset(zone.lane);
  const rgb=[base>>16,(base>>8)&255,base&255];
  for(let i=0;i<(wet?34:90);i++){
    const station=zone.start+random()*zone.length,p=track.sample(station);
    const offset=lane+(random()-.5)*.22,angle=random()*Math.PI*2;
    const r=wet?.026+random()*.052:leaves?.012+random()*.017:.007+random()*.021;
    const width=r*(wet?.7:leaves?.36:.62),light=.66+random()*.63;
    const cs=Math.cos(angle),sn=Math.sin(angle),bank=Math.sin(p.bank||0);
    const corners=[[-r,0],[-.23*r,width],[r,.12*width],[.19*r,-width]].map(([u,v])=>{
      const along=u*cs-v*sn,across=offset+u*sn+v*cs;
      return {x:p.x+p.tx*along+p.nx*across,y:p.y+p.ty*along+p.ny*across,z:p.z-bank*across};
    });
    const color='rgba('+rgb.map(c=>Math.min(255,Math.round(c*Math.sqrt(light)))).join(',')+','+(wet?.68:.93)+')';
    pieces.push({station,corners,light,color});
  }
  patterns.set(zone,pieces);
  return pieces;
}
