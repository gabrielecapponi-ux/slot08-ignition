import {stuntRange} from './stunt-zones53.js';

const SPAN=3.2,PULL=.5,EVERY=9;
/** More places to pass. Old career courses offered one crossover per straight,
 * sometimes a single one in a whole lap, so a faster car had to sit in the
 * queue. This walks the finished course and adds a crossover on every calm,
 * level, open stretch that is far enough from the previous one. */
export function moreGates61(track){
 if(!track.career||!track.switches.length)return;
 const apart=(a,b,c,d,m)=>b<c-m||a>d+m,taken=[];
 for(const t of track.tunnels??[])taken.push([t.start,t.end,.4]);
 for(const z of track.base?.stunts53??[]){const [a,b]=stuntRange(z);taken.push([a,b,1.1]);}
 if(track.routes49)taken.push([track.routes49.start,track.routes49.tail63??track.routes49.end,.4]);
 if(track.fork)taken.push([track.fork.start,track.fork.end,.4]);
 if(track.pitLane)taken.push([track.pitLane.entry-2.2,track.pitLane.exit+.4,.2]);
 for(const c of [track.chicane52??[]].flat())if(Number.isFinite(c?.start))taken.push([c.start,c.end??c.start+c.length,.4]);
 const j=track.jump;if(j)taken.push([j.start-(j.approach??3),j.start+j.length+(j.landingLength??4),.6]);
 const calm=s=>track.lanes.every(lane=>{const p=track.pose(s,lane);return Math.abs(p.curvature)<.001&&Math.abs(p.bank||0)<.02&&Math.abs(p.pitch||0)<.06&&!p.loopMetric&&!p.stuntRoll&&!(p.fork?.offset>.001);});
 const gates=track.switches,near=(a,b)=>gates.some(g=>!apart(a,b,g.start,g.end,EVERY-SPAN));
 for(let s=6;s+SPAN<track.length-1.5;s+=.4){
  const e=s+SPAN;if(near(s,e)||taken.some(([a,b,m])=>!apart(s,e,a,b,m)))continue;
  let ok=true;for(let k=0;k<=10&&ok;k++)ok=calm(s+SPAN*k/10);if(!ok)continue;
  // Neighbouring crossovers alternate between the outer pairs and the centre pair.
  const before=gates.filter(g=>g.end<s).sort((a,b)=>b.start-a.start)[0]??gates.reduce((a,b)=>b.start>a.start?b:a);
  gates.push({id:200+gates.length*2+(before.id%2?0:1),start:s,activationEnd:s+PULL,end:e});
 }
 gates.sort((a,b)=>a.start-b.start);
}
