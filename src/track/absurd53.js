import {EnduranceTrack} from './endurance.js';
import {wideLoopSample} from './stunts.js';
import {clamp,smootherstep} from '../core/math.js';
import {stuntRange} from './stunt-zones53.js';
/** Four lanes with their guard rails, and a hand of air between the legs. */
export const LOOP_LANE=1.56;

/** Eight impossible circuits, one per world, open from the first day.
 * They live beside the career: their own IDs, their own records.
 * helix: [corner, turns]. heights: [segment, fraction, metres], where even
 * segments are straights and odd segments are the corners between them.
 * stunts: [straight, metres from its start, kind, options]. */
export const ABSURD=Object.freeze([
 {id:'assurda-cuscini',theme:'playroom',name:'Montagne di cuscini',feature:'Tre gobbe giganti, giro della morte sul tappeto',brief:'Molla in cima alle gobbe: in discesa l’auto accelera da sola.',bank:.42,rivalPace:.97,challenge:'lap',
  points:[[-27,-9],[27,-9],[27,9],[9,9],[9,1],[-7,1],[-7,9],[-27,9]],radius:2.7,
  stunts:[[0,14,'wave',{length:30,count:3,height:1.25}],[12,3.6,'loop',{count:1,radius:1.3}]]},
 {id:'assurda-tilt',theme:'arcade',name:'Tilt totale',feature:'Tre giri della morte di fila, poi un avvitamento',brief:'Arriva lanciato al primo anello: ogni giro ti ruba velocità.',bank:.36,rivalPace:.97,challenge:'pass',
  points:[[-28,-8],[28,-8],[28,9],[-6,9],[-11,2],[-17,9],[-28,9]],radius:2.6,
  stunts:[[0,16,'loop',{count:3,radius:1.25}],[4,8,'roll',{length:14,height:1.3}]]},
 {id:'assurda-cavatappi',theme:'garden',name:'Cavatappi del glicine',feature:'Tre giri di spirale fino a sei metri, poi giù a capofitto',brief:'Sali con calma, poi tieni l’auto: la discesa non perdona.',bank:.46,rivalPace:.95,challenge:'drift',
  points:[[-25,-10],[25,-10],[25,11],[7,11],[1,3],[-6,11],[-25,11]],radius:[2.6,3.6,2.8,2.4,2.4,2.4,2.8],
  helix:[[0,3]],heights:[[1,0,0],[1,1,6.2],[4,.15,6.2],[11,1,0]],
  stunts:[[0,18,'loop',{count:2,radius:1.2}]]},
 {id:'assurda-onda',theme:'seaside',name:'Onda anomala',feature:'Salto di due metri giù dal pontile, onde sempre più alte',brief:'Tieni il gas fino al bordo del pontile: atterri un metro più in basso.',bank:.40,rivalPace:.98,challenge:'drift',
  points:[[-30,-20],[30,-20],[30,-3],[12,-3],[6,-10],[-1,-3],[-30,-3]],radius:2.7,
  heights:[[0,0,1.3],[0,.5504,1.3],[0,.5852,0],[9,1,0],[11,1,1.3]],
  stunts:[[0,30,'jump',{length:2,height:.5,approach:7,slope:.16,minSpeed:3.4,runUp:14}],[10,4.3,'wave',{length:20,count:3,height:1.15,grow:true}]]},
 {id:'assurda-ottovolante',theme:'paddock',name:'Ottovolante GP',feature:'Salto, avvitamento e giro della morte nello stesso giro',brief:'Tre acrobazie, tre velocità giuste. Imparale una alla volta.',bank:.70,rivalPace:.98,challenge:'lap',
  points:[[-31,-10],[31,-10],[31,10],[6,10],[0,3],[-6,10],[-31,10]],radius:3.2,
  stunts:[[0,32,'jump',{length:1.45,height:1.1,approach:9,slope:.12,minSpeed:3.0}],[4,5,'roll',{length:13,height:1.25}],[10,7,'loop',{count:1,radius:1.45}]]},
 {id:'assurda-gravita',theme:'orbital',name:'Gravità zero',feature:'Quattro anelli giganti e due avvitamenti sulla Luna',brief:'Più tempo a testa in giù che dritto. Non staccare il gas negli anelli.',bank:.44,rivalPace:.97,challenge:'lap',
  points:[[-32,-10],[32,-10],[32,10],[-32,10]],radius:3.4,
  stunts:[[0,15,'loop',{count:2,radius:1.6}],[0,38,'roll',{length:13,height:1.4}],[4,6,'loop',{count:2,radius:1.6}],[4,30,'roll',{length:14,height:1.4}]]},
 {id:'assurda-gorgo',theme:'underwater',name:'Il gorgo',feature:'Due pozzi a spirale, giro della morte a quattro metri',brief:'Su per un vortice, un anello nel vuoto, giù per l’altro.',bank:.50,rivalPace:.95,challenge:'drift',
  points:[[-25,-9],[25,-9],[25,12],[-25,12]],radius:[2.8,3.7,3.7,2.8],
  helix:[[0,2],[1,2]],heights:[[1,0,0],[1,1,4.2],[3,0,4.2],[3,1,0]],
  stunts:[[2,2.6,'loop',{count:1,radius:1.25}]]},
 {id:'assurda-rotta',theme:'galleon',name:'Rotta impossibile',feature:'Salto, spirale, anello e tempesta di gobbe: tutto insieme',brief:'La prova finale. Chi la finisce senza uscire se lo ricorda.',bank:.55,rivalPace:.94,challenge:'pass',
  points:[[-32,-11],[32,-11],[32,12],[10,12],[4,4],[-3,12],[-32,12]],radius:[2.8,3.7,2.8,2.4,2.4,2.4,2.8],
  helix:[[0,2]],heights:[[1,0,0],[1,1,3.8],[2,1,3.8],[9,1,0]],
  stunts:[[0,30,'jump',{length:1.45,height:1.1,approach:9,slope:.12,minSpeed:3.0}],[0,46,'loop',{count:1,radius:1.3}],[10,4,'wave',{length:20,count:3,height:1.0}]]}
].map(spec=>Object.freeze(spec)));
export const absurdSpec=id=>ABSURD.find(spec=>spec.id===id)??null;

/** `turns` barrel rolls in a row, or half a roll, a stretch upside down and the other half. */
export function rollProfile(zone,d){
 const u=clamp(d/zone.span,0,1);
 if(!zone.hold){const lift=smootherstep(clamp(Math.min(u,1-u)*(zone.turns>1?3.2:2),0,1));return {lift:zone.turns>1?lift:Math.sin(Math.PI*u)**2,roll:2*Math.PI*(zone.turns??1)*smootherstep(u)};}
 const ramp=(1-zone.hold)/2,a=clamp(u/ramp,0,1),b=clamp((u-1+ramp)/ramp,0,1);
 return {lift:smootherstep(clamp(a*1.35,0,1))*(1-smootherstep(clamp((b-.26)*1.35,0,1))),roll:Math.PI*(smootherstep(a)+smootherstep(b))};
}

export function absurdBase(id){const spec=absurdSpec(id);return spec?stuntCircuit(spec):null;}

/** Any polygon plus helixes, heights and a list of acrobatic sections. */
export function stuntCircuit(spec){
 const base=new EnduranceTrack({points:spec.points,radius:spec.radius});
 for(const [corner,turns] of spec.helix??[]){const arc=base.segments[2*corner+1];arc.length+=turns*2*Math.PI*arc.radius;}
 base.length=0;for(const segment of base.segments){segment.start=base.length;base.length+=segment.length;}
 const zones=spec.stunts.map(([line,offset,kind,o])=>{
  const start=base.segments[line].start+offset;
  if(kind==='loop'){const span=7*o.radius/1.15;return {kind,start,end:start+span*o.count,span,radius:o.radius,count:o.count};}
  if(kind==='roll')return {kind,start,end:start+o.length,span:o.length,radius:1.15,height:o.height,turns:o.turns??1,hold:o.hold??0,axial:true};
  if(kind==='wave')return {kind,start,end:start+o.length,...o};
  return {kind,start,ballistic:true,landingLength:5,funnelWidth:1.3,...o};
 }).sort((a,b)=>a.start-b.start);
 base.stunts53=zones;base.jump=zones.find(z=>z.kind==='jump')??null;
 const knots=(spec.heights??[]).map(([segment,u,z])=>[base.segments[segment].start+u*base.segments[segment].length,z]);
 const altitude=s=>{
  if(!knots.length||s<=knots[0][0])return knots[0]?.[1]??0;
  for(let i=1;i<knots.length;i++)if(s<=knots[i][0]){const [a,from]=knots[i-1],[b,to]=knots[i];return from+(to-from)*smootherstep((s-a)/(b-a));}
  return knots.at(-1)[1];
 };
 const flat=base.sample.bind(base);
 base.sample=distance=>{
  let p=flat(distance);p.z=altitude(p.s);
  for(const zone of zones){
   const [from,to]=stuntRange(zone);if(p.s<from||p.s>to)continue;
   const d=p.s-zone.start;
   if(zone.kind==='loop'){if(d>=0&&p.s<zone.end)p=wideLoopSample(p,d,zone,LOOP_LANE);}
   else if(zone.kind==='roll'){const r=rollProfile(zone,d);p.z+=zone.height*r.lift;p.stuntRoll=r.roll;}
   else if(zone.kind==='wave'){const u=d/zone.length;p.z+=zone.height*(zone.grow?.45+.55*u:1)*Math.sin(Math.PI*zone.count*u)**2;}
   else{
    if(d<0){const u=(d+zone.approach)/zone.approach;p.z+=zone.height*(-2*u**3+3*u*u)+zone.approach*zone.slope*(u**3-u*u);}
    else if(d<zone.length){p.z+=zone.height*(1-d/zone.length);p.airGap=true;}
    else p.landingWidth=1+(zone.funnelWidth-1)*(1-smootherstep((d-zone.length)/zone.landingLength));
   }
  }
  p.bridge=p.z>.08;return p;
 };
 // Crossovers stay on calm, straight road: never on a ramp, a loop or a hump.
 const free=(a,b)=>zones.every(z=>{const [c,d]=stuntRange(z);return b<c-1||a>d+1;});
 base.switches=[];
 for(const line of base.segments.filter(s=>s.type==='line'&&s.length>6)){
  for(let start=line.start+.7;start+3.2<line.start+line.length-.6;start+=.5)if(free(start,start+3.2)){base.switches.push({id:base.switches.length,start,activationEnd:start+.5,end:start+3.2});break;}
 }
 return base;
}

/** The steepest camber each corner can carry. Where a lane briefly curves the
 * other way inside the transition, gravity would push even a parked car out of
 * its slot, so that corner is flattened until every lane holds it at a standstill. */
export function safeBanks(track,limit){
 const banks={},hold=.20;track.arcBank53=banks;
 track.base.segments.forEach((segment,section)=>{
  if(segment.type!=='arc')return;
  const n=Math.max(24,Math.ceil(segment.length/.08));
  for(banks[section]=limit;banks[section]>hold;banks[section]-=.03){
   let safe=true;
   for(let i=0;i<=n&&safe;i++)for(const lane of track.lanes){
    const p=track.pose(segment.start+segment.length*i/n,lane);
    if(Math.abs(p.bank)>hold&&p.curvature*p.bank<=0){safe=false;break;}
   }
   if(safe)break;
  }
 });
 return banks;
}

export function finishAbsurd(track,spec){
 track.playground=spec;track.theme=spec.theme;track.maxBank=spec.bank;track.jump=track.base.jump;
 track.level={...track.level,name:spec.name,subtitle:spec.feature};track.landmarks=[];
 track.arcBank53=safeBanks(track,spec.bank);
 const helixes=(spec.helix??[]).map(([corner])=>track.base.segments[2*corner+1]);
 track.tunnels=track.tunnels.filter(t=>track.base.stunts53.every(z=>{const [a,b]=stuntRange(z);return t.end<a-1||t.start>b+1;})
  &&helixes.every(h=>t.end<h.start-1||t.start>h.start+h.length+1)&&track.base.sample(t.start).z<.3&&track.base.sample(t.end).z<.3);
 track.switches=track.switches.filter(g=>!track.tunnels.some(t=>g.start<t.end+.35&&g.end>t.start-.35));
 // The beach circuit stays on dry sand, in front of the sea.
 if(spec.theme==='seaside'){track.seaLevel=-.25;track.shorelineY=5;}
}
