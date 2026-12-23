// Dimensions in track metres. The GT is about .16 m wide across the tyres.
export const GUIDE_HALF=.0052;
export const RAIL_CENTER=.011;
export const RAIL_HALF=.0054;
export const CARBON_REPEAT=.18;
export const carbonDeckURL=new URL('../../assets/track-carbon.webp',import.meta.url).href;

// Carbon fibre is a dark dielectric beneath resin, not blue metal. The local
// car mirror remains separate from this moderated environment contribution.
// Each world tints the same laminate; without a look the neutral deck is kept.
export function finishCarbon(material,wet=false,look=null){
 material.color.set(look?.deck??(wet?'#333333':'#494949'));if(look&&wet)material.color.multiplyScalar(.55);material.metalness=0;
 material.roughness=wet?.31:.48;material.clearcoat=.86;
 material.clearcoatRoughness=wet?.11:.19;
 material.envMapIntensity=wet?.29:.23;material.anisotropy=.24;
 material.ior=1.46;material.specularIntensity=.72;
 return material;
}

// Temper the sky's chroma before the dielectric BRDF. Keep its luminance and
// direction, direct lights and the separate local-car mirror fully untouched.
// These are r180's existing IBL accumulators: no extra texture reads or pass.
export function temperCarbonEnvironment(shader){
 shader.fragmentShader='vec3 carbonEnvironment(vec3 light){return mix(vec3(dot(light,vec3(.2126,.7152,.0722))),light,.25);}\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  #if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectDiffuse )
   iblIrradiance=carbonEnvironment(iblIrradiance);
  #endif
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
   radiance=carbonEnvironment(radiance);
   #ifdef USE_CLEARCOAT
    clearcoatRadiance=carbonEnvironment(clearcoatRadiance);
   #endif
  #endif`);
}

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
