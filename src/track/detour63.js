import {mod} from '../core/math.js';
import {PHYSICS} from '../core/config.js';
import {MONO63} from './routes49.js';

/* A fork with a price. One branch goes straight on, the other swings out and
 * back: more metres of real road, no invisible brake. Two ways to earn the
 * short one:
 *  corsia   - be in the right pair of slots when the road divides;
 *  velocita - on a single guide, reach the points below the speed on the sign.
 * Both branches share the stations of the course, so laps and places stay true. */
export const DETOUR63=Object.freeze({throat:1.5,tail:.4,mono:2.9,warn:15,perfect:.93,clear:1.55});
/** race: [branches from the end of the straight, metres of swing, side of the
 * long one, speed on the sign]. Found by tests/helpers/detour-plan63.mjs: the
 * widest swing that fits the place and costs what that world can bear. */
export const PLANS63=Object.freeze({
 4:[15.6,2.3,1,170],5:[14.8,2,-1],8:[17.3,2.75,1],9:[17.8,2.75,-1],
 12:[14.6,2.15,1],15:[14.3,2.15,-1],16:[15.7,2.45,-1],17:[11.2,1.48,1,170],18:[22,4.1,1],
 20:[15.1,2.45,1],21:[8.8,1.36,1,170],22:[11.9,1.6,1],24:[20.1,3.8,1,170],25:[22,3.95,1],26:[11.4,1.69,-1],27:[8.1,1.28,1,170],28:[14.9,2.3,1],29:[13.8,2.75,1],
 40:[11.8,1.54,-1],42:[11.9,1.73,1],43:[14,2.9,1],44:[10.7,2.34,1,175],45:[22,3.8,-1],48:[16,2.75,1],
 51:[7.8,1.46,1,175],52:[10.8,1.93,-1],53:[14.1,2.9,1],54:[8.8,1.68,-1,175],55:[19.5,3.5,-1],57:[7.9,1.48,1,175],58:[14.3,2.45,1],
 60:[13.1,2.6,1],61:[14.4,3.2,1,175],62:[22,4.25,1],64:[11.4,2.44,1,180],65:[13.7,2.9,1],67:[11.4,2.44,1,180],68:[11.8,2.31,-1],69:[19.9,3.65,-1],
 70:[14.4,2.3,-1],71:[7.9,1.51,1,180],72:[7.7,1.41,-1],74:[13.2,2.9,1,180],75:[21.8,3.95,-1],77:[7.3,1.26,1,180],78:[20.9,4.25,-1]
});

const CROSS=4.2;
/** A choice must be possible within sight of the fork. Where the nearest crossover
 * between the two pairs is a long way back, the divided road starts a little later
 * and leaves room for one. */
export function needsCrossover63(track,route=track.routes49){
 return route.kind==='split'&&!track.switches.some(g=>g.id%2&&g.id!==163&&mod(route.start-g.start,track.length)<24);
}
function crossover(track,route,fork){
 // No room for it: the plan counts on one that moreGates61 adds just before the road divides.
 if(!needsCrossover63(track,route)||route.start+CROSS+route.ramp>fork+.05)return;
 const from=route.start+.3;track.switches=track.switches.filter(g=>g.id!==163);
 track.switches.push({id:163,start:from,activationEnd:from+.5,end:from+3.3});route.start+=CROSS;
}
/** Runs once, on a finished career course, before the extra crossovers. */
export function installDetour63(track,plan=PLANS63[track.career?.id]){
 const course=track.career,route=track.routes49;if(!course||!route)return;
 const single=route.lanes===1,full=route.end;
 if(plan){
  const [length,gap,side63,kmh=0]=plan,end=full-DETOUR63.tail,start=end-length,gate=start-DETOUR63.throat,pair=side63>0?0:1,c=track.chicane52;
  if(single){
   // The S bends stay on the single guide; the points follow them.
   Object.assign(route,{gate63:gate,throat63:DETOUR63.throat,tail63:full,end:start});
   const from=route.start+.25,run=gate-.15-from,budget=Math.min(.16+course.round*.025,.10+run*.012);
   track.chicane52={...c,start:from,end:gate-.15,length:run,amplitude:Math.min(c.amplitude,budget*run*run/(38*c.cycles**2))};
  }else{
   // On a divided road the old S would only blur the choice.
   crossover(track,route,start);const from=route.start+.25,run=full-.25-from;track.chicane52={...c,start:from,length:run,end:full-.25,amplitude:c.amplitude*.3*Math.min(1,(run/c.length)**2)};
  }
  track.fork={start,end,length,gap,side63};
  const d=track.detour63={kind:single?'velocita':'corsia',pair,start,end:single?full:end,rejoin:end,gate:single?gate:start,side:pair?'destra':'sinistra',extra:0,metres:0,speed:single};
  for(let i=0;i<120;i++){const s=start+length*(i+.5)/120;d.extra+=(track.pose(s,pair?1:2).metric-track.pose(s,pair?2:1).metric)*length/120;}
  d.metres=Math.round(d.extra*PHYSICS.modelScale);
  if(single){d.kmh=kmh;d.limit=kmh/3.6/PHYSICS.modelScale;}
 }
 if(single){
  const from=route.start+route.ramp,to=route.gate63??full-route.ramp;
  track.monorail63={enter:route.start,start:from,end:to,length:to-from,role:plan?'bivio':to-from>8?'scia':'imbuto'};
 }
 track.reshaped63=!!track.detour63||MONO63.has(course.id);
 const note=track.detour63?(single?'Monobinario con scambio a tempo':'Bivio: una via è più lunga'):track.monorail63?'Monobinario':'';
 if(note)track.level.subtitle+=' · '+note;
}
