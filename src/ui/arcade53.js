import {CAPTAINS,PROLOGUE,VOICES,captainByName} from '../game/story53.js';
import {POWERS,activePowers} from '../game/powers53.js';
import {bossGate,isBossRace,BOSS_ROUND} from '../game/arcade53.js';
import {Film54} from './film54.js';
const $=id=>document.getElementById(id);
const ALERT={scossa:'#ffe14a',blackout:'#8fb6ff',olio:'#ff9b4a',blocchi:'#ff6a5c',biglia:'#6fd0ff'};
export const portrait=id=>new URL('../../assets/story53/'+id+'.webp?v=56.0.0',import.meta.url).href;
export const points=n=>n.toLocaleString('it-IT',{useGrouping:'always'});
const GLYPH={turbo:'M13 2 4 14h6l-1 8 9-12h-6z',scudo:'M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5z',onda:'M3 12a9 9 0 0 1 18 0M6.500 14a5.500 5.500 0 0 1 11 0M10 16a2 2 0 0 1 4 0',magnete:'M5 3h4v9a3 3 0 0 0 6 0V3h4v9a7 7 0 0 1-14 0zM5 7h4M15 7h4',riserva:'M7 5h10v16H7zM10 2h4v3M9.500 13h5M12 10.500v5',meccanico:'M14 6a4 4 0 0 0 5 5l-9 9a2.500 2.500 0 0 1-4-4l9-9zM14 6l3-3',fantasma:'M5 21V11a7 7 0 0 1 14 0v10l-3-2-2 2-2-2-2 2-2-2zM9.500 11h.1M14.500 11h.1',turbolungo:'M11 3 4 13h5l-1 7 7-10h-5zM17 6l3 6-3 6',scintilla:'M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z'};
export const glyph=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[id]}"/></svg>`;

/** Scenes, race radio, duel board and the power button. It listens and shows:
 * every decision stays in the race session and in the profile. */
export class Arcade53{
 constructor({session,profile,input,reduced=()=>false,film={}}){
  Object.assign(this,{session,profile,input,reduced});this.quiet=0;this.sides=new Map();this.shown={};
  const scene=document.createElement('dialog');scene.id='story53';scene.setAttribute('aria-labelledby','story-name53');
  scene.innerHTML='<img alt="" width="640" height="640"><div class="story-card53"><strong id="story-name53"></strong><p aria-live="polite"></p><div class="story-gift53" hidden></div><div class="story-actions53"><button class="story-skip53">Salta</button><button class="primary story-next53">Avanti</button></div></div>';
  document.body.append(scene);this.scene=scene;this.film=new Film54({names:VOICES,...film});
  const step=()=>this.step();scene.querySelector('.story-next53').addEventListener('click',step);scene.querySelector('.story-skip53').addEventListener('click',()=>this.close());scene.addEventListener('cancel',e=>{e.preventDefault();this.close();});
  $('race-hud').insertAdjacentHTML('afterbegin','<div id="alert54" role="status" hidden><b></b><span></span></div><div id="duel53" hidden><span class="duel-you53">Tu</span><span class="duel-gap53" aria-live="off"></span><span class="duel-boss53"><b></b><img alt="" width="80" height="80"></span><i></i><i></i><i></i></div><div id="radio53" role="status" hidden><img alt="" width="96" height="96"><p><b></b><span></span></p></div>');
  const power=document.createElement('button');power.id='power53';power.type='button';power.innerHTML='<span class="power-ring53"></span><span class="power-icon53"></span><span class="power-name53"></span>';
  $('lane').before(power);this.button=power;
  const press=e=>{e.preventDefault();if(input.canDrive()){input.states[0].requestPower();}};
  power.addEventListener('pointerdown',press);input.keepGas?.(power);power.addEventListener('click',e=>{if(e.detail===0)press(e);});power.addEventListener('touchstart',e=>{if(e.cancelable&&input.canDrive())e.preventDefault();},{passive:false});
  $('world-atlas').insertAdjacentHTML('afterend','<section id="arcade-panel53" hidden><button id="boss-card53"><img alt="" width="160" height="160"><span><small></small><strong></strong><em></em><meter min="0"></meter></span></button><div id="power-shelf53"><h3>Il tuo potenziamento</h3><div></div><p></p></div></section>');
  $('power-shelf53').addEventListener('click',e=>{const b=e.target.closest('[data-power53]');if(b&&profile.equipPower(b.dataset.power53)){if(session.status==='ready')session.energy?.equip(session.player,profile.arcadeKit);this.lobby();}});
 }
 play(lines,gift=null){
  if(!lines.length)return Promise.resolve();
  this.lines=lines;this.index=-1;this.gift=gift;this.step();this.scene.showModal();this.scene.querySelector('.story-next53').focus();
  return new Promise(done=>{this.done=done;});
 }
 step(){
  if(++this.index>=this.lines.length){this.close();return;}
  const {who,text}=this.lines[this.index],voice=VOICES[who],last=this.index===this.lines.length-1,node=this.scene.querySelector('.story-gift53');
  const face=this.scene.querySelector('img');if(face.dataset.who!==who){face.dataset.who=who;face.src=portrait(who);}
  this.scene.style.setProperty('--voice',voice.color);$('story-name53').textContent=voice.name;this.scene.querySelector('p').textContent=text;
  node.hidden=!(last&&this.gift);if(!node.hidden)node.innerHTML=glyph(this.gift)+`<span><b>${POWERS[this.gift].name}</b>${POWERS[this.gift].copy}</span>`;
  this.scene.querySelector('.story-next53').textContent=last?this.gift?'Prendilo':'In pista':'Avanti';this.scene.querySelector('.story-skip53').hidden=last;
 }
 close(){if(!this.scene.open)return;this.scene.close();const done=this.done;this.done=null;done?.();}
 /** What must be told before the lights of this race, once each. */
 async briefing(){
  const s=this.session,seen=this.profile.data.arcade53.seen;if(!s.meeting)return;
  const {world}=s.meeting,captain=CAPTAINS[world],lines=[],keys=[],film=id=>this.reduced()?false:this.film.play(id);let duelled=false;
  if(world===0&&!seen.prologue)await film('prologo');
  if(world===0&&!seen.prologue){lines.push(...PROLOGUE);keys.push('prologue');}
  if(!seen['intro'+world]){lines.push(...captain.intro);keys.push('intro'+world);}
  if(isBossRace(s.meeting)){
   if(!seen['duel'+world]){duelled=true;keys.push('duel'+world);}
   else if(!(this.profile.data.results[world*10+BOSS_ROUND]>=2)){const [won,lost]=this.profile.data.arcade53.rivals[captain.id]??[0,0];lines.push({who:captain.id,text:lost>won?`Rivincita? Siamo ${lost} a ${won} per me.`:`Siamo ${won} a ${lost} per te. Per ora.`});}
  }
  // The film already speaks the first line of the challenge.
  if(duelled){if(lines.length)await this.play(lines);lines.length=0;lines.push(...captain.duel.slice(await film(captain.id+'-sfida')?1:0));}
  if(!lines.length&&!keys.length)return;
  if(lines.length)await this.play(lines);for(const key of keys)this.profile.see(key);
 }
 async epilogue(result){
  const a=result?.arcade;if(!a?.boss)return;const captain=CAPTAINS[a.world];
  if(a.firstWin){const seen=captain.id!=='zero'&&!this.reduced()&&await this.film.play(captain.id+'-vinto');await this.play(captain.win.slice(seen?1:0),captain.power);if(captain.id==='zero'&&!this.reduced())await this.film.play('finale');this.profile.see('win'+a.world);}
  else if(!a.bossWon)await this.play(captain.lose);
 }
 say(id,text,time=2600){
  const now=performance.now();if(now<this.quiet)return;this.quiet=now+Math.max(4800,time);
  const node=$('radio53'),voice=VOICES[id];node.querySelector('img').src=portrait(id);node.querySelector('b').textContent=voice.name;node.querySelector('span').textContent=text;node.style.setProperty('--voice',voice.color);node.hidden=false;this.until=now+time;
 }
 voice(car,kind){const captain=captainByName(car?.name);if(captain&&captain.radio[kind])this.say(captain.id,captain.radio[kind]);}
 event(e){
  const s=this.session,me=s.player;
  if(e.type==='chaos'&&e.phase==='warning'){const n=$('alert54');n.hidden=true;n.querySelector('b').textContent=e.title;n.querySelector('span').textContent=e.advice;n.style.setProperty('--alert',ALERT[e.kind]);void n.offsetWidth;n.hidden=false;this.alertUntil=performance.now()+2300;}
  if(e.type==='chaos-hit'&&e.car===me&&e.saved)s.toast('SCUDO! '+e.label+' PARATO');
  if(['reset','finish'].includes(e.type)&&$('alert54'))$('alert54').hidden=true;
  if(e.type==='reset'){this.sides.clear();this.quiet=0;if($('radio53'))$('radio53').hidden=true;return;}
  if(!s.energy?.enabled)return;
  if(e.type==='derail'){if(e.car.ai)this.voice(e.car,'crash');else{const near=s.cars.filter(c=>c.ai).sort((a,b)=>Math.abs(a.distance-me.distance)-Math.abs(b.distance-me.distance))[0];this.voice(near,'taunt');}}
  if(e.type==='boss-phase'&&e.phase===2){this.quiet=0;this.voice(e.car,'rage');}
  if(e.type==='power'){
   if(e.car===me)s.toast(POWERS[e.kind].name.toUpperCase()+(e.kind==='onda'?' · verso '+e.other.name:'!'));
   else if(e.other===me)s.toast('ONDA IN ARRIVO · CAMBIA CORSIA');
  }
  if(e.type==='wave'){if(e.car===me)s.toast({hit:'MOTORE SPENTO',saved:'SCUDO! Onda parata',dodged:'ONDA SCHIVATA!'}[e.result]);else if(e.other===me)s.toast({hit:e.car.name+' È RIMASTO SENZA MOTORE',saved:e.car.name+' HA PARATO L’ONDA',dodged:e.car.name+' HA SCHIVATO L’ONDA'}[e.result]);}
 }
 /** The game loop counts in seconds; this clock, like the radio, in milliseconds. */
 frame(now=performance.now()){
  if(this.alertUntil&&now>this.alertUntil){this.alertUntil=0;$('alert54').hidden=true;}
  const s=this.session,me=s.player,on=!!s.energy?.enabled&&!s.isLocal,app=$('app');
  if(this.shown.on!==on){this.shown.on=on;this.button.hidden=!on;app.dataset.power=String(on);}
  if(!on||!['running','countdown','paused'].includes(s.status)){if(!$('duel53').hidden)$('duel53').hidden=true;if(!$('radio53').hidden)$('radio53').hidden=true;return;}
  if(this.until&&now>this.until){this.until=0;$('radio53').hidden=true;}
  const level=Math.round(me.energy*50)/50,ready=s.energy.ready(me)&&s.status==='running',live=me.boost>0||me.shield>0||me.magnet>0||me.ghost>0;
  if(this.shown.level!==level){this.shown.level=level;this.button.style.setProperty('--energy',level);}
  if(this.shown.power!==me.power){this.shown.power=me.power;this.button.querySelector('.power-icon53').innerHTML=glyph(me.power);this.button.querySelector('.power-name53').textContent=POWERS[me.power].name;this.button.style.setProperty('--cost',POWERS[me.power].cost);}
  const state=live?'live':ready?'ready':'charging';if(this.shown.state!==state){this.shown.state=state;this.button.dataset.state=state;this.button.setAttribute('aria-label',POWERS[me.power].name+(ready?', pronto':', in carica'));}
  if(ready&&!this.profile.data.arcade53.seen.power){this.profile.see('power');s.toast('ENERGIA PRONTA · '+(matchMedia('(pointer:coarse)').matches?'SCORRI VERSO L’ALTO':'PREMI X')+' PER USARLA');}
  if(now-(this.checked??0)<180)return;this.checked=now;
  if(s.status==='running'&&s.elapsed>3)for(const car of s.cars){
   if(!car.ai)continue;const gap=me.distance-car.distance,side=Math.abs(gap)<.25?0:Math.sign(gap),before=this.sides.get(car.id);
   if(side&&before&&side!==before&&me.state==='slotted'&&car.state==='slotted')this.voice(car,side>0?'passed':'pass');
   if(side)this.sides.set(car.id,side);
  }
  const board=$('duel53');board.hidden=!s.boss;
  if(s.boss){
   const boss=s.cars[1],gap=me.distance-boss.distance,seconds=gap/Math.max(3,(me.speed+boss.speed)/2);
   if(this.shown.boss!==s.boss.id){this.shown.boss=s.boss.id;board.querySelector('img').src=portrait(s.boss.id);board.querySelector('b').textContent=s.boss.name;board.style.setProperty('--voice',VOICES[s.boss.id].color);}
   const text=Math.abs(gap)<.3?'Fianco a fianco':(gap>0?'+':'−')+Math.min(99,Math.abs(seconds)).toFixed(1).replace('.',',')+' s';
   board.querySelector('.duel-gap53').textContent=text;board.dataset.side=gap>=0?'you':'boss';board.dataset.lap=String(Math.min(3,boss.laps+1));
  }
 }
 lobby(){
  const s=this.session,panel=$('arcade-panel53');panel.hidden=!s.meeting;if(!s.meeting)return;
  const {world}=s.meeting,captain=CAPTAINS[world],gate=bossGate(this.profile.data.results,this.profile.data.arcade53,world),card=$('boss-card53');
  card.querySelector('img').src=portrait(captain.id);card.style.setProperty('--voice',VOICES[captain.id].color);card.dataset.round53=world*10+BOSS_ROUND;card.disabled=!gate.open;card.dataset.state=gate.beaten?'beaten':gate.open?'open':'locked';
  card.querySelector('small').textContent=gate.beaten?'Boss sconfitto':gate.open?'Il boss ti aspetta':'Boss del mondo';card.querySelector('strong').textContent=captain.name;
  card.querySelector('em').textContent=gate.beaten?'Rigioca il duello quando vuoi':gate.open?(world<7?'Battilo per aprire il mondo '+(world+2):'L’ultima corsa'):points(gate.points)+' punti su '+points(gate.gate);
  const bar=card.querySelector('meter');bar.max=gate.gate;bar.value=Math.min(gate.gate,gate.points);bar.hidden=gate.open;bar.textContent=points(gate.points);
  const owned=this.profile.powers,kit=this.profile.arcadeKit,shelf=$('power-shelf53');
  shelf.querySelector('div').innerHTML=['turbo',...CAPTAINS.map(c=>c.power)].map(id=>{const has=owned.includes(id),active=POWERS[id].active,from=CAPTAINS.find(c=>c.power===id);return `<button data-power53="${id}" ${has&&active?'':'disabled'} data-owned="${has}" data-kind="${active?'attivo':'sempre'}" aria-pressed="${kit.power===id}" aria-label="${POWERS[id].name}${has?'':', si vince battendo '+from.name}">${glyph(id)}<span>${has?POWERS[id].name:from.name}</span></button>`;}).join('');
  const always=kit.passives.map(id=>POWERS[id].name);shelf.querySelector('p').textContent=POWERS[kit.power].copy+(always.length?' Sempre attivi: '+always.join(', ')+'.':'');
 }
 result(r){
  const a=r?.arcade;if(!a)return'';const {score}=a,row=(label,value)=>value?`<li><span>${label}</span><b>${points(value)}</b></li>`:'';
  return `<div class="score53"><p><strong>${points(score.total)}</strong> punti${a.improved?a.best?', nuovo massimo':'':', il tuo massimo è '+points(a.best)}</p><ul>${row(r.rank+'° posto',score.position)}${row('Guida',score.driving)}${row('Gara pulita',score.clean)}${row('Celle',score.cells)}${score.factor!==1?`<li><span>Difficoltà</span><b>×${String(score.factor).replace('.',',')}</b></li>`:''}</ul>`+
   (a.boss?'':`<meter min="0" max="${a.gate}" value="${Math.min(a.gate,a.points)}">${a.points}</meter><p>${a.beaten?'Boss già sconfitto':a.open?`<b>${CAPTAINS[a.world].name} accetta la sfida!</b>`:`Ti mancano ${points(a.missing)} punti per sfidare ${CAPTAINS[a.world].name}`}</p>`)+'</div>';
 }
}
