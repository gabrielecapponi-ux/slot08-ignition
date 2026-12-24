import {clamp,smootherstep} from '../core/math.js';
import {stuntCircuit,safeBanks} from './absurd53.js';
import {stuntRange} from './stunt-zones53.js';

/** Eighty authored circuits. Each row reads: front straight | return leg | home straight | spiral turns.
 * Ln = n loops in a row, Rn = n barrel rolls in a row, I = a stretch upside down,
 * Wn = n steep humps, J = a leap over a missing piece of road. */
const PLANS=[
 ['L1|gomito|W2','W3|esse|R1','J|gomito|L1','L1|scala|R1','R1|doppio|W3','J L1|esse|R1','L2|gomito|I','W3|saetta|L1','J|doppio|L2','L1 R1|scala|L1'],
 ['L2|gomito|R1','R1|saetta|L1','J R1|scala|W3','L3|esse|R1','I|doppio|L1','J L1|gomito|L2','R2|scala|L1','L1 W3|saetta|R1','J|esse|L3','L2 R1|doppio|I'],
 ['L1|gomito|R1|1','W4|esse|L2','J|saetta|R1','R1|scala|L2','L1|doppio|I','J W3|gomito|L1','I|esse|L1|2','L2|saetta|W3','J L1|scala|R1','R2|doppio|L2|2'],
 ['J L1|gomito|','L2|esse|','J R1|doppio|','L1 R1|esse|','R1 W3|gomito|','J L2|doppio|','I L1|esse|','L3|gomito|','J W3 L1|doppio|','L2 R2|esse|'],
 ['J L1|gomito|R1','R1 L1|scala|W3','J|saetta|L2','L2|doppio|R2','I|esse|L2','J R1|scala|L1','L3|saetta|R1','W4|doppio|L2','J L2|gomito|I','L1 R1|scala|L2'],
 ['L2|gomito|R1','L1 R1|esse|L1','I|saetta|L2','L3|scala|R1','R2|doppio|L2','L2 I|gomito|L2','R1 L1|saetta|R1','L2|scala|I','L4|doppio|R2','L2 R1|saetta|L3'],
 ['L1|gomito|R1|1','R1|esse|L1|1','L2|doppio|W3|1','I|gomito|L1|2','L1|saetta|R1|1','R2|esse|L1|2','L3|gomito|I|1','W4|doppio|L2|2','L1 R1|saetta|L1|1','L2|doppio|R2|3'],
 ['J L1|gomito|R1|1','L2|scala|R1','J R1|saetta|L2','I L1|doppio|W3','R2|esse|L2|2','J L2|scala|I','L3|saetta|R2','W4|doppio|L2|1','J L1 R1|gomito|L2','L2 I|doppio|L3|2']
];
const many=['','','Doppio ','Triplo ','Quadruplo '];
const LEGS={gomito:'tornante a gomito',doppio:'due tornanti a gomito',esse:'esse strette',scala:'scala di tornanti',saetta:'zeta a saetta'};
function label(kind,n){
 if(kind==='L')return n>1?many[n]+'giro della morte':'Giro della morte';
 if(kind==='R')return n>1?many[n]+'avvitamento':'Avvitamento';
 if(kind==='I')return 'Rettilineo a testa in giù';
 if(kind==='W')return n+' gobbe';
 return 'Salto nel vuoto';
}
const lower=(text,i)=>i?text[0].toLowerCase()+text.slice(1):text;
function parse(world,round){
 const [front,leg,home='',helix='0']=PLANS[world][round].split('|');
 const list=text=>text.split(' ').filter(Boolean).map(t=>[t[0],Number(t[1]??1)]);
 return {front:list(front),leg,home:list(home),helix:Number(helix)};
}
export function careerFeature58(world,round){
 const plan=parse(world,round),parts=[];
 if(plan.helix)parts.push(plan.helix>1?'Spirale di '+plan.helix+' giri':'Spirale');
 for(const [kind,n] of [...plan.front,...plan.home])parts.push(label(kind,n));
 return [...new Set([...parts,LEGS[plan.leg]])].map(lower).join(' · ');
}

const GAP=2.4;
/** Module sizes grow through the career: wider loops, longer leaps, tighter bends. */
function module58([kind,n],level){
 if(kind==='L'){const radius=1.18+.42*level;return {length:7*radius/1.15*n,make:o=>[o,'loop',{count:n,radius}]};}
 if(kind==='R'){const length=n>1?10.5*n:13;return {length,make:o=>[o,'roll',{length,height:n>1?1.5:1.3,turns:n}]};}
 if(kind==='I')return {length:18,make:o=>[o,'roll',{length:18,height:1.25,hold:.42}]};
 if(kind==='W'){const length=n*6.6;return {length,make:o=>[o,'wave',{length,count:n,height:.8+.4*level,grow:n>2}]};}
 const length=.7+.7*level,height=.6+.45*level,approach=9;
 return {length:approach+length+5,make:o=>[o+approach,'jump',{length,height,approach,slope:.12,runUp:14,minSpeed:2.1+.85*level}]};
}
function chain(list,level){let at=0;return {items:list.map(entry=>{const m=module58(entry,level),from=at;at+=m.length+GAP;return {m,from};}),length:Math.max(0,at-GAP)};}

export function careerSpec58(course){
 const {world,round,playground}=course,plan=parse(world,round),level=clamp((world*10+round)/79,0,1),sea=playground==='seaside';
 const front=chain(plan.front,level),home=chain(plan.home,level),turns=plan.helix;
 const wide=2.7,tight=1.85-.5*level,step=2*tight/.76,H=sea?9.5:['scala','saetta'].includes(plan.leg)?11.5:9+(round%3)*.7;
 // Points of the return leg, measured leftwards from where it begins.
 const low=sea?-2.5:-3.6,leg={
  gomito:{width:step,points:[[0,H],[0,low],[step,low],[step,H]],radii:[2.1,tight,tight,2.1],end:H},
  doppio:{width:3*step+1.2,points:[[0,H],[0,low],[step,low],[step,H-.2],[2*step+1.2,H-.2],[2*step+1.2,low+1],[3*step+1.2,low+1],[3*step+1.2,H]],radii:[2.1,tight,tight,1.7,1.7,tight,tight,2.1],end:H},
  esse:{width:16,points:[[1,H],[5,low+1],[9,H-1.2],[13,low+2],[16,H]],radii:[2,tight,tight,tight,2],end:H},
  scala:{width:14,points:[[14,H],[14,H-step],[1,H-step],[1,H-2*step]],radii:[tight,tight,tight,tight],end:H-2*step},
  saetta:{width:15,points:[[15,H],[0,H-4.4],],radii:[tight*.92,tight*.92],end:H-8.8}
 }[plan.leg];
 const spiral=turns?3.7:0,merge=10.5+(round%3)*2.6,first=10.6,lead=turns?10.5:5.2;
 // The leg may double back, so its home straight begins at the furthest point it leaves from.
 const back=['scala','saetta'].includes(plan.leg)?1:leg.width;
 const need=Math.max(first+front.length+(turns?spiral+6.5:sea?8.5:4)+wide*2,lead+back+merge+(home.length?home.length+GAP:3)+wide*2+2.5,lead+leg.width+8);
 const L=need/2,x0=L-lead;
 const points=[[-L,-8],[L,-8],[L,H],...leg.points.map(([x,y])=>[x0-x,y]),[-L,leg.end]];
 const radius=[wide,turns?spiral:wide,turns?3:wide,...leg.radii,wide];
 const homeLine=2*(points.length-2);
 const stunts=front.items.map(({m,from})=>[0,...m.make(first+from)]);
 const lift=turns?1+2.05*turns:0,lastLeg=2*(points.length-2)-1;
 const heights=turns?[[1,0,0],[1,1,lift],[3,1,lift],[lastLeg,0,0]]:[];
 return {theme:playground,points,radius,helix:turns?[[0,turns]]:[],heights,stunts,homeLine,home,
  bank:.26+.22*level,ridge:!turns&&!sea&&round>=3?.5+.9*level:0,leg:[3,lastLeg]};
}

export function careerBase58(course){
 const spec=careerSpec58(course);
 // The merge comes first on the home straight; its stunts end just before the last bend.
 const line=stuntCircuit({...spec,stunts:[]}).segments[spec.homeLine],at=line.length-2.2-spec.home.length;
 const stunts=[...spec.stunts,...spec.home.items.map(({m,from})=>[spec.homeLine,...m.make(at+from)])];
 const base=stuntCircuit({...spec,stunts});
 if(spec.helix.length)base.spiral=base.segments[1];
 const from=base.segments[spec.leg[0]].start,to=base.segments[spec.leg[1]].start+base.segments[spec.leg[1]].length;
 const sea=course.playground==='seaside',inner=base.sample;
 if(sea||spec.ridge)base.sample=distance=>{
  const p=inner(distance);
  if(sea)p.z-=1.85*smootherstep(clamp((p.y-5)/4.2,0,1));
  else if(p.s>from&&p.s<to){const u=(p.s-from)/(to-from);p.z+=spec.ridge*smootherstep(clamp(Math.min(u,1-u)*3,0,1));}
  p.bridge=p.z>.08;return p;
 };
 base.bank58=spec.bank;return base;
}

/** Roofs, gates and portals leave every acrobatic section, and the spiral, alone. */
export function clearStunts58(track){
 const base=track.base;if(!base?.stunts53)return;
 const ranges=base.stunts53.map(stuntRange),free=t=>ranges.every(([a,b])=>t.end<a-1||t.start>b+1);
 const helix=base.spiral,off=t=>!helix||t.end<helix.start-1||t.start>helix.start+helix.length+1;
 track.tunnels=track.tunnels.filter(t=>t.transparent||free(t)&&off(t));track.landmarks=(track.landmarks??[]).filter(t=>t.kind==='glass-tube'||free(t)&&off(t));
 track.switches=track.switches.filter(g=>free(g)&&!track.tunnels.some(t=>g.start<t.end+.35&&g.end>t.start-.35));
}
export function finishCareer58(track){track.jump=track.base.jump;track.maxBank=track.base.bank58;track.arcBank53=safeBanks(track,track.maxBank);clearStunts58(track);}
