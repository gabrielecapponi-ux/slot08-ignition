import {signal63} from '../game/paints63.js';
import {START_SIGNAL,litStartLamps} from '../motion/start-signal.js';
import { upcomingSurface } from '../track/conditions.js';
import { trafficAhead,passingLaneClear } from '../game/club.js';
import { getNextLaneGate } from '../track/lane-gate.js';
import { formatTime } from '../core/math.js';
import { PHYSICS } from '../core/config.js';
import {PassAccent} from './pass-accent.js';
import {pitStatus49} from './pit-status49.js';
import {icon} from './icons.js';
import {parading} from '../game/podium53.js';
const $=id=>document.getElementById(id);
/** What the sign says, in the words of the road: which way is short, and what it asks. */
export function detourSign63(sign){
  const at=Math.max(0,Math.round(sign.distance))+' M';
  if(sign.limit)return 'SCAMBIO TRA '+at+' · '+(sign.ready?'VELOCITÀ GIUSTA':'SCENDI SOTTO '+sign.kmh+' KM/H')+' PER LA LINEA CORTA';
  return 'BIVIO TRA '+at+' · '+(sign.ready?'SEI SULLA LINEA CORTA':'CORTA A '+sign.side.toUpperCase()+' · PRENOTA LO SCAMBIO');
}
const MONO_HINT63={imbuto:'MONOBINARIO · CHI ENTRA PRIMO COMANDA',scia:'MONOBINARIO · RESTA IN SCIA: FIONDA IN USCITA',bivio:'MONOBINARIO · POI LO SCAMBIO A TEMPO'};
const PIT_LABELS={entering:'INGRESSO',repairing:'RIPARAZIONE',exiting:'RIENTRO'};
function attr(node,name,value){
  const next=String(value);
  if(node.getAttribute(name)!==next)node.setAttribute(name,next);
}
function hidden(node,value){if(node.hidden!==value)node.hidden=value;}
function content(node,value){if(node.textContent!==value)node.textContent=value;}
// One gesture per lesson, in the words of the device in the player's hands.
export const lessons63=(touch,latched=false)=>[
 [touch?'Tieni premuto lo schermo':'Tieni premuto SPAZIO','Arriva a 50 km/h. La corsia guida l’auto: tu controlli solo il gas.'],
 [latched?(touch?'Tocca di nuovo':'Premi di nuovo SPAZIO'):touch?'Ora togli il dito':'Ora lascia SPAZIO','L’auto rallenta da sola: è così che si prende una curva. Falla fermare.'],
 [touch?'Tocca Scambio':'Premi ESC','Poi riparti: alla prossima X l’auto passa nell’altra corsia.']];
// These panels reuse the live controls. Opening telemetry releases every pedal;
// closing it resumes only the race that this panel itself paused.
export function installRacePanels(session,input,doc=document){
  const get=id=>doc.getElementById(id),abort=new AbortController();
  const on=(id,type,fn,options={})=>get(id)?.addEventListener(type,fn,{...options,signal:abort.signal});
  const settings=get('settings-panel'),telemetry=get('race-telemetry');
  let resumeTelemetry=false;
  const settingsOpen=()=>{input.clear();session.pause();if(!settings.open)settings.showModal();};
  on('settings-open','click',settingsOpen);on('pause-settings-open','click',settingsOpen);
  on('settings-close','click',()=>settings.close());
  // Close the source first: the existing listeners may then open their own dialog.
  for(const id of ['graphics-open','audio-settings','help-open','fullscreen'])on(id,'click',()=>settings.close(),{capture:true});
  on('race-details-open','click',()=>{
    if(telemetry.open)return;
    resumeTelemetry=session.status==='running'||session.status==='countdown';
    input.clear();session.pause();telemetry.showModal();
  });
  on('race-details-close','click',()=>telemetry.close());
  on('race-telemetry','close',()=>{
    const resume=resumeTelemetry;resumeTelemetry=false;input.clear();
    if(resume&&session.status==='paused'&&!doc.hidden&&!doc.querySelector?.('dialog[open]')){session.resume();get('game').focus({preventScroll:true});}
  });
  return ()=>{resumeTelemetry=false;abort.abort();settings.close();telemetry.close();};
}
export class HUD {
  constructor(session,profile,input){this.session=session;this.profile=profile;this.input=input;this.last=0;this.tutorialStep=-1;this.cache=new Map();this.plungers=[];
    const details=$('race-details-open');details.innerHTML=icon('camera')+'<span>Dati e camera</span>';
    for(const node of document.querySelectorAll('#race-hud .lane-button'))if(!node.querySelector('.slot-icon'))node.insertAdjacentHTML('afterbegin',icon('lanes'));
    this.powerButtons=document.querySelectorAll('[data-power]');this.sliders=document.querySelectorAll('[data-gas-slider]');
    this.closePanels=installRacePanels(session,input);this.panelWidths=new Map();
    this.panelObserver=new ResizeObserver(entries=>{
      for(const entry of entries)this.panelWidths.set(entry.target.id,entry.contentRect.width);
    });
    for(const id of ['minimap','compact-map','rivals'])this.panelObserver.observe($(id));
    this.motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');this.passAccent=new PassAccent($('race-hud'));}
  destroy(){this.passAccent.destroy();this.panelObserver.disconnect();this.closePanels();}
  text(id,value){if(this.cache.get(id)!==value){$(id).textContent=value;this.cache.set(id,value);}}
  renderPlunger(i,suffix,load,now){
    const count=this.input.states[i].switchCount;
    const dial=this.plungers[i]??={count:0,until:-1,position:''};
    if(count!==dial.count){dial.count=count;dial.until=now+.20;}
    const intervals=this.motion?.matches?2:8;
    const step=Math.round(Math.min(1,Math.max(0,load))*intervals)*8/intervals;
    const position=(step*12.5)+'% '+(now<dial.until?'100%':'0%');
    if(position!==dial.position){$('plunger'+suffix).style.backgroundPosition=position;dial.position=position;}
  }
  renderStartSignal(){
    const s=this.session;
    if(s.status==='countdown')this.gridCars=s.cars;
    const release=s.status==='running'&&this.gridCars===s.cars&&s.elapsed<START_SIGNAL.release;
    const lamps=s.status==='countdown'?litStartLamps(s.countdown):release?0:-1;
    if(lamps===this.startFrame)return;
    this.startFrame=lamps;
    const signal=$('countdown');
    signal.hidden=lamps<0;
    signal.parentElement.classList.toggle('show-signal',lamps>=0);
    if(lamps<0)return;
    signal.style.setProperty('--unlit',(1-lamps/START_SIGNAL.lamps)*100+'%');
    this.text('countdown-value',lamps?'Partenza tra '+Math.ceil(s.countdown)+' s':'Via');
  }
  render(now){this.passAccent.update(this.session,this.motion?.matches);this.renderStartSignal();if(now-this.last<.065)return;this.last=now;const s=this.session,c=s.player,status=s.status;const menu=status==='ready',finished=['finished','tutorial-complete'].includes(status);
    const app=$('app'),garage=$('garage-open');
    attr(app,'data-phase',s.phase);attr(app,'data-mode',s.mode);attr(app,'data-players',s.players.length);
    attr(app,'data-local',s.isLocal);attr(app,'data-state',status);
    for(const i of [2,3]){hidden($('controls-'+i),s.players.length<i);hidden($('power-settings-'+i),s.players.length<i);}
    if(garage.disabled!==(!menu&&!finished))garage.disabled=!menu&&!finished;
    hidden($('lobby'),!menu);hidden($('race-hud'),menu||finished||status==='qualified');
    hidden($('pause-panel'),status!=='paused');hidden($('finish-panel'),!finished||parading(s,this.motion?.matches));
    if(status==='paused'){
      const objective=$('pause-objective'),challenge=s.challenge;
      hidden(objective,!challenge?.enabled);
      if(challenge?.enabled)content(objective,challenge.label+' · '+challenge.progress+'/'+challenge.target+' · '+(this.profile.hasChallenge(challenge.key)?'Già conquistato':challenge.complete?'Completa la gara per +40 CR':challenge.hint));
    }
    hidden($('tutorial'),!s.tutorial||status!=='running');
    if(menu){this.tutorialStep=-1;return;}
    for(const button of this.powerButtons)attr(button,'aria-pressed',Number(button.dataset.power)===this.input.power[Number(button.dataset.pilot)]);
    for(const slider of this.sliders){const i=Number(slider.dataset.gasSlider),value=Math.round(this.input.power[i]*100);if(Number(slider.value)!==value)slider.value=value;this.text('gas-value-'+i,value+'%');}
    this.text('touch-gas-hint',this.input.toggleMode?'TOCCA':'TIENI PREMUTO');
    // One warning box: what lies on the road first, then the sign of the next points.
    const surface=upcomingSurface(s.track,c),sign=surface?null:s.signAhead63?.(c);hidden($('surface-warning'),!(surface||sign)||status!=='running'||!!s.tutorial);
    if(sign){attr($('surface-warning'),'data-affected',!sign.ready);this.text('surface-warning',detourSign63(sign));}
    if(surface){attr($('surface-warning'),'data-affected',surface.affected);this.text('surface-warning',surface.label+' · CORSIA '+(surface.lane+1)+(surface.inside?' · '+(surface.affected?'RILASCIA IL GAS':'CORSIA LIBERA'):' · '+Math.ceil(surface.distance)+' M'));}
    this.text('timer',formatTime(s.elapsed));this.text('record',formatTime(this.profile.data.records[s.recordKey]??Infinity));this.text('lap',`${s.mode==='time'||s.mode==='elimination'?c.laps+1:Math.min(s.phase==='qualifying'?2:3,c.laps+1)}/${s.mode==='time'||s.mode==='elimination'?'∞':s.phase==='qualifying'?'2':'3'}`);this.text('position',`${s.standings().indexOf(c)+1}/${s.cars.length}`);this.text('model-speed',c.speed.toFixed(1)+' m/s');this.text('speed',String(Math.round(c.speed*3.6*PHYSICS.modelScale)));this.text('wallet',this.profile.data.credits+' CR');
    for(let i=0;i<2;i++){const pedal=$(i?'throttle-2':'throttle');if(pedal)attr(pedal,'data-held',this.input.states?.[i]?.held?.size>0);}
    const dial=Math.round(Math.min(1,c.speed/6)*100);if(dial!==this.dial60){this.dial60=dial;$('speed-dial').style?.setProperty?.('--v',dial/100);}
    this.text('map-speed',String(Math.round(c.speed*3.6*PHYSICS.modelScale)));this.text('hud-speed',String(Math.round(c.speed*3.6*PHYSICS.modelScale)));
    const towed=c.draft>.35&&status==='running';const turbo=c.turbo>0&&status==='running';attr(app,'data-draft',towed||turbo);attr(app,'data-turbo',turbo);this.text('hud-speed-unit',turbo?'Turbo':towed?'Scia':'km/h');
    const pit=c.pit,pitActive=pit&&pit.phase!=='none',pitText=pitStatus49(c);
    const risk=c.state==='derailed'?'In recupero':pitActive?(pit.phase==='requested'?(pit.waiting?'ATTESA BOX':'BOX OBBLIGATORI'):'BOX · '+pit.remaining.toFixed(1)+' s'):c.skid>.18?'Sbandata':c.coach?.action==='brake'||c.gripRatio>.78?'Rilascia il gas':'Stabile';
    const jump=s.track.jump,jumpSpeed=Math.round((jump?.minSpeed??155/(3.6*PHYSICS.modelScale))*3.6*PHYSICS.modelScale),remaining=jump?(jump.start-c.pose.s+s.track.length)%s.track.length:Infinity;
    attr($('map-risk'),'data-jump',remaining<8);
    this.text('map-risk',c.state==='derailed'||pitActive?risk:remaining<8?`SALTO · ${jumpSpeed} km/h`:sign?.limit?'SCAMBIO · max '+sign.kmh+' km/h':s.guidanceEnabled&&c.coach&&['prepare','brake'].includes(c.coach.action)?(c.coach.action==='brake'?'Rilascia':'Prepara')+' · '+Math.round(c.coach.limit*3.6*PHYSICS.modelScale)+' km/h':pit?.damage?'DANNI '+pit.damage+'/3':risk);attr($('map-risk'),'data-warn',remaining<8||!!sign&&!sign.ready||risk!=='Stabile'||!!pit?.damage);
    const danger=c.gripRatio>.9,crashed=c.state==='derailed',skidding=c.skid>.18;attr(app,'data-driving',crashed?'crashed':skidding?'skidding':'grip');$('grip-fill').style.width=Math.round(Math.min(100,c.gripRatio*100))+'%';$('grip-fill').style.background=c.instability>.5?'#ff4a56':danger?'#ff733e':'#c6f568';this.text('grip-title',skidding?'RECUPERA LA CODA':'ADERENZA');this.text('grip-label',crashed?'FUORI PISTA':c.instability>.5?'PERDI IL PATTINO!':skidding?'SGOMMA':c.gripRatio>.6?'AL LIMITE':'STABILE');
    if(crashed)$('notice').style.setProperty('--recovery-progress',String(Math.max(0,Math.min(1,1-c.recoverIn/PHYSICS.recoverySeconds))));
    const coach=c.coach;hidden($('brake-coach'),crashed||c.state==='pit'||!s.guidanceEnabled||!!s.tutorial||s.isLocal||status!=='running');attr($('brake-coach'),'data-action',coach?.action??'go');this.text('brake-label',coach?.label??'ACCELERA · TROVA IL RITMO');this.text('brake-detail',coach?.action==='brake'?'Rilascia il gas. Il freno motore rallenta la GT.':'Verde: gas · ambra: preparati · rosso: rilascia');
    const routeHint=c.pose.route?.progress>.98?(s.track.monorail63&&c.pose.route.lanes===1?MONO_HINT63[s.track.monorail63.role]:s.track.detour63&&c.pose.route.lanes===2?(Math.floor(c.lane/2)===s.track.detour63.pair?'LINEA CORTA · GAS!':'LINEA LUNGA · RECUPERA IN USCITA'):s.track.routes49.kind==='split'?'RAMO SINGOLO · SORPASSA AL PROSSIMO SCAMBIO':'DUE CORSIE · DIFENDI LA POSIZIONE'):'';
    this.text('guide',crashed?`Rientro in ${c.recoverIn.toFixed(1)} s · poi premi gas`:pitText||routeHint|| (c.instability>.08||c.skid>.3?'ALZA IL GAS · RECUPERA LA CODA':c.assistanceActive?'FRENO ASSISTITO':s.guidanceEnabled&&coach?coach.label:'GAS IN RETTILINEO · RILASCIO IN CURVA'));
    const notice=crashed?(c.crash.shortJump?`SALTO CORTO · SERVONO ${jumpSpeed} KM/H`:c.crash.hit?'CONTATTO TRA VETTURE':c.crash.wallHits?'CONTATTO COL GUARDRAIL':c.recoverIn<.8?'RIENTRO IN CORSIA':'FUORI PISTA'):s.noticeTTL>0?s.notice:s.status==='running'&&s.skillRun?.last&&s.elapsed-s.skillRun.last.time<3?`${s.skillRun.last.label} · +${s.skillRun.last.points} PT${s.skillRun.chain>1?' · SERIE '+s.skillRun.chain:''}`:'';this.text('notice',s.slowMotionActive?(crashed?'RALLENTY · '+notice:'RALLENTY'):notice);
    for(let i=0;i<s.players.length;i++){
      const car=s.players[i],suffix=i===0?'':'-'+(i+1),next=getNextLaneGate(s.track,car);
      const lane=$('lane'+suffix),gas=$('throttle'+suffix),held=!!this.input.states[i].throttle;
      const queued=!!next&&car.switchQueued,changing=!!car.change,to=next?next.to+1:null;
      const passing=i===0&&s.meeting&&next&&next.distance<3&&trafficAhead(s.track,car,s.cars)<2.4&&passingLaneClear(s.track,car,s.cars);
      const pitRequired=car.pit&&car.pit.phase!=='none';
      const pitLabel=PIT_LABELS[car.pit?.phase]?PIT_LABELS[car.pit.phase]+' · '+car.pit.remaining.toFixed(1)+' s':car.pit?.waiting?'ATTESA BOX':'BOX OBBLIGATORI';
      const label=pitRequired?pitLabel:changing?'VERSO C'+(car.change.to+1):queued?'PRENOTATO · C'+to:next?(passing?'SORPASSA · C':'SCAMBIO · C')+to:'SCAMBIO';
      const caption=lane.querySelector(':scope > span');
      if(caption.textContent!==label)caption.textContent=label;
      const disabled=pitRequired||car.state!=='slotted'||car.finishedAt!==null||car.eliminatedAt!=null||changing||!next;
      if(lane.disabled!==disabled)lane.disabled=disabled;
      attr(lane,'data-pit-active',!!pitRequired);
      attr(lane,'data-at-gate',next?.distance===0&&!changing);
      lane.classList.toggle('queued',queued||changing);
      attr(lane,'aria-pressed',queued||changing);
      const action=pitRequired?(car.state==='pit'?'Box: '+car.pit.remaining.toFixed(1)+' secondi al rientro':car.pit.waiting?'Attesa prima dei box: varco occupato':pitLabel):changing?'Cambio in corso verso la corsia '+(car.change.to+1):queued?'Annulla il cambio prenotato verso la corsia '+to:next?'Prenota cambio verso la corsia '+to:'Nessuno scambio disponibile';
      attr(lane,'aria-label','Pilota '+(i+1)+'. '+action);
      gas.classList.toggle('active',held);attr(gas,'aria-pressed',held);
      this.renderPlunger(i,suffix,car.throttle,now);
      this.text('pilot-speed-'+(i+1),`${Math.round(car.speed*3.6)} km/h modello`);
      this.text('pilot-advice-'+(i+1),car.finishedAt!==null?'ARRIVATO':car.state==='derailed'?`RIENTRO ${car.recoverIn.toFixed(1)} s`:pitStatus49(car)||(s.guidanceEnabled?car.coach?.label??'DAI GAS':car.skid>.18?'SGOMMA · RILASCIA':'DOSA IL GAS'));
      attr($('controls-'+(i+1)),'data-action',car.coach?.action??'go');
      if(i===0){
        const ahead=next?' · '+(next.distance===0?'SCAMBIO ORA':'X TRA '+next.distance.toFixed(1)+' m'):'';
        this.text('switch-status',changing?'CAMBIO VERSO CORSIA '+(car.change.to+1):queued&&next?'PRENOTATA CORSIA '+to+ahead:'CORSIA '+(car.lane+1)+' / '+s.track.laneCount+ahead);
      }
    }
    if(s.tutorial&&this.tutorialStep!==s.tutorial.step&&s.tutorial.step<3){this.tutorialStep=s.tutorial.step;this.text('tutorial-step',`Scuola guida, ${s.tutorial.step+1} di 3`);const lesson=lessons63(globalThis.matchMedia?.('(pointer:coarse)').matches??false,this.input?.toggleMode??false)[s.tutorial.step];this.text('tutorial-title',lesson[0]);this.text('tutorial-copy',lesson[1]);document.querySelectorAll('.tutorial-dots i').forEach((e,i)=>e.classList.toggle('done',i<=s.tutorial.step));}if(!s.tutorial)this.tutorialStep=-1;
    hidden($('rivals'),!!s.tutorial||s.mode==='time');hidden($('race-mode'),!!s.tutorial);this.text('race-mode',s.phase==='qualifying'?(c.finishedAt!==null?'QUALIFICHE · ATTENDI GLI ALTRI PILOTI':'QUALIFICHE · 2 GIRI · NESSUN CONTATTO'):s.mode==='elimination'?'ELIMINAZIONE TRA '+Math.ceil(s.nextElimination-s.elapsed)+' S':s.isLocal?`${s.players.length} PILOTI LOCALI · ${s.assisted?'ASSISTITA':'MANUALE'} · ${s.localFinishAt!==null?'ULTIMI '+Math.max(0,Math.ceil(30-(s.elapsed-s.localFinishAt)))+' S':'STESSO SCHERMO'}`:s.assisted?'ASSISTITA · FRENATA PRUDENTE':'MANUALE · STESSA FISICA PER TUTTI');this.renderSectors(!menu && !finished && !s.tutorial ? s.sectors : null);
    if(!menu&&!finished){if(this.panelWidths.get('minimap'))this.minimap('minimap');if(this.panelWidths.get('compact-map'))this.minimap('compact-map');if(!$('rivals').hidden && this.panelWidths.get('rivals'))this.rivals();}
  }
  renderSectors(clock) {
    hidden($('sectors'),!clock);
    if (!clock) {
      this.sectorClock = null;
      this.text('sector-announcement', '');
      return;
    }
    if (clock === this.sectorClock && clock.completed === this.sectorsCompleted) return;
    this.sectorClock = clock;
    this.sectorsCompleted = clock.completed;
    for (let index = 0; index < 3; index++) {
      const number = index + 1;
      const split = clock.last[index];
      const delta = split?.delta;
      const comparison = delta == null ? (split ? 'Riferimento' : '—')
        : Math.abs(delta) < .0005 ? 'Pari' : (delta < 0 ? '−' : '+') + Math.abs(delta).toFixed(3).replace('.', ',') + ' s';
      this.text('sector-name-' + number, 'S' + number + (clock.current === index ? ' · in corso' : ''));
      this.text('sector-time-' + number, split ? split.duration.toFixed(3).replace('.', ',') + ' s' : '—');
      this.text('sector-gap-' + number, comparison);
      if (clock.completed && index === (clock.completed - 1) % 3) {
        this.text('sector-announcement', 'Settore ' + number + ', ' + split.duration.toFixed(3).replace('.', ',') + ' secondi. ' + comparison);
      }
    }
  }
  rivals() {
    const s=this.session;
    if(this.raceCars!==s.cars){
      this.raceCars=s.cars;
      $('rivals').innerHTML=s.cars.map(car=>`<div id="pilot-${car.id}" class="rival"><span class="rival-name" style="--car-color:${signal63(car.color)}"></span><b></b><small></small></div>`).join('');
    }
    const order=s.phase==='qualifying'?[...s.cars].sort((a,b)=>a.bestLap-b.bestLap||b.distance-a.distance):s.standings(),leader=order[0];
    order.forEach((car,i)=>{
      const row=$('pilot-'+car.id);row.style.order=i;
      content(row.children[0],`${i+1}. ${car.name}`);
      content(row.children[1],car.state==='derailed'?`RIENTRO ${car.recoverIn.toFixed(1)}s`:car.finishedAt!==null?'TRAGUARDO':car.state==='pit'?'BOX '+car.pit.remaining.toFixed(1)+'s':car.pit?.phase==='requested'?(car.pit.waiting?'ATTESA BOX':'BOX RICHIESTI'):car.skid>.18?'SGOMMA':car.change?'SCAMBIO':'IN PISTA');
      const gap=s.phase==='qualifying'?(Number.isFinite(car.bestLap)?formatTime(car.bestLap):'GIRO DI LANCIO'):i===0?'LEADER':car.finishedAt!==null&&leader.finishedAt!==null?`+${(car.finishedAt-leader.finishedAt).toFixed(1)} s`:`+${Math.max(0,leader.distance-car.distance).toFixed(1)} m`;
      content(row.children[2],`${gap} · ${car.crashes} ${car.crashes===1?'uscita':'uscite'}`);
      attr(row,'data-state',car.state==='derailed'?'crashed':car.finishedAt===null&&car.skid>.18?'skidding':'grip');
    });
  }
  minimap(id='minimap'){const s=this.session,c=$(id).getContext('2d'),b=s.track.bounds,w=280,h=150,scale=Math.min((w-22)/(b.maxX-b.minX),(h-22)/(b.maxY-b.minY));const xy=p=>[(p.x-(b.minX+b.maxX)/2)*scale+w/2,(p.y-(b.minY+b.maxY)/2)*scale+h/2];c.clearRect(0,0,w,h);c.lineWidth=4;c.strokeStyle='#ffffff75';if(this.mapTrack!==s.track){
      this.mapTrack=s.track;this.mapPath=new Path2D();
      for(let i=0;i<=300;i++){const p=xy(s.track.sample(i/300*s.track.length));if(i)this.mapPath.lineTo(...p);else this.mapPath.moveTo(...p);}
    }
    c.strokeStyle='#d7e4ef';c.stroke(this.mapPath);
    for(const car of [...s.cars.filter(v=>v!==s.player),s.player]){
      const pose=car.crash??car.pose,[x,y]=xy(pose);c.save();c.translate(x,y);c.rotate(pose.angle||0);
      c.fillStyle=signal63(car.color);c.strokeStyle=car===s.player?'white':'#10171e';c.lineWidth=2;
      const size=car===s.player?8:5;c.beginPath();c.moveTo(size,0);c.lineTo(-size*.7,-size*.65);c.lineTo(-size*.7,size*.65);c.closePath();c.fill();c.stroke();c.restore();
    }const [x,y]=xy(s.track.sample(.08));c.fillStyle='#fff';c.fillRect(x-3,y-5,6,10);}
}
