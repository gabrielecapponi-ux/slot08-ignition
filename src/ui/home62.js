import {CAPTAINS} from '../game/story53.js';
import {CAREER_WORLDS} from '../track/career50.js';
import {MEETINGS} from '../game/club.js';
import {BOSS_ROUND,bossGate,raceOpen,arcadeWorld} from '../game/arcade53.js';
import {EVENTS62,eventKind62} from '../game/events62.js';
import {stake62} from '../game/ladder62.js';
import {upgradeStage51} from '../game/upgrade-stages51.js';
import {courseName} from '../track/championship.js';
import {HARDWARE_LABELS51} from './garage-catalog51.js';
import {previewImage62,partImage62} from './career62.js';
import {portrait,points} from './arcade53.js';

/** The race that moves the story on: first one never scored, then the duel. */
export function nextRace62(data){
 const world=arcadeWorld(data.results,data.arcade53);
 for(let i=0;i<10;i++){const id=world*10+i;if(!data.arcade53.scores[id]&&raceOpen(data.results,data.arcade53,id))return id;}
 let best=world*10;for(let i=0;i<9;i++){const id=world*10+i;if(raceOpen(data.results,data.arcade53,id)&&(data.arcade53.scores[id]||0)<(data.arcade53.scores[best]||0))best=id;}return best;
}
/** Home: where you are, what comes next, what is at stake. One screen. */
export class Home62{
 constructor(profile,open){
  this.profile=profile;const hero=document.querySelector('#mode-home .paddock-hero');
  hero.insertAdjacentHTML('beforeend','<img id="sky62" alt="" hidden><button id="next62" type="button"><img class="photo" alt="" width="640" height="360"><span class="copy"><em></em><strong></strong><small></small></span><img class="part" alt="" width="200" height="150"></button><ol id="worlds62" aria-label="I tuoi mondi"></ol>');
  this.next=document.getElementById('next62');this.worlds=document.getElementById('worlds62');
  this.next.addEventListener('click',()=>open(this.id));
  const photo=this.next.querySelector('.photo');photo.onerror=()=>{const card=CAREER_WORLDS[MEETINGS[this.id].world].card;if(!photo.src.endsWith(card.split('/').pop()))photo.src=card;};
 }
 render(){
  const d=this.profile.data,id=this.id=nextRace62(d),{world,round}=MEETINGS[id],info=CAREER_WORLDS[world],captain=CAPTAINS[world],gate=bossGate(d.results,d.arcade53,world),boss=round===BOSS_ROUND,stake=stake62(MEETINGS[id]),won=d.arcade53.parts62?.[id];
  const hero=this.next.parentElement;hero.style.setProperty('--world',info.accent);
  // A new driver sees the film; whoever is racing sees the world they are in.
  const sky=document.getElementById('sky62');sky.hidden=!d.clubWins;hero.dataset.returning=String(!!d.clubWins);if(d.clubWins){const src=info.card.replace('/cards/','/mobile/');if(sky.getAttribute('src')!==src)sky.src=src;}
  if(d.clubWins){hero.querySelector('h1').textContent=info.name;hero.querySelector('.paddock-heading>p:last-of-type').textContent=gate.beaten?captain.name+' è battuto: il campionato è tuo.':gate.open?captain.name+' ti aspetta per il duello.':points(gate.points)+' punti su '+points(gate.gate)+' per sfidare '+captain.name+'.';}
  this.next.querySelector('.photo').src=previewImage62(id);
  this.next.querySelector('em').textContent=EVENTS62[eventKind62(MEETINGS[id])].name;this.next.querySelector('strong').textContent=boss?'Contro '+captain.name:courseName(id);
  const part=this.next.querySelector('.part');part.hidden=!stake||!!won;
  this.next.querySelector('small').textContent=stake&&!won?`In palio: ${HARDWARE_LABELS51[stake.key].toLowerCase()} di ${stake.rival}`:boss?'In palio: il prossimo mondo':'Gara '+(round+1)+' di 10';
  if(stake&&!won)part.src=partImage62(stake.key,Math.min(stake.stage,upgradeStage51(this.profile.hardwareLevel(stake.key))+1));
  this.worlds.innerHTML=CAPTAINS.map((c,i)=>{const beaten=bossGate(d.results,d.arcade53,i).beaten,state=beaten?'beaten':i===world?'now':i<world?'open':'shut',name=CAREER_WORLDS[i].name;return `<li data-state="${state}"><img src="${portrait(c.id)}" alt="${c.name}, ${name}${beaten?', battuto':state==='shut'?', chiuso':''}" width="64" height="64">${d.arcade53.allies?.[c.id]===true?'<b>in squadra</b>':''}</li>`;}).join('');
 }
}
