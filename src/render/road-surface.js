// Dimensions in track metres. The GT is about .16 m wide across the tyres.
export const GUIDE_HALF=.0052;
export const RAIL_CENTER=.011;
export const RAIL_HALF=.0054;
export const CARBON_REPEAT=.18;
export const carbonDeckURL=new URL('../../assets/track-carbon.webp',import.meta.url).href;

const layouts=new WeakMap();
export function roadPaint(track){
  if(layouts.has(track))return layouts.get(track);
  const marks=[],edge=.35+(track.extraWidth??0),ivory='#dddbc9',amber='#dfac53';
  const normalize=s=>(s%track.length+track.length)%track.length;
  function mark(station,length,left,right,color){
    const start=normalize(station);
    if(start+length<track.length)marks.push({start,end:start+length,left,right,color});
  }
  // Two open corners per grid bay keep the metallic conductors free of paint.
  for(let row=0;row<2;row++)for(const lane of track.lanes){
    const center=track.laneOffset(lane),station=.08-.34*(row*track.laneCount+lane)-.18;
    for(const sign of [-1,1]){
      const outside=center+sign*.105,inside=center+sign*.051;
      mark(station,.014,Math.min(outside,inside),Math.max(outside,inside),ivory);
      mark(station-.101,.101,outside-.006,outside+.006,ivory);
    }
  }
  // Count down three/two/one strokes at actual corner entries. Leave switchgear,
  // ramps and the control line unobstructed.
  let last=-8,straight=0;
  for(let s=0;s<track.length-.2;s+=.18){
    const p=track.sample(s);
    if(Math.abs(p.curvature)<.105){straight+=.18;continue;}
    if(straight>=1.5&&s-last>=5&&s>3){
      const side=-Math.sign(p.curvature);
      for(let count=3;count>=1;count--){
        const start=s-.20-count*.48;
        const probe=track.sample(start);
        if(probe.fork?.offset>.01||probe.loopMetric||probe.stuntRoll||track.switches?.some(g=>start>g.start-.1&&start<g.end+.1))continue;
        for(let i=0;i<count;i++){
          const a=side*(edge-.058),b=side*(edge-.011);
          mark(start+i*.055,.023,Math.min(a,b),Math.max(a,b),count===1?amber:ivory);
        }
      }
      last=s;
    }
    straight=0;
  }
  marks.sort((a,b)=>a.start-b.start);
  for(const m of marks){
    m.a=track.sample(m.start);m.b=track.sample(m.end);
  }
  layouts.set(track,marks);
  return marks;
}
