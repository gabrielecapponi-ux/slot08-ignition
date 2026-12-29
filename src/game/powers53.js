import {mod,clamp} from '../core/math.js';
import {samePhysicalLane} from '../track/routes49.js';
import {CAPTAINS} from './story53.js';
import {bossBeaten} from './arcade53.js';

/** Every power obeys one rule for the player and for the rivals: it costs energy. */
export const POWERS=Object.freeze({
 turbo:{name:'Turbo',copy:'Più spinta e più velocità per un paio di secondi.',cost:.5,active:true},
 scudo:{name:'Scudo',copy:'Per 8 secondi para la prossima uscita o il prossimo urto.',cost:.55,active:true},
 onda:{name:'Onda',copy:'Spegne il motore di chi hai davanti. Si schiva cambiando corsia.',cost:.6,active:true},
 magnete:{name:'Magnete',copy:'Per 4 secondi le curve si fanno quasi a tutto gas.',cost:.5,active:true},
 riserva:{name:'Riserva',copy:'Parti sempre con mezza energia.',active:false},
 meccanico:{name:'Meccanico lampo',copy:'Dopo un’uscita rientri quasi nella metà del tempo.',active:false},
 fantasma:{name:'Fantasma',copy:'Per 4 secondi attraversi auto e ostacoli.',cost:.6,active:true},
 turbolungo:{name:'Turbo lungo',copy:'Il turbo dura il doppio.',active:false},
 scintilla:{name:'La scintilla',copy:'Le celle caricano il doppio.',active:false}
});
export const ENERGY=Object.freeze({cell:.065,trickle:.009,draft:.05,respawn:7,spacing:.55,every:9,waveReach:8,waveTime:1.35,jam:1.15,boost:1.9,shield:8,magnet:4,ghost:4,
 skill:{pass:.22,drift:.12,lap:.16,stunt:.14},launch:{perfect:.2,good:.1}});
export function ownedPowers(results,arcade){return ['turbo',...CAPTAINS.filter((c,w)=>bossBeaten(results,w)||w<(arcade?.opened??0)).map(c=>c.power)];}
export const activePowers=owned=>owned.filter(id=>POWERS[id]?.active);
/** A shield spends itself instead of the car. Returns true when the hit was saved. */
export function absorbHit(car){
 if(!(car.shield>0)||car.airborne)return false;
 car.shield=0;car.saves=(car.saves??0)+1;car.instability=.2;car.driftAngle*=.3;car.skid=0;car.speed*=.84;return true;
}
function placeCells(track,seed){
 const cells=[],L=track.length,groups=Math.max(3,Math.round(L/ENERGY.every)),pit=track.pitLane,jump=track.jump;let state=(seed>>>0)||1,last=-1;
 const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
 const usable=s=>{const p=track.sample(s);return !p.loopMetric&&!p.stuntRoll&&!(p.fork?.offset>.001)&&!(p.route?.spread>=0)&&Math.abs(p.bank||0)<.5&&!(pit&&s>pit.entry-1&&s<pit.exit+1)&&!(jump&&s>jump.start-1.5&&s<jump.start+jump.length+3)&&s>2.5&&s<L-.6;};
 for(let g=0;g<groups;g++){
  let lane=Math.floor(random()*track.laneCount);if(lane===last)lane=(lane+1)%track.laneCount;
  for(let tries=0;tries<8;tries++){
   const s=(g+.15+random()*.6)*L/groups,spots=[0,1,2].map(i=>s+i*ENERGY.spacing);
   if(!spots.every(usable))continue;
   for(const at of spots)cells.push({s:at,lane,group:g,back:0});last=lane;break;
  }
 }
 return cells;
}
/** Energy of one race. It reads the cars and asks for effects; grip, contacts and
 * laps stay with the physics. Seeded: the same race gives the same cells. */
export class Energy53{
 constructor(track,{enabled=true,seed=1,onEvent=()=>{}}={}){
  this.track=track;this.enabled=enabled;this.onEvent=onEvent;this.waves=[];this.cells=enabled?placeCells(track,seed):[];
  let state=(seed^0x5a17)>>>0;this.random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
 }
 equip(car,{power='turbo',passives=[],plays=null,head=0}={}){
  Object.assign(car,{power:POWERS[power]?.active?power:'turbo',passives,plays,energy:this.enabled?Math.min(.9,(passives.includes('riserva')?.5:0)+head):0,cellsTaken:0,shield:0,magnet:0,jam:0,boost:0,ghost:0,saves:0,thinkPower:1.5+this.random()*2});
 }
 gain(car,amount){if(this.enabled&&car&&car.energy!=null)car.energy=clamp(car.energy+amount,0,1);}
 reward(event,car){const value=event.type==='skill'?ENERGY.skill[event.kind]:event.type==='launch'?ENERGY.launch[event.grade]:0;if(value)this.gain(car,value);}
 cost(car){return POWERS[car.power].cost;}
 ready(car){return this.enabled&&car.energy>=this.cost(car)-1e-9&&car.state==='slotted'&&car.finishedAt==null&&!(car.pit&&car.pit.phase!=='none'&&car.pit.phase!=='requested');}
 ahead(car,cars,reach){
  let found=null,best=reach;for(const other of cars){if(other===car||other.finishedAt!=null||other.state!=='slotted')continue;const gap=mod(other.distance-car.distance,this.track.length);if(gap>.3&&gap<best){best=gap;found=other;}}return found;
 }
 use(car,cars,elapsed){
  if(!this.ready(car))return false;
  const kind=car.power;let target=null;
  if(kind==='onda'){target=this.ahead(car,cars,ENERGY.waveReach);if(!target)return false;this.waves.push({from:car,to:target,lane:target.change?.to??target.lane,cast:elapsed,at:elapsed+ENERGY.waveTime});}
  car.energy-=this.cost(car);
  if(kind==='turbo')car.boost=ENERGY.boost*(car.passives.includes('turbolungo')?2:1);
  if(kind==='scudo')car.shield=ENERGY.shield;
  if(kind==='magnete')car.magnet=ENERGY.magnet;
  if(kind==='fantasma'){car.ghost=ENERGY.ghost;car.rejoinUntil=Math.max(car.rejoinUntil??0,elapsed+ENERGY.ghost);}
  this.onEvent({type:'power',kind,car,other:target});return true;
 }
 think(car,dt,cars,elapsed){
  car.thinkPower-=dt;if(car.thinkPower>0)return;car.thinkPower=.35+this.random()*.5;
  if(elapsed<4||car.state!=='slotted')return;
  if(car.plays?.length&&!car.chosen){car.power=car.plays[Math.floor(this.random()*car.plays.length)];car.chosen=true;}
  if(!this.ready(car))return;
  // Beaten by a turbo last time: he keeps his own to answer the player's.
  if(car.wary63&&car.power==='turbo'&&car.energy<.98){
   const other=cars.find(o=>!o.ai&&o.state==='slotted'&&Math.abs(o.distance-car.distance)<6);
   if(other&&!(other.boost>0)){car.thinkPower=.12;return;}
  }
  const straight=[0,1.5,3,4.5].every(m=>Math.abs(this.track.sample(car.distance+m).curvature||0)<.06),threat=this.waves.some(w=>w.to===car);
  const chased=cars.some(o=>{const gap=mod(car.distance-o.distance,this.track.length);return o!==car&&o.state==='slotted'&&gap>.3&&gap<2.2;});
  const wanted={turbo:straight&&car.speed>1.4,scudo:threat||chased||car.instability>.4,onda:!!this.ahead(car,cars,5.5),magnete:!straight&&car.speed>2,fantasma:chased}[car.power];
  if(wanted&&this.use(car,cars,elapsed))car.chosen=false;
  else if(car.energy>=1&&car.plays?.length>1)car.chosen=false;
 }
 /** Before the physics step: timers, use, and the pedal of a jammed car. */
 drive(car,input,dt,cars,elapsed){
  if(!this.enabled||car.energy==null)return input;
  for(const key of ['shield','magnet','jam','boost','ghost'])if(car[key]>0)car[key]=car.state==='slotted'?Math.max(0,car[key]-dt):0;
  if(car.state==='slotted')this.gain(car,(ENERGY.trickle+(car.draft>.5?ENERGY.draft:0))*dt);
  if(car.ai)this.think(car,dt,cars,elapsed);else if(input.usePower)this.use(car,cars,elapsed);
  return car.jam>0?{...input,throttle:Math.min(input.throttle,.22)}:input;
 }
 collect(car,before,elapsed){
  if(!this.enabled||car.state!=='slotted'||car.airborne||car.change||car.finishedAt!=null||!(car.distance>before))return;
  const L=this.track.length,from=mod(before,L),travel=car.distance-before;
  for(const cell of this.cells){
   if(cell.back>elapsed||mod(cell.s-from,L)>travel)continue;
   if(!samePhysicalLane(this.track,car,cell))continue;
   cell.back=elapsed+ENERGY.respawn;car.cellsTaken++;this.gain(car,ENERGY.cell*(car.passives.includes('scintilla')?2:1));
   this.onEvent({type:'cell',car,cell});
  }
 }
 update(elapsed){
  if(!this.waves.length)return;
  this.waves=this.waves.filter(w=>{
   if(elapsed<w.at)return w.to.finishedAt==null&&w.to.state==='slotted';
   const dodged=(w.to.change?.to??w.to.lane)!==w.lane||w.to.ghost>0,saved=!dodged&&w.to.shield>0;
   if(saved){w.to.shield=0;w.to.saves++;}else if(!dodged)w.to.jam=ENERGY.jam;
   this.onEvent({type:'wave',car:w.to,other:w.from,result:dodged?'dodged':saved?'saved':'hit'});return false;
  });
 }
}
