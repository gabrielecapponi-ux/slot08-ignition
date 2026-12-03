// Bake each spill once. Both renderers share its footprint and banked height.
const patterns=new WeakMap();
const liquid=type=>['damp','water','oil'].includes(type);
export function surfaceFragments(track,zone){
  if(patterns.has(zone))return patterns.get(zone);
  let seed=track.index*677+Math.floor(zone.start*133);
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const pieces=[],wet=liquid(zone.type),ice=['ice','snow'].includes(zone.type),leaves=zone.type==='leaves';
  const wetLeaves=leaves&&(track.weather==='rain'||zone.label?.includes('BAGNATE'));
  const base=parseInt(zone.color.slice(1,7),16),lane=track.laneOffset(zone.lane);
  const rgb=[base>>16,(base>>8)&255,base&255],count=wet?14:ice?28:leaves?76:90;
  for(let i=0;i<count;i++){
    const station=zone.start+(wet?(i+.15+random()*.70)/count:random())*zone.length,p=track.sample(station);
    const offset=lane+(random()-.5)*.21,angle=random()*Math.PI*2;
    const r=wet?.045+random()*.071:ice?.034+random()*.061:leaves?.018+random()*.021:.007+random()*.021;
    const width=r*(wet?.50:ice?.63:leaves?.42:.62),light=.72+random()*.52,phase=random();
    const cs=Math.cos(angle),sn=Math.sin(angle),bank=p.bank||0,tilt=Math.sin(bank);
    const point=(u,v,lift=0)=>{
      const along=u*cs-v*sn,across=offset+u*sn+v*cs;
      const q=leaves||ice?track.sample(station+along):p;
      const ground=q===p?p.z-tilt*across+(p.grade||0)*along:q.z-Math.sin(q.bank||0)*across;
      return {x:q.x+(q===p?p.tx*along:0)+q.nx*across*Math.cos(q.bank||0),y:q.y+(q===p?p.ty*along:0)+q.ny*across*Math.cos(q.bank||0),z:ground+lift,baseZ:ground};
    };
    const outline=[],segments=leaves?16:wet?24:ice?9:5;
    for(let k=0;k<segments;k++){
      const a=k/segments*Math.PI*2;
      const edge=wet?1+.13*Math.sin(a*3+phase*6)+.07*Math.cos(a*5-phase*4):ice?.78+random()*.22:leaves?1:.72+random()*.28;
      const u=Math.cos(a)*r*edge,v=Math.sin(a)*width*edge*(leaves?.76+.24*Math.cos(a*6):1);
      const lift=leaves?(wetLeaves?.38:.80+phase*.5)*Math.max(.0004,.001+.004*Math.abs(u/r)**1.5+.0015*Math.sin(a*2+phase*6)):ice?.001+random()*.0015:0;
      outline.push({...point(u,v,lift),u:u/r*.5+.5,v:v/width*.5+.5});
    }
    const color='rgba('+rgb.map(c=>Math.min(255,Math.round(c*Math.sqrt(light)))).join(',')+','+(wet?.68:.93)+')';
    pieces.push({station,corners:outline,center:{...point(0,0,leaves?(wetLeaves?.0012:.0035):ice?.002:0),u:.5,v:.5},light,color,phase});
  }
  patterns.set(zone,pieces);return pieces;
}
