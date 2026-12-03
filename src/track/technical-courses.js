import { EnduranceTrack } from './endurance.js';
import { clamp, smootherstep } from '../core/math.js';

// Stable campaign IDs preserve stars and vehicle unlocks. These authored stages also
// appear directly on the home screen for practice without a campaign gate.
export const TECHNICAL_COURSES=Object.freeze({
  26:{name:'Salto della Diga',feature:'Salto da 1,55 m · gomito in uscita · galleria sotto la diga',
    points:[[-25,-11],[25,-11],[25,10],[13,10],[13,2],[5,2],[5,11],[-8,11],[-8,2],[-25,2]],radius:1.75,jump:1.55,bank:.22,tunnels:2},
  31:{name:'Cavatappi del Faro',feature:'Spirale in discesa · due giri · 6 m di dislivello',
    points:[[-23,-12],[23,-12],[23,12],[10,12],[10,2],[-23,2]],radius:[2.2,3.8,2.4,1.65,1.65,2.2],helix:{turns:2,drop:6},bank:.31,tunnels:2},
  36:{name:'Pozzo delle Serpi',feature:'Doppia spirale in discesa · staccata in fondo · risalita a gomiti',
    points:[[-25,-13],[25,-13],[25,13],[13,13],[13,4],[4,4],[4,13],[-9,13],[-9,3],[-25,3]],radius:[2.1,3.4,2.1,1.45,1.45,1.45,1.45,1.6,1.6,2.1],helix:{turns:2,drop:6.4},bank:.26,tunnels:3},
  41:{name:'Viadotto Spezzato',feature:'Salto da 1,8 m · dosso sul viadotto · quattro gomiti',
    points:[[-29,-12],[29,-12],[29,12],[17,12],[17,3],[6,3],[6,12],[-7,12],[-7,3],[-29,3]],radius:1.8,jump:1.8,bank:.20,tunnels:2},
  60:{name:'Serpentina della Cava',feature:'Tre tornanti ravvicinati · salita e discesa · tunnel curvo',
    points:[[-27,-12],[27,-12],[27,14],[18,14],[18,-3],[13,-3],[13,14],[5,14],[5,-3],[0,-3],[0,14],[-9,14],[-9,-3],[-14,-3],[-14,14],[-27,14]],radius:1.55,bank:.18,tunnels:3,hill:3.1},
  52:{name:'Esse del Castagneto',feature:'Sei controcurve ampie · 80 m di ritmo · due gallerie',revision:43,
    points:[[-38,-12],[38,-12],[38,16],[28,16],[16,5],[4,16],[-8,5],[-20,16],[-32,5],[-38,5]],radius:4.2,bank:.20,tunnels:2,hill:1.2},
  58:{name:'Chicane delle Maree',feature:'Esse lunghe sul mare · cinque cambi di appoggio · allungo finale',revision:43,
    points:[[-36,-13],[36,-13],[40,-4],[36,17],[24,17],[14,9],[4,17],[-6,9],[-16,17],[-26,9],[-38,9],[-40,-4]],radius:3.7,bank:.24,tunnels:2,hill:.5},
  62:{name:'Doppia Esse della Cava',feature:'Due sequenze di chicane · staccate alternate · dosso panoramico',revision:43,
    points:[[-40,-14],[40,-14],[40,14],[26,14],[17,3],[8,14],[-1,3],[-10,14],[-19,3],[-28,14],[-40,14]],radius:3.3,bank:.18,tunnels:2,hill:2.0},
  67:{name:'Passo dei Quattro Ritmi',feature:'Esse di montagna · raggi progressivi · salita e discesa in appoggio',revision:43,
    points:[[-36,-15],[36,-15],[40,-3],[34,17],[23,17],[13,7],[3,18],[-7,6],[-17,17],[-27,7],[-38,7],[-40,-3]],radius:[3.8,4.6,4.6,4.2,4.2,3.8,3.3,2.9,3.5,4.0,4.2,4.2],bank:.22,tunnels:2,hill:2.6},
  68:{name:'Galleria delle Strette',feature:'Gomiti a 90° · doppia chicane · gallerie concatenate',
    points:[[-25,-12],[25,-12],[25,14],[15,14],[15,5],[8,5],[8,14],[-1,14],[-1,5],[-8,5],[-8,14],[-25,14]],radius:1.35,bank:.14,tunnels:4,hill:1.5}
});
export const TECHNICAL_COURSE_IDS=Object.freeze(Object.keys(TECHNICAL_COURSES).map(Number));

export function technicalBase(id){
  const spec=TECHNICAL_COURSES[id];if(!spec)return null;
  const base=new EnduranceTrack(spec);base.technical=spec;
  if(spec.helix){
    const arc=base.segments[1];arc.length+=spec.helix.turns*2*Math.PI*arc.radius;
    base.spiral=arc;base.length=0;
    for(const segment of base.segments){segment.start=base.length;base.length+=segment.length;}
    base.switches=base.segments.filter(s=>s.type==='line'&&s.length>6).map((s,id)=>({id,start:s.start+.7,activationEnd:s.start+1.2,end:s.start+3.9}));
  }
  if(spec.jump)base.jump={start:15,length:spec.jump,minSpeed:155/64.8};
  const flat=base.sample.bind(base);
  base.sample=distance=>{
    const p=flat(distance);let z=0;
    if(spec.helix){
      const arc=base.spiral,end=arc.start+arc.length,drop=spec.helix.drop;
      z=p.s<=arc.start?drop:p.s<=end?drop*(1-smootherstep((p.s-arc.start)/arc.length)):
        drop*smootherstep((p.s-end)/(base.length-end));
    }else if(base.jump){
      const d=p.s-base.jump.start,span=base.jump.length;
      // Zero slope at each end of the ramp avoids a camera/force kick.
      z=.38*(d<0?smootherstep(clamp((d+4)/4,0,1)):d<=span?1:1-smootherstep(clamp((d-span)/4,0,1)));
      const u=(p.s/base.length-.37)/.35;
      if(u>0&&u<1)z+=1.8*Math.sin(Math.PI*u)**2;
    }else{
      const u=clamp((p.s/base.length-.24)/.70,0,1);
      z=spec.hill*Math.sin(Math.PI*u)**2;
    }
    return {...p,z,bridge:z>.08};
  };
  return base;
}

export function finishTechnicalTrack(track){
  const spec=track.base.technical;if(!spec)return;
  track.maxBank=spec.bank;
  // Tunnel modules belong to the technical return, never the gap or helix.
  const clear=track.segments.filter(s=>s.start>track.length*.32&&s.type==='line'&&s.length>5);
  track.tunnels=clear.slice(-spec.tunnels).map((s,id)=>({id,start:s.start+1.1,end:s.start+s.length-.8}));
  if(track.tunnels.length<spec.tunnels){
    const curve=track.segments.find(s=>s.type==='arc'&&s!==track.base.spiral&&s.start>track.length*.40&&s.length>2);
    if(curve)track.tunnels.push({id:track.tunnels.length,start:curve.start+.12,end:curve.start+curve.length-.12});
  }
  track.switches=track.switches.filter(g=>!track.tunnels.some(t=>g.start<t.end+.3&&g.end>t.start-.3));
}
