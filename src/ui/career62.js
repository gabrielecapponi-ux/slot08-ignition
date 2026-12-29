import {CAPTAINS,VOICES} from '../game/story53.js';
import {CAREER_WORLDS} from '../track/career50.js';
import {MEETINGS} from '../game/club.js';
import {BOSS_ROUND,bossGate,raceOpen,arcadeWorld} from '../game/arcade53.js';
import {EVENTS62,eventKind62} from '../game/events62.js';
import {stake62,categoryStage} from '../game/ladder62.js';
import {hardwareName} from '../game/workshop.js';
import {HARDWARE_LABELS51 as PART_LABEL62} from './garage-catalog51.js';
import {upgradeStage51,UPGRADE_STAGES51} from '../game/upgrade-stages51.js';
import {courseName} from '../track/championship.js';
import {starRow,powerIcon} from './icons.js';
import {portrait,points} from './arcade53.js';
import {POWERS,activePowers} from '../game/powers53.js';

export const partImage62=(key,stage,small=true)=>new URL('../../assets/parts61/'+(small?'small/':'')+key+'-'+stage+'.webp',import.meta.url).href;
export const previewImage62=id=>new URL('../../assets/previews62/'+String(id).padStart(2,'0')+'.webp',import.meta.url).href;
/** The championship is a slot track: ten stops on one rail, wide and tall. */
const WIDE=[[5,88],[29,88],[54,88],[80,84],[74,50],[50,50],[26,50],[11,18],[42,12],[82,10]];
const TALL=[[10,92],[48,92],[88,86],[74,64],[36,66],[10,54],[28,36],[68,40],[90,20],[48,9]];
export function railPath(stops,steps=14){
 const at=i=>stops[Math.max(0,Math.min(stops.length-1,i))],out=[];
 for(let i=0;i<stops.length-1;i++)for(let k=0;k<steps;k++){const t=k/steps,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];out.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}
 out.push(stops.at(-1));return out;
}
const line=list=>list.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join('');

export class Career62{
 constructor({session,profile,select,world,power,reduced=()=>false}){
  Object.assign(this,{session,profile,reduced});this.app=document.getElementById('app');this.home=document.querySelector('#lobby .hero-actions');
  const node=document.createElement('section');node.id='career62';node.hidden=true;node.setAttribute('aria-label','Campionato');
  node.innerHTML=`<img class="c62-sky" alt=""><div class="c62-shade"></div>
<div class="c62-map"><header><button class="c62-step" data-step="-1" aria-label="Mondo precedente"></button><div><h2></h2><p></p></div><button class="c62-step" data-step="1" aria-label="Mondo successivo"></button></header>
<div class="c62-track"><svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path class="c62-bed"/><path class="c62-lip"/><path class="c62-road"/><path class="c62-done"/><path class="c62-rail"/><path class="c62-slot"/></svg><i class="c62-car" aria-hidden="true"><svg viewBox="0 0 40 20"><path class="body" d="M4 3h22l10 4v6l-10 4H4L1 14V6z"/><path class="glass" d="M12 5h9l4 2v6l-4 2h-9z"/><path class="light" d="M35 7l3 1v1h-3zM35 13l3-1v-1h-3z"/></svg></i><ol></ol></div>
<footer><div class="c62-powers" role="group" aria-label="Potere in gara"></div></footer></div>
<aside class="c62-card"><div class="c62-photo"><img alt=""><span class="c62-kind"></span><span class="c62-stars"></span></div><div class="c62-body"><h3></h3><p class="c62-goal"></p>
<div class="c62-stake" hidden><img class="part" alt=""><div><strong></strong><span></span></div><img class="who" alt=""></div>
<div class="c62-force"><div><span>Tu</span><b></b></div><meter min="0" max="100"></meter><div><span>Griglia</span><b></b></div></div><p class="c62-tip"></p></div><div class="c62-go"></div></aside>`;
  document.getElementById('lobby').prepend(node);this.node=node;this.q=s=>node.querySelector(s);
  const list=this.q('ol');list.innerHTML=Array.from({length:10},(_,i)=>`<li><button data-stop="${i}"></button></li>`).join('');
  list.addEventListener('click',e=>{const b=e.target.closest('[data-stop]');if(b&&b.getAttribute('aria-disabled')!=='true')select(this.world*10+Number(b.dataset.stop));else if(b)this.hint(Number(b.dataset.stop));});
  for(const b of node.querySelectorAll('.c62-step'))b.addEventListener('click',()=>world(this.world+Number(b.dataset.step)));
  this.q('.c62-powers').addEventListener('click',e=>{const b=e.target.closest('[data-power]');if(b)power(b.dataset.power);else if(e.target.closest('[data-school]'))document.getElementById('tutorial-start').click();});
  this.wide=matchMedia('(orientation:landscape)');this.wide.addEventListener('change',()=>this.draw());this.draw();
 }
 draw(){
  this.stops=this.wide.matches?WIDE:TALL;this.path=railPath(this.stops);const d=line(this.path);
  for(const c of ['bed','lip','road','rail','slot'])this.q('.c62-'+c).setAttribute('d',d);
  this.node.querySelectorAll('li').forEach((li,i)=>{li.style.left=this.stops[i][0]+'%';li.style.top=this.stops[i][1]+'%';});
  this.paintDone();this.park(this.round??0,true);
 }
 paintDone(){const n=(this.done??0)*14;this.q('.c62-done').setAttribute('d',n?line(this.path.slice(0,n+1)):'');}
 /** The car drives along the rail to the race you pick. */
 park(round,now=false){
  const car=this.q('.c62-car'),to=round*14,from=this.at??to;cancelAnimationFrame(this.ride);
  const put=v=>{const i=Math.min(this.path.length-2,Math.floor(v)),f=v-i,a=this.path[i],b=this.path[i+1],box=this.q('.c62-track').getBoundingClientRect(),x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,back=this.heading<0?Math.PI:0;
   this.at=v;car.style.left=x+'%';car.style.top=y+'%';car.style.rotate=(Math.atan2((b[1]-a[1])*(box.height||1),(b[0]-a[0])*(box.width||1))+back)+'rad';};
  this.heading=to<from?-1:1;if(now||this.reduced()||from===to){this.heading=1;put(to);return;}
  const start=performance.now(),time=Math.min(1100,260+Math.abs(to-from)*11);
  const run=t=>{const k=Math.min(1,(t-start)/time),e=k<.5?2*k*k:1-(2-2*k)**2/2;put(from+(to-from)*e);if(k<1)this.ride=requestAnimationFrame(run);else{this.heading=1;put(to);}};this.ride=requestAnimationFrame(run);
 }
 hint(round){
  const captain=CAPTAINS[this.world],gate=bossGate(this.profile.data.results,this.profile.data.arcade53,this.world);
  this.q('.c62-tip').textContent=round===BOSS_ROUND?`${captain.name} accetta il duello a ${points(gate.gate)} punti: te ne mancano ${points(gate.missing)}.`:`Prima finisci la gara ${round}.`;
 }
 refresh(){
  const s=this.session,event=s.meeting,on=!!event;this.app.dataset.career62=String(on);this.node.hidden=!on;
  const start=document.getElementById('start');if(on)this.q('.c62-go').append(start);else if(!this.home.contains(start))this.home.append(start);
  if(!on)return;
  const {world,round}=event,data=this.profile.data,book=data.arcade53,info=CAREER_WORLDS[world],captain=CAPTAINS[world],gate=bossGate(data.results,book,world),fresh=this.world!==world;
  this.world=world;this.round=round;this.node.style.setProperty('--world',info.accent);this.node.style.setProperty('--you',data.appearance.paint);
  if(fresh){this.at=undefined;const sky=this.q('.c62-sky');sky.src=info.card.replace('/cards/','/mobile/');}
  this.q('h2').textContent=info.name;
  this.q('header p').textContent=gate.beaten?`${captain.name} battuto. Mondo ${world+1} di 8`:gate.open?`${captain.name} ti aspetta. Mondo ${world+1} di 8`:`${points(gate.points)} punti su ${points(gate.gate)} per sfidare ${captain.name}`;
  const [back,next]=this.node.querySelectorAll('.c62-step');back.disabled=world===0;next.disabled=world>=arcadeWorld(data.results,book);
  let done=0;
  this.node.querySelectorAll('[data-stop]').forEach((b,i)=>{
   const id=world*10+i,open=raceOpen(data.results,book,id),stars=data.results[id]||0,score=book.scores[id]||0,boss=i===BOSS_ROUND,kind=EVENTS62[eventKind62(MEETINGS[id])],stake=stake62(MEETINGS[id]);
   if(score&&done===i)done=i+1;b.dataset.round=id;b.className=(boss?'boss ':'')+(score?'done ':'')+(stake&&!book.parts62?.[id]?'prize ':'')+(open?'':'shut');b.setAttribute('aria-disabled',String(!open));b.setAttribute('aria-pressed',String(i===round));
   b.setAttribute('aria-label',`${boss?'Duello con '+captain.name:'Gara '+(i+1)}, ${kind.name}, ${courseName(id)}${open?stars?', '+stars+' stelle':'':', bloccata'}`);
   b.innerHTML=boss?`<img src="${portrait(captain.id)}" alt="">`:`<b>${i+1}</b>${stars?`<em>${'★'.repeat(stars)}</em>`:''}`;
  });
  this.done=Math.min(9,done);this.paintDone();this.park(round,fresh);
  this.card(event);this.powers();
 }
 powers(){
  const p=this.profile,kit=p.arcadeKit,owned=activePowers(p.powers);
  const rookie=!p.data.tutorial&&!p.data.clubWins;
  this.q('.c62-powers').innerHTML=(rookie?'<button class="c62-school" data-school>Scuola guida</button>':'')+owned.map(id=>`<button data-power="${id}" aria-pressed="${kit.power===id}" title="${POWERS[id].copy}">${powerIcon(id)}<span>${POWERS[id].name}</span></button>`).join('');
 }
 card(event){
  const s=this.session,p=this.profile,id=s.clubRound,kind=EVENTS62[s.event62],captain=CAPTAINS[event.world],boss=event.round===BOSS_ROUND;
  const photo=this.q('.c62-photo img');photo.onerror=()=>{photo.onerror=null;photo.src=CAREER_WORLDS[event.world].card;};if(photo.dataset.id!==String(id)){photo.dataset.id=id;photo.src=previewImage62(id);}
  this.q('.c62-kind').textContent=kind.name;this.q('.c62-stars').innerHTML=starRow(p.data.results[id]||0);
  this.q('h3').textContent=boss?captain.name:courseName(id);this.q('.c62-goal').textContent=kind.goal+'. '+kind.short;
  const stake=s.stake,box=this.q('.c62-stake');box.hidden=!stake;
  if(stake){
   const won=!!p.data.arcade53.parts62?.[id],level=p.hardwareLevel(stake.key),stage=Math.min(6,upgradeStage51(level)+1),full=!won&&stage>stake.stage,show=won?upgradeStage51(level):full?stage-1:stage;
   box.dataset.state=won?'won':full?'full':'open';box.querySelector('.part').src=partImage62(stake.key,Math.max(1,show));
   box.querySelector('strong').textContent=won?PART_LABEL62[stake.key]+': tuo':full?'Crediti in palio':hardwareName(stake.key,UPGRADE_STAGES51[stage]);
   box.querySelector('span').textContent=won?`Vinto a ${stake.rival}`:full?`Hai già il massimo di ${CAREER_WORLDS[event.world].name}`:`${PART_LABEL62[stake.key]}. Lo monta ${stake.rival}: arrivagli davanti, sul podio`;
   const face=box.querySelector('.who');face.src=portrait(stake.rival.toLowerCase());face.style.setProperty('--voice',VOICES[stake.rival.toLowerCase()]?.color??'#fff');
  }
  const me=s.player.strength,grid=s.cars.filter(c=>c.ai).map(c=>c.strength),mean=Math.round(grid.reduce((a,b)=>a+b,0)/grid.length),gap=me-mean,values=this.node.querySelectorAll('.c62-force b');
  values[0].textContent=me;values[1].textContent=mean;const bar=this.q('.c62-force meter');bar.value=Math.max(4,Math.min(96,50+gap*1.4));bar.setAttribute('aria-label','Confronto di forza');
  this.q('.c62-force').dataset.side=gap>8?'ahead':gap<-8?'behind':'even';
  this.q('.c62-tip').textContent=gap<-14?'Auto debole per questa griglia: vinci un pezzo o passa in garage.':gap<-8?'Sulla carta sono più forti. Conta la guida.':gap>8?'Parti favorito: punta a tre stelle.':'Forze pari: decide chi guida.';
 }
}
/** What the category lets you mount today, in words, for the garage. */
export const categoryNote62=world=>`Categoria ${CAREER_WORLDS[world].name}: ricambi fino allo stadio ${categoryStage(world)} di 6`;
