import {CAPTAINS,PROLOGUE,VOICES,captainByName} from '../game/story53.js';
import {POWERS,activePowers} from '../game/powers53.js';
import {bossGate,isBossRace,BOSS_ROUND} from '../game/arcade53.js';
import {beat62,OFFERS62,finale62,allies62,purse62,pendingAlly62} from '../game/story62.js';
import {EVENTS62,KEEP62,placeLabel62} from '../game/events62.js';
import {upgradeStage51} from '../game/upgrade-stages51.js';
import {hardwareName} from '../game/workshop.js';
import {CAREER_WORLDS} from '../track/career50.js';
import {Film54} from './film54.js';
import {powerIcon} from './icons.js';
const $=id=>document.getElementById(id);
const ALERT={scossa:'#ffe14a',blackout:'#8fb6ff',olio:'#ff9b4a',blocchi:'#ff6a5c',biglia:'#6fd0ff'};
export const portrait=id=>new URL('../../assets/story53/'+id+'.webp?v=56.0.0',import.meta.url).href;
export const points=n=>n.toLocaleString('it-IT',{useGrouping:'always'});
export const glyph=powerIcon;

/** Scenes, race radio, duel board and the power button. It listens and shows:
 * every decision stays in the race session and in the profile. */
export class Arcade53{
 constructor({session,profile,input,reduced=()=>false,film={}}){
  Object.assign(this,{session,profile,input,reduced});this.quiet=0;this.sides=new Map();this.shown={};
  const scene=document.createElement('dialog');scene.id='story53';scene.setAttribute('aria-labelledby','story-name53');
  scene.innerHTML='<div class="story-sky62" aria-hidden="true"></div><img alt="" width="640" height="640"><div class="story-card53"><strong id="story-name53"></strong><p aria-live="polite"></p><div class="story-gift53" hidden></div><div class="story-actions53"><button class="story-skip53">Salta</button><button class="primary story-next53">Avanti</button></div></div>';
  document.body.append(scene);this.scene=scene;this.film=new Film54({names:VOICES,...film});
  const step=()=>{if(this.choice&&this.index===this.lines.length-1)this.answer=true;this.step();};scene.querySelector('.story-next53').addEventListener('click',step);scene.querySelector('.story-skip53').addEventListener('click',()=>{if(this.choice){if(this.index===this.lines.length-1)this.answer=false;else{this.index=this.lines.length-2;this.step();return;}}this.close();});scene.addEventListener('cancel',e=>{e.preventDefault();if(!this.choice)this.close();});
  $('race-hud').insertAdjacentHTML('afterbegin','<div id="alert54" role="status" hidden><b></b><span></span></div><div id="duel53" hidden><span class="duel-you53">Tu</span><span class="duel-gap53" aria-live="off"></span><span class="duel-boss53"><b></b><img alt="" width="80" height="80"></span><i></i><i></i><i></i></div><div id="radio53" role="status" hidden><img alt="" width="96" height="96"><p><b></b><span></span></p></div>');
  const power=document.createElement('button');power.id='power53';power.type='button';power.innerHTML='<span class="power-ring53"></span><span class="power-icon53"></span><span class="power-name53"></span>';
  $('lane').before(power);this.button=power;
  const back=document.createElement('button');back.id='rewind62';back.type='button';back.hidden=true;back.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5L3 12l9 7zM21 5l-9 7 9 7z" fill="currentColor"/></svg><span><b>Riavvolgi</b><small></small></span>';$('race-hud').append(back);this.back=back;
  const undo=e=>{e.preventDefault();if(input.canDrive())input.states[0].requestRewind();};back.addEventListener('pointerdown',undo);input.keepGas?.(back);back.addEventListener('click',e=>{if(e.detail===0)undo(e);});
  $('race-hud').insertAdjacentHTML('beforeend','<div id="tape62" aria-hidden="true"></div><p id="rule62" hidden></p>');
  const press=e=>{e.preventDefault();if(input.canDrive()){input.states[0].requestPower();}};
  power.addEventListener('pointerdown',press);input.keepGas?.(power);power.addEventListener('click',e=>{if(e.detail===0)press(e);});power.addEventListener('touchstart',e=>{if(e.cancelable&&input.canDrive())e.preventDefault();},{passive:false});
  $('world-atlas').insertAdjacentHTML('afterend','<section id="arcade-panel53" hidden><button id="boss-card53"><img alt="" width="160" height="160"><span><small></small><strong></strong><em></em><meter min="0"></meter></span></button><div id="power-shelf53"><h3>Il tuo potenziamento</h3><div></div><p></p></div></section>');
  $('power-shelf53').addEventListener('click',e=>{const b=e.target.closest('[data-power53]');if(b&&profile.equipPower(b.dataset.power53)){if(session.status==='ready')session.energy?.equip(session.player,profile.arcadeKit);this.lobby();}});
 }
 play(lines,gift=null,choice=null){
  if(!lines.length)return Promise.resolve();
  const world=this.session.meeting?.world??0;this.scene.querySelector('.story-sky62').style.backgroundImage=`url("${CAREER_WORLDS[world].card.replace('/cards/','/mobile/')}")`;
  this.choice=choice;this.answer=null;this.lines=lines;this.index=-1;this.gift=gift;this.step();this.scene.showModal();this.scene.querySelector('.story-next53').focus();
  return new Promise(done=>{this.done=done;});
 }
 step(){
  if(++this.index>=this.lines.length){this.close();return;}
  const {who,text}=this.lines[this.index],voice=VOICES[who],last=this.index===this.lines.length-1,node=this.scene.querySelector('.story-gift53');
  const face=this.scene.querySelector('img');if(face.dataset.who!==who){face.dataset.who=who;face.src=portrait(who);}
  this.scene.style.setProperty('--voice',voice.color);$('story-name53').textContent=voice.name;this.scene.querySelector('p').textContent=text;
  node.hidden=!(last&&this.gift);if(!node.hidden)node.innerHTML=glyph(this.gift)+`<span><b>${POWERS[this.gift].name}</b>${POWERS[this.gift].copy}</span>`;
  this.scene.querySelector('.story-next53').textContent=last?this.gift?'Prendilo':'In pista':'Avanti';this.scene.querySelector('.story-skip53').hidden=last;
  const face62=this.scene.querySelector('img');if(this.speaker!==who){this.speaker=who;face62.getAnimations?.().forEach(a=>a.cancel());if(!this.reduced())face62.animate?.([{translate:'-34px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});}
  if(last&&this.choice){this.scene.querySelector('.story-next53').textContent=this.choice.yes;const other=this.scene.querySelector('.story-skip53');other.hidden=false;other.textContent=this.choice.no;}else this.scene.querySelector('.story-skip53').textContent='Salta';
 }
 close(){if(!this.scene.open)return;this.scene.close();const done=this.done;this.done=null;this.choice=null;done?.(this.answer);}
 /** A beaten captain joins, or pays: asked until answered, then never again. */
 async offer(world){
  const {id}=CAPTAINS[world],offer=OFFERS62[id];if(!offer||typeof this.profile.data.arcade53.allies?.[id]==='boolean')return;
  const join=await this.play([{who:id,text:offer.ask}],null,{yes:'In squadra: +9% energia al via',no:'Prendi '+points(purse62(world))+' crediti'});
  if(this.profile.chooseAlly62(id,world,!!join))await this.play([{who:id,text:join?offer.yes:offer.no}]);
 }
 /** What must be told before the lights of this race, once each. */
 async briefing(){
  const s=this.session,seen=this.profile.data.arcade53.seen;if(!s.meeting)return;
  // Left before the answer, or beaten before captains could join.
  const due=pendingAlly62(this.profile.data);if(due>=0)await this.offer(due);
  const {world}=s.meeting,captain=CAPTAINS[world],lines=[],keys=[],film=id=>this.reduced()?false:this.film.play(id);let duelled=false;
  if(world===0&&!seen.prologue)await film('prologo');
  if(world===0&&!seen.prologue){lines.push(...PROLOGUE);keys.push('prologue');}
  if(!seen['intro'+world]){lines.push(...captain.intro);keys.push('intro'+world);}
  const beat=beat62(s.meeting),told='beat'+world+s.meeting.round;if(beat&&!seen[told]){lines.push(...beat);keys.push(told);}
  if(isBossRace(s.meeting)){
   if(!seen['duel'+world]){duelled=true;keys.push('duel'+world);}
   else if(!(this.profile.data.results[world*10+BOSS_ROUND]>=2)){const [won,lost]=this.profile.data.arcade53.rivals[captain.id]??[0,0];lines.push({who:captain.id,text:!won&&!lost?'Ci siamo studiati abbastanza. Adesso si corre.':lost>won?`Rivincita? Siamo ${lost} a ${won} per me.`:`Siamo ${won} a ${lost} per te. Per ora.`});}
  }
  // The film already speaks the first line of the challenge.
  if(duelled){if(lines.length)await this.play(lines);lines.length=0;lines.push(...captain.duel.slice(await film(captain.id+'-sfida')?1:0));}
  if(!lines.length&&!keys.length)return;
  if(lines.length)await this.play(lines);for(const key of keys)this.profile.see(key);
 }
 async epilogue(result){
  const a=result?.arcade;if(!a?.boss)return;const captain=CAPTAINS[a.world];
  if(a.firstWin){const seen=captain.id!=='zero'&&!this.reduced()&&await this.film.play(captain.id+'-vinto');
   if(captain.id==='zero')await this.play(finale62(allies62(this.profile.data.arcade53)));
   await this.play(captain.win.slice(seen?1:0),captain.power);
   await this.offer(a.world);
  if(captain.id==='zero'&&!this.reduced())await this.film.play('finale');this.profile.see('win'+a.world);}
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
  if(e.type==='start'&&s.event62&&s.event62!=='gara'){const k=EVENTS62[s.event62],n=$('alert54');n.querySelector('b').textContent=k.name.toUpperCase();n.querySelector('span').textContent=k.goal;n.style.setProperty('--alert','#ffffff');n.hidden=false;this.alertUntil=performance.now()+3200;}
  if(e.type==='rewind'){$('app').dataset.rewind=String(e.phase==='start');this.shown.rewind=null;if(e.phase==='end')s.toast('RIPARTI DA QUI');return;}
  if(e.type==='chaos-hit'&&e.car===me&&e.saved)s.toast('SCUDO! '+e.label+' PARATO');
  if(['reset','finish'].includes(e.type)&&$('alert54'))$('alert54').hidden=true;
  if(e.type==='reset'){$('app').dataset.rewind='false';this.sides.clear();this.quiet=0;if($('radio53'))$('radio53').hidden=true;return;}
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
  const undo=s.status==='running'&&me.state==='derailed'&&!!s.rewind?.ready;if(this.shown.rewind!==undo){this.shown.rewind=undo;this.back.hidden=!undo;if(undo)this.back.querySelector('small').textContent=s.rewind.left===1?'Ultimo rimasto':'Ne hai '+s.rewind.left;}
  const rule=this.rule(s,me);if(this.shown.rule!==rule.text+rule.state){this.shown.rule=rule.text+rule.state;const n=$('rule62');n.hidden=!rule.text;n.textContent=rule.text;n.dataset.state=rule.state;}
  const board=$('duel53');board.hidden=!s.boss;
  if(s.boss){
   const boss=s.cars[1],gap=me.distance-boss.distance,seconds=gap/Math.max(3,(me.speed+boss.speed)/2);
   if(this.shown.boss!==s.boss.id){this.shown.boss=s.boss.id;board.querySelector('img').src=portrait(s.boss.id);board.querySelector('b').textContent=s.boss.name;board.style.setProperty('--voice',VOICES[s.boss.id].color);}
   const text=Math.abs(gap)<.3?'Fianco a fianco':(gap>0?'+':'−')+Math.min(99,Math.abs(seconds)).toFixed(1).replace('.',',')+' s';
   board.querySelector('.duel-gap53').textContent=text;board.dataset.side=gap>=0?'you':'boss';board.dataset.lap=String(Math.min(3,boss.laps+1));
  }
 }
 /** One line that says how the present rule is going. */
 rule(s,me){
  if(s.status!=='running'||!s.event62)return {text:'',state:''};const order=s.standings(),place=order.indexOf(me)+1;
  if(s.event62==='eliminazione'){const keep=KEEP62[s.cut62??0];return keep?{text:place>keep?'Fuori fra poco: risali al '+keep+'°':'Salvi i primi '+keep,state:place>keep?'danger':'safe'}:{text:'Ultimo giro: vale il podio',state:place>3?'danger':'safe'};}
  if(s.event62==='caccia'){const prey=s.cars[1],gap=prey.distance-me.distance;return {text:gap>0?prey.name+' a '+gap.toFixed(0)+' metri':'Preso! Tienilo dietro',state:gap>0?'chase':'safe'};}
  if(s.event62==='fuga'){const near=Math.min(...s.cars.filter(c=>c.ai&&c.distance<me.distance).map(c=>me.distance-c.distance));return place===1?{text:'Gruppo a '+(Number.isFinite(near)?near.toFixed(0):'0')+' metri',state:near<2?'danger':'safe'}:{text:'Ti hanno preso: riprendi la testa',state:'danger'};}
  return {text:'',state:''};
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
 /** The part that was at stake: won, missed, or turned into credits. */
 prize(a){
  const p=a.prize;if(!p||p.state==='owned')return'';const level=p.state==='won'?p.level:Math.min(30,(upgradeStage51(this.profile.hardwareLevel(p.key))+(p.state==='missed'?1:0))*5),stage=Math.max(1,upgradeStage51(level));
  const title={won:'Hai vinto: '+hardwareName(p.key,level),missed:p.rival+' tiene il pezzo',sold:'+'+points(p.credits??0)+' crediti'}[p.state],copy={won:'Tolto a '+p.rival+' e già montato',missed:'Arrivagli davanti, sul podio',sold:'Hai battuto '+p.rival+', ma il pezzo lo avevi già'}[p.state];
  return `<div class="prize62" data-state="${p.state}"><img src="${new URL('../../assets/parts61/small/'+p.key+'-'+stage+'.webp',import.meta.url).href}" alt=""><div><strong>${title}</strong><span>${copy}</span></div></div>`;
 }
 result(r){
  const a=r?.arcade;if(!a)return'';const {score}=a,row=(label,value)=>value?`<li><span>${label}</span><b>${points(value)}</b></li>`:'';
  return this.prize(a)+`<div class="score53"><p><strong>${points(score.total)}</strong> punti${a.improved?a.best?', nuovo massimo':'':', il tuo massimo è '+points(a.best)}</p><ul>${row(placeLabel62(r.rank,this.session.event62),score.position)}${row('Guida',score.driving)}${row('Gara pulita',score.clean)}${row('Celle',score.cells)}${row('Riavvolgi risparmiati',score.saved)}${score.factor!==1?`<li><span>Difficoltà</span><b>×${String(score.factor).replace('.',',')}</b></li>`:''}</ul>`+
   (a.boss?'':`<meter min="0" max="${a.gate}" value="${Math.min(a.gate,a.points)}">${a.points}</meter><p>${a.beaten?'Boss già sconfitto':a.open?`<b>${CAPTAINS[a.world].name} accetta la sfida!</b>`:`Ti mancano ${points(a.missing)} punti per sfidare ${CAPTAINS[a.world].name}`}</p>`)+'</div>';
 }
}
