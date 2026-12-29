import {Hdr62,hdrScreen62,hdrWanted62} from './render/hdr62.js';
import {Glow63,glowScreen63} from './render/glow63.js';
import {Career62} from './ui/career62.js';
import {Arcade53,portrait,points} from './ui/arcade53.js';
import {bossGate,raceOpen,BOSS_ROUND} from './game/arcade53.js';
import {placeLabel62} from './game/events62.js';
import {CAPTAINS} from './game/story53.js';
import {Haptics53,ScreenAwake53,protectSaves} from './input/device53.js';
import {SkillGames52} from './ui/trials52.js';
import {environmentRules,surfaceWeatherAllowed} from './track/environment-rules.js';
import {PLAYGROUNDS} from './track/playgrounds.js';
import {ABSURD,absurdSpec} from './track/absurd53.js';
import {loadingScreen,PreparationProgress} from './ui/loading-session.js';
import {DIFFICULTIES} from './game/setup.js';
import { WEATHER } from './track/weather.js';
import {raceId} from './game/tour.js';
import {mobileRaceContext,MOBILE_DISPLAY} from './render/quality.js';
import {installGraphics,graphicsPreference} from './ui/graphics.js';
import { Journey } from './ui/journey.js';
import { icon, starRow, dressIcons } from './ui/icons.js';
import {CAREER_WORLDS,careerName as courseName,careerBase} from './track/career50.js';
import {MEETINGS as ARCHIVE_MEETINGS} from './game/legacy-tour49.js';
import { afterEffectsScript } from './motion/after-effects.js';
import { MEETINGS, meetingGoal } from './game/club.js';
import { FLEET,WORLDS,STAR_GATE,COURSE_GATE,worldStars,worldProgress,openWorld,nextCampaignRace } from './game/tour.js';
import { RaceSession } from './game/session.js';
import { Profile } from './game/profile.js';
import { FixedLoop } from './core/loop.js';
import { InputController } from './input/controller.js';
import {createPauseActions} from './input/pause.js';
import { SoundEngine } from './audio/sound.js';
import {RaceMix54} from './audio/mix54.js';
import { HUD } from './ui/hud.js';
import { installScreenControls } from './ui/screen.js';
import { Workshop } from './ui/workshop.js';
import { LEVELS, createTrack } from './track/catalog.js';
import { formatTime } from './core/math.js';
const $=id=>document.getElementById(id);
const loading=loadingScreen();let preparing=false,applicationReady=false,controlsReady=false,behind63=null;
// The first circuit is prepared behind the open home page: only a visible wait keeps the controls closed.
const waiting63=()=>preparing&&!behind63;
let loadingState={active:true,percent:0,stage:'workshop'};
const CRASH_POSE_FIELDS=['x','y','z','angle','roll','contacts'];
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
let local;try{local=window.localStorage;}catch{}
const profile=new Profile(local),sound=new SoundEngine(),mix54=new RaceMix54(sound);let journey;profile.beginArcade53();if(!profile.freshStartFailed53)profile.beginNewCareerOnce();let arcade,career,hdr=null,hdrStart=null;let raceEvents=[];let input,loop,renderer,view='drone',graphics3D=false;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let slowMotion=0,slowMotionCooldown=0;
let hazardsEnabled=true;
try{hazardsEnabled=local?.getItem('slot08.hazards')!=='off';}catch{}
const haptics=new Haptics53(),awake=new ScreenAwake53();
// Every menu key answers the finger at once: a soft tick, and a tap on phones.
document.addEventListener('pointerdown',e=>{const key=e.target.closest?.('button,select,summary');if(key&&!key.disabled&&!key.closest('.drive-controls')){sound.event('tap');haptics.play('tap');}},{passive:true});
const session=new RaceSession({hazards:hazardsEnabled,chance:1+Math.floor(Math.random()*1e6),onEvent:e=>{
  if(e.type!=='reset')haptics.race(e,session.player);
  arcade?.event(e);if(e.type!=='reset'){mix54.event(e,session);renderer?.havoc?.event(e);renderer?.show?.event(e);}
  if(e.type==='cell'&&e.car===session.player)sound.event('switch');
  if(e.type==='power'&&e.car===session.player)sound.event('lap');
  if(['start','resume'].includes(e.type))void awake.keep(true);
  if(['pause','reset','finish','tutorial-complete'].includes(e.type))void awake.keep(false);
  if(e.type==='launch'||e.type==='sling')sound.event('switch');
  if(e.type==='finish')void protectSaves();
  if(e.type==='reset'){raceEvents=[];slowMotionCooldown=0;}
  if(['reset','finish','pause'].includes(e.type))slowMotion=0;
  const highlight=['derail','takedown'].includes(e.type)||(e.type==='contact'&&e.speed>1.8);
  if(highlight&&!session.isLocal&&!session.tutorial&&session.phase!=='qualifying'&&!reducedMotion.matches&&
     (e.car===session.player||e.other===session.player)&&slowMotionCooldown<=0){
    slowMotion=e.type==='contact'?.62:1.15;
    slowMotionCooldown=7;
  }
  if(e.type==='start')hdrStart?.();
  if(['start','derail','contact','obstacle-contact','lap','finish'].includes(e.type)&&raceEvents.length<256)raceEvents.push({type:e.type==='obstacle-contact'?'contact':e.type,time:e.type==='start'?0:3+session.elapsed,name:e.car?.name||'GARA'});
  if(e.type==='lap'&&e.car===session.player&&!session.isLocal){const record=profile.record(session.recordKey,e.lap);session.toast((record?'NUOVO RECORD · ':'GIRO COMPLETATO · ')+formatTime(e.lap)+(e.clean?' · GIRO PULITO ×'+e.car.cleanStreak+' · +'+e.lapBonus+' CR':'') );sound.event('lap');}
  if(e.type==='derail'){if(!e.car.ai)input?.clear(session.players.indexOf(e.car));else session.toast(e.car.name.toUpperCase()+' FUORI PISTA · 3 S DI RECUPERO');}
  if(e.type==='respawn'&&!e.car.ai)session.toast('IN PISTA · PREMI DI NUOVO IL GAS');
  if(['pause','reset','finish','tutorial-complete'].includes(e.type))input?.clear();
  if(e.type==='contact'){
    if(sound.context&&sound.active){
      const listener=session.player.crash??session.player.pose,a=e.car.pose,b=e.other.pose;
      const dx=(a.x+b.x)*.5-listener.x,dy=(a.y+b.y)*.5-listener.y;
      const distance=Math.hypot(dx,dy,(a.z+b.z)*.5-listener.z),heading=listener.angle??0;
      const presence=1/(1+(distance/2.1)**1.8),strength=Math.min(1,Math.max(0,e.speed)/3);
      const pan=(dy*Math.cos(heading)-dx*Math.sin(heading))/Math.max(.35,distance)*.88;
      sound.impact(presence*(.10+.75*strength),{pan,material:'plastic'});
    }
    session.toast('CONTATTO · '+e.car.name+' / '+e.other.name);
  }
  if(e.type==='obstacle-contact'){
    if(sound.context&&sound.active){
      const listener=session.player.crash??session.player.pose,point=e.position??e.car.pose;
      const dx=point.x-listener.x,dy=point.y-listener.y,distance=Math.hypot(dx,dy,point.z-listener.z),heading=listener.angle??0;
      const presence=1/(1+(distance/2.1)**1.8),strength=Math.min(1,Math.max(0,e.speed)/3);
      const pan=(dy*Math.cos(heading)-dx*Math.sin(heading))/Math.max(.35,distance)*.88;
      sound.impact(presence*(.10+.75*strength),{pan,material:e.material,part:e.material==='rubber'?'rubber':'body'});
    }
    if(e.car===session.player)session.toast('URTO · '+({ball:'PALLONE',pinball:'BIGLIA',tyre:'GOMMA',cargo:'CONTENITORE',barrel:'BOTTE'}[e.objectType]??'OSTACOLO'));
  }
  if(['beep','tutorial-step'].includes(e.type))sound.beep(e.go);if(e.type==='switch')sound.event('switch');
  if(e.type==='skill'&&e.kind==='pass')sound.event('switch');
  if(e.type==='pit-required'&&e.car===session.player)session.toast('BOX OBBLIGATORI · INGRESSO GUIDATO');
  if(e.type==='pit-repaired'&&e.car===session.player)session.toast('AUTO RIPARATA · ATTENDI IL RIENTRO');
  if(e.type==='challenge'){session.toast('OBIETTIVO CENTRATO · TERMINA LA GARA');sound.event('lap');}
  if(e.type==='qualified'){input?.clear();journey?.qualified();}
  if(e.type==='finish'){sound.event('finish');session.reward=profile.complete(session);finish(false);presentResult();onFinish62(session.reward);}
  if(e.type==='tutorial-complete'){profile.data.tutorial=true;profile.save();finish(true);}
}});
Object.defineProperty(session,'arcadeKit',{get:()=>profile.arcadeKit});
// What the rivals remember of this player, from race to race.
Object.defineProperty(session,'memory63',{get:()=>profile.data.director63});
const homeDifficulty=$('home-difficulty'),difficulty=$('difficulty');
homeDifficulty.replaceChildren(...Array.from(difficulty.options,option=>option.cloneNode(true)));
const hyperGrid=new URLSearchParams(location.search).get('gara')==='hyper';
const requestedWorld=[...PLAYGROUNDS,...ABSURD].find(world=>world.id===new URLSearchParams(location.search).get('mondo'))?.id;const directGrid=hyperGrid||!!requestedWorld;
let savedDifficulty='club';
try{
  const saved=local?.getItem('slot08.difficulty');
  if(Object.hasOwn(DIFFICULTIES,saved))savedDifficulty=saved;
}catch{}
session.carIndex=profile.data.car;session.rivalRating=profile.data.rivalRating;session.tuning=profile.vehicle.tuning;session.configure({difficulty:hyperGrid?'hyper':savedDifficulty,upgrades:profile.data.upgrades,appearance:profile.data.appearance});
const focus=()=>$('game').focus({preventScroll:true});
const pauseActions=createPauseActions(session,()=>input,{blocked:()=>preparing||loadingState.active,canResume:()=>!document.hidden&&!document.querySelector('dialog[open]'),onResume:focus});
const pause=()=>pauseActions.toggle();
const status=text=>$('scene-status').textContent=text;
let canvas=$('game');
const requestedRenderer=new URLSearchParams(location.search).get('renderer');
try{
  if(requestedRenderer!=='2d'){
    const mobileAuto=requestedRenderer!=='3d'&&window.matchMedia(MOBILE_DISPLAY).matches;
    const context=mobileAuto?mobileRaceContext(canvas,{smooth:['race60','performance'].includes(graphicsPreference(local))}):undefined;
    if(!mobileAuto||context){
      const {Scene3D}=await import('./render/scene3d.js');
      renderer=new Scene3D(canvas,session.track,{context,onStatus:status,onLost:()=>{session.pause();input?.clear();loop?.stop();loadingState={...loadingState,active:true};loading.fail('La grafica è stata sospesa. Tocca Riprova per ricaricare il gioco.',{retry:()=>location.reload()});status('GRAFICA SOSPESA');$('poster').hidden=false;},onRestored:()=>{status('RIPRISTINO GRAFICA');if(applicationReady&&!preparing)void withLoading(renderer.garage?'garage':'race');}});
      graphics3D=true;
    }
  }
}catch(error){console.warn('Canvas fallback',error);}
if(!renderer){
  const copy=canvas.cloneNode(true);canvas.replaceWith(copy);canvas=copy;
  const {Canvas2D}=await import('./render/canvas2d.js');
  renderer=new Canvas2D(canvas,session.track,{onStatus:status});
}
loading.bindLaunch({skip:()=>renderer.skipLaunch?.()});
const cameras={chase:'Da dietro',drone:'Drone',macro:'Frontale GT',rail:'Bordo pista',iso:'Panoramica',top:'Dall’alto'};
const availableViews=graphics3D?Object.keys(cameras):['chase','drone','top'];
const selector=$('race-camera');
for(const mode of Object.keys(cameras)){
  if(availableViews.includes(mode))selector.add(new Option(cameras[mode],mode));
  else {$('view-'+mode).disabled=true;$('pause-view').querySelector(`option[value="${mode}"]`).disabled=true;}
}
let preferred='chase';
try{const saved=local?.getItem('slot08.camera');if(availableViews.includes(saved))preferred=saved;}catch{}
const setView=(v,remember=false)=>{
  view=availableViews.includes(v)?v:'drone';renderer.setView(view);selector.value=view;
  for(const mode of Object.keys(cameras))$('view-'+mode).setAttribute('aria-pressed',String(mode===view));
  if(remember){preferred=view;try{local?.setItem('slot08.camera',view);}catch{}}
};
function changeView(v){
 if(preparing)return;
 if(graphics3D){setView(v,true);focus();}
 else void withLoading('race',()=>setView(v,true),focus);
}
selector.addEventListener('change',()=>changeView(selector.value));
const cycle=()=>changeView(availableViews[(availableViews.indexOf(view)+1)%availableViews.length]);
input=new InputController({canvas,throttle:$('throttle'),lane:$('lane'),toggle:$('toggle-throttle'),extra:[2,3].map(i=>({throttle:$('throttle-'+i),lane:$('lane-'+i)})),onPause:pause,onActivity:()=>{},onCamera:cycle,isDriving:()=>!preparing&&!loadingState.active&&['running','countdown'].includes(session.status)});
const hud=new HUD(session,profile,input),abort=new AbortController(),on=(node,event,fn)=>node.addEventListener(event,fn,{signal:abort.signal});
const graphics=installGraphics({renderer,storage:local,pause:()=>{input.clear();session.pause();},prepare:()=>withLoading(renderer.garage?'garage':'race'),signal:abort.signal});
async function prepareFallback(kind,onProgress){
  onProgress({stage:'assets',loaded:1,total:1,detail:'Grafica compatibile pronta'});
  onProgress({stage:'lighting',loaded:1,total:1,detail:'Preparazione delle immagini'});
  if(kind==='garage'){
    renderer.vehicleStudio?.(renderer.garageCar?.chassis??profile.data.car);
    if(renderer.studioTask)await renderer.studioTask;
    await renderer.studio?.ready;
  }else if(renderer.prepareRace){await renderer.prepareRace(session,{onProgress});return;}
  else{
    renderer.setTrack?.(session.track);
    renderer.prepareGrid?.(session.cars,preferred);
    if(renderer.grid?.ready)await renderer.grid.ready;
  }
  onProgress({stage:'track',loaded:1,total:1,detail:'Ambiente preparato'});
  onProgress({stage:'grid',loaded:1,total:1,detail:'Vetture preparate'});
  await nextPaint();renderer.render(session,1);
  onProgress({stage:'shaders',loaded:1,total:1,detail:'Immagine pronta'});
  await nextPaint();
  onProgress({stage:'ready',loaded:1,total:1,detail:'Pronti a partire'});
}
function enableControls(){
  if(controlsReady)return;
  controlsReady=true;journey?.ready();document.querySelectorAll('[data-boot-disabled]').forEach(el=>el.disabled=false);$('start').disabled=false;$('tutorial-start').disabled=false;$('difficulty').disabled=false;
}
async function withLoading(kind,setup,ready,{behind=false}={}){
  if(behind63&&!behind){
    // The driver was faster than the workshop: show what is left, then go on.
    const work=behind63;if(work.shown)return false;work.shown=true;
    loading.begin({title:kind==='garage'?'Prepariamo la tua officina':'Prepariamo la tua gara',stage:'track',detail:'Ultimi preparativi'});
    loadingState={...loadingState,active:true};await work.done;
  }
  if(preparing)return false;
  preparing=true;input?.clear();loop?.stop();sound.update(session,false);
  loadingState={active:true,percent:0,stage:kind==='garage'?'workshop':'track'};
  let release;
  if(behind){behind63={shown:false,done:new Promise(resolve=>{release=resolve;})};loadingState.active=false;loading.dismiss();enableControls();await new Promise(resolve=>setTimeout(resolve,350));}
  else loading.begin({title:kind==='garage'?'Prepariamo la tua officina':'Prepariamo la tua gara',stage:loadingState.stage,detail:'Caricamento delle risorse'});
  const progress=new PreparationProgress((percent,options)=>{
    loadingState={active:!behind||!!behind63?.shown,percent,stage:options.stage};loading.update(percent,options);
  });
  let success=false;
  try{
    if(profile.freshStartFailed53){profile.beginArcade53();if(profile.freshStartFailed53)throw Object.assign(new Error('Backup del salvataggio non riuscito'),{userMessage:'Non riesco a conservare la copia del vecchio gioco. Libera spazio nel browser e tocca Riprova.'});session.carIndex=profile.data.car;session.configure({upgrades:profile.data.upgrades,appearance:profile.data.appearance});setView('drone',true);enterClub();menu();}
    if(profile.careerMigrationFailed){const message='Non riesco a conservare la copia dei progressi precedenti. Libera spazio nel browser e tocca Riprova.';profile.beginNewCareerOnce();if(profile.careerMigrationFailed)throw Object.assign(new Error(message),{userMessage:message});session.carIndex=profile.data.car;session.configure({upgrades:profile.data.upgrades,appearance:profile.data.appearance});if(session.mode==='campaign')enterClub();menu();}
    await nextPaint();await setup?.();if(!behind)loading.setTrack(kind==='garage'?null:session.track);await nextPaint();
    if(audioWanted){await sound.prepare(session);void mix54.load();}
    const method=kind==='garage'?'prepareGarage':'prepareRace';
    if(renderer[method])await renderer[method](session,{onProgress:event=>progress.update(event)});
    else await prepareFallback(kind,event=>progress.update(event));
    if(kind==='garage')await workshop.prepared?.();
    if(progress.percent!==100)throw new Error('Preparazione incompleta: '+progress.percent+'%');
    $('poster').hidden=true;
    if(!behind&&!await loading.complete())throw new Error('Preparazione interrotta prima della partenza');
    renderer.assertPreparationContext?.();
    ready?.();success=true;return true;
  }catch(error){
    // Behind the home nothing is lost: the next tap prepares everything again, in sight.
    if(behind&&!renderer.contextLost&&!error.userMessage){console.warn('Preparazione anticipata interrotta',error);return true;}
    console.error('Preparazione Slot 08 interrotta',error);session.pause();
    loading.fail(error.userMessage??'Preparazione interrotta. Tocca Riprova per continuare.',{retry:()=>renderer.contextLost?location.reload():withLoading(kind,setup,ready)});
    return false;
  }finally{
    preparing=false;loadingState={...loadingState,active:!success&&!behind};if(behind){behind63=null;release();}
    if(success)enableControls();
    if(success&&applicationReady&&!document.hidden){loop.resetClock();loop.start();}
  }
}
async function openWorkshop(){
  if(waiting63())return;
  advance=null;input.clear();loop?.stop();workshop.open();window.scrollTo(0,0);
  await withLoading('garage');
}
const screenControls = installScreenControls({
  button: $('fullscreen'), help: $('screen-help'), close: $('screen-help-close'),
  onPause: () => { input.clear(); session.pause(); }, onResize:()=>renderer.resize?.(), signal: abort.signal
});
function startScreen() {
  if (window.matchMedia('(pointer: coarse)').matches) void screenControls.enter(false);
}

import {championshipBase} from './track/arcade-layouts.js';
dressIcons();
const routeIcons=new Map();
function trackIcon(index,variant=-1,career=-1){const key=index+':'+variant+':'+career;if(routeIcons.has(key))return routeIcons.get(key);const t=career>=0?careerBase(career):variant>=0?championshipBase(variant):createTrack(index,{lanes:4});
const outline=Array.from({length:110},(_,i)=>t.sample(i*t.length/109));
const xs=outline.map(p=>p.x),ys=outline.map(p=>p.y),x=Math.min(...xs)-2,y=Math.min(...ys)-2;
const sx=60/(Math.max(...xs)+2-x),sy=38/(Math.max(...ys)+2-y);
const points=outline.map(p=>((p.x-x)*sx).toFixed(1)+','+((p.y-y)*sy).toFixed(1)).join(' ');const svg=`<svg viewBox="0 0 60 38" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${career>=0?CAREER_WORLDS[Math.floor(career/10)].accent:LEVELS[index].color}" stroke-width="3" stroke-linejoin="round"/></svg>`;routeIcons.set(key,svg);return svg;}
/** The captain when ready, else the first race never finished, else the poorest score. */
function firstRace(world){
 const book=profile.data.arcade53,gate=bossGate(profile.data.results,book,world);if(gate.open&&!gate.beaten)return BOSS_ROUND;
 const scores=Array.from({length:BOSS_ROUND},(_,i)=>book.scores[raceId(world,i)]??0),fresh=scores.findIndex(n=>!n);
 return fresh>=0?fresh:scores.indexOf(Math.min(...scores));
}
function enterClub(){
  const world=openWorld(profile.data.results,profile.data.arcade53),first=firstRace(world);
  session.archiveMode=false;session.mixCourse=null;session.mixCareer=null;session.carIndex=profile.data.car;
  session.clubRound=raceId(world,Math.max(0,first));
  session.reset('campaign');
}
function presentResult(){
  const r=session.reward;
  if(!r)return;
  $('finish-stars').innerHTML=Array.from({length:3},(_,i)=>`<span class="${i<r.stars?'earned':''}" style="--star-delay:${.25+i*.22}s">${icon('star')}</span>`).join('');
  $('finish-panel').dataset.rank=String(r.rank);
  const extra=[[r.skillBonus,'per la guida'],[r.challengeBonus,'per l’obiettivo'],[session.player.cleanCredits,'per i giri puliti']].filter(([credits])=>credits);
  if(extra.length)$('finish-reward').append(Object.assign(document.createElement('small'),{textContent:'Compresi '+extra.map(([credits,why])=>credits+' '+why).join(', ')}));
  const progress=session.meeting?worldProgress(profile.data.results,session.meeting.world):null;
  $('finish-progress').innerHTML=progress?arcade.result(r):'';
  let objective=$('finish-objective');if(!objective){objective=document.createElement('p');objective.id='finish-objective';objective.className='finish-objective';$('finish-progress').after(objective);}
  objective.hidden=!r.challenge?.key;
  if(r.challenge?.key)objective.textContent=r.challenge.label+' · '+r.challenge.progress+'/'+r.challenge.target+(r.challenge.credits?' · Prima conquista +'+r.challenge.credits+' CR':r.challenge.complete?' · Obiettivo già conquistato':' · Riprova alla prossima gara');
  $('finish-unlock').textContent=r.arcade?.boss?(r.arcade.bossWon?CAPTAINS[r.arcade.world].name+' battuto!'+(r.unlockedCars.length?' Auto sbloccata: '+r.unlockedCars.join(', '):r.newWorld?' Si apre un nuovo mondo.':''):'Il duello si vince arrivando primi.'):r.unlockedCars.length?'Auto sbloccata: '+r.unlockedCars.join(', '):r.newWorld?'Si apre un nuovo mondo.':r.rank===1?'Vittoria! Il club si ricorderà di questo giro.':session.player.crashes?'Un giro più pulito vale una stella in più.':'Torna in pista per conquistare il primo posto.';
}
function menu(){
  const event=session.meeting,unlocked=openWorld(profile.data.results,profile.data.arcade53);
  const passportWorld=event?.world??unlocked,licence=worldProgress(profile.data.results,passportWorld),nextCar=FLEET.filter((c,id)=>c.world>unlocked&&!profile.data.vehicles[id]).sort((a,b)=>a.world-b.world)[0];
  $('tour-passport').innerHTML=`<div><span>LICENZA DI CLUB</span><strong>MONDO ${passportWorld+1} / ${WORLDS.length}</strong></div><p>${WORLDS[passportWorld][0]}</p><meter aria-label="Stelle per la licenza del mondo" min="0" max="${STAR_GATE}" value="${Math.min(STAR_GATE,licence.stars)}">${licence.stars} stelle</meter><small>${licence.stars} / 30 stelle${nextCar?' · prossima auto: '+nextCar.name:''}</small>`;
  $('route-preview').innerHTML=trackIcon(session.level,session.track.career==null?session.track.variant:-1,session.track.career?.id??-1);$('track-length').dataset.lanes=session.track.laneCount;
  $('track-condition').textContent=session.track.conditions.length?session.track.conditions.map(z=>z.short+' · corsia '+(z.lane+1)).join(' / '):'Fondo pulito · cerca il punto di frenata';
  $('track-condition').textContent=WEATHER[session.track.weather].label+' · '+$('track-condition').textContent;
  const weatherSelect=$('weather-choice'),rules=environmentRules(session.track);for(const option of weatherSelect.options)option.disabled=option.value!=='auto'&&!surfaceWeatherAllowed(session.track,option.value);weatherSelect.value=surfaceWeatherAllowed(session.track,session.weatherChoice??'dry')?(session.weatherChoice??'auto'):'auto';weatherSelect.querySelector('[value=auto]').textContent=rules.enclosure==='room'?'Interno · asciutto':rules.enclosure==='dome'?'Osservatorio · asciutto':rules.enclosure==='vacuum'?'Vuoto · nessuna precipitazione':'Clima del circuito';
  if(event&&session.hazards&&session.track.conditions.length)$('track-condition').textContent+=' · Podio senza uscite +75 CR';
  $('rival-development').hidden=!event;$('rival-development').textContent=event?'Scuderie rivali · '+session.cars.filter(c=>c.ai).map(c=>c.name+' Lv.'+c.upgrades.motor).join(' / '):'';
  $('club-event').hidden=!event;
  $('world-picker').hidden=!event;
  $('world-atlas').hidden=!event;$('map-stage').hidden=!event;
  if(event){
    const world=event.world,progress=worldProgress(profile.data.results,world),stars=progress.stars;
    const {name:title,accent,card}=CAREER_WORLDS[world];
    $('map-stage').textContent='M'+(world+1)+' · GARA '+(event.round+1)+'/10';
    const banner=$('atlas-art');if(banner.dataset.world!==String(world)){
      banner.dataset.world=world;const ctx=banner.getContext('2d');ctx.fillStyle=accent;ctx.fillRect(0,0,banner.width,banner.height);const image=new Image();image.onload=()=>{if(banner.dataset.world!==String(world))return;const wide=image.width>image.height*1.6,w=wide?image.height*.52*banner.width/banner.height:image.width,h=w*banner.height/banner.width;
        // The world itself, at the height of a driver's eyes: the horizon band of its real panorama.
        ctx.imageSmoothingQuality='high';ctx.drawImage(image,(image.width-w)/2,Math.max(0,image.height*(wide?.47:.5)-h/2),w,h,0,0,banner.width,banner.height);};image.onerror=()=>{image.onerror=null;image.src=card;};image.src=card.replace('/cards/','/mobile/');
      const rival=$('atlas-captain61');rival.src=portrait(CAPTAINS[world].id);rival.hidden=false;
    }
    $('world-atlas').style.setProperty('--sector',accent);
    $('atlas-world').textContent='Mondo '+(world+1)+' / '+WORLDS.length+' · '+title;
    const gate=bossGate(profile.data.results,profile.data.arcade53,world);$('atlas-next').textContent=gate.beaten?CAPTAINS[world].name+' è stato battuto. '+stars+' stelle su 30':gate.open?CAPTAINS[world].name+' accetta la sfida':'Ti servono '+points(gate.gate)+' punti per sfidare '+CAPTAINS[world].name;
    $('atlas-stops').innerHTML=CAREER_WORLDS.map(({name,accent:color},i)=>`<button data-world="${i}" aria-label="Mondo ${i+1}: ${name}${i>unlocked?' bloccato':''}" ${i>unlocked?'disabled':''} aria-pressed="${world===i}" style="--dot:${color}">${String(i+1).padStart(2,'0')}</button>`).join('');
    $('world-picker').innerHTML=WORLDS.map(([name],i)=>`<option value="${i}" ${i>unlocked?'disabled':''} ${world===i?'selected':''}>${i+1} · ${name}${i>unlocked?' · bloccato':''}</option>`).join('');
    $('club-event').textContent=event.round===BOSS_ROUND?'Duello con '+CAPTAINS[world].name+' · solo voi due, tre giri':'Gara '+(event.round+1)+' di 10 · '+points(gate.points)+' punti su '+points(gate.gate);
    $('club-calendar').innerHTML=WORLDS[world][1].map((level,i)=>{
      const id=raceId(world,i),n=profile.data.results[id],locked=!raceOpen(profile.data.results,profile.data.arcade53,id),boss=i===BOSS_ROUND,score=profile.data.arcade53.scores[id]??0;
      return `<li class="${id===session.clubRound?'current':''}${boss?' boss53':''}"><button data-round="${id}" ${locked?'disabled':''} aria-pressed="${id===session.clubRound}">${boss?`<img src="${portrait(CAPTAINS[world].id)}" width="64" height="64" alt="">`:trackIcon(level,-1,id)}<span class="route-state">${locked?boss?'Servono punti':'Bloccata':id===session.clubRound?'In griglia':score?'Completata':'Disponibile'}</span><small>${boss?'Duello finale':'Gara '+(i+1)} ${starRow(n)}</small><strong>${boss?CAPTAINS[world].name:courseName(id)}</strong><span>${score?points(score)+' punti':boss?'Solo voi due':'Nessun punteggio'}</span></button></li>`;
    }).join('');
  }
  $('level-list').hidden=!!event||!!session.track.playground;$('free-circuits').hidden=!!event||!!session.track.playground;$('club-calendar').hidden=!event;
  input.configure(session.players.length);$('local-help').hidden=!session.isLocal;$('coach-setting').value=session.guidance;const level=session.track.level;$('track-name').textContent=level.name;$('track-subtitle').textContent=level.subtitle;$('track-length').textContent=Math.round(session.track.length)+' M · '+session.track.laneCount+' CORSIE';$('footer-track').textContent=String(session.level+1).padStart(2,'0')+' — '+level.name.toUpperCase();$('mode').value=session.mode;homeDifficulty.value=difficulty.value=session.difficulty;$('assist').checked=session.assisted;$('hazards').checked=session.hazards;$('first-run').hidden=false;
  if(session.status==='ready')renderer.prepareGrid?.(session.cars,preferred);
  journey?.refresh();arcade?.lobby();career?.refresh();
  if(!event)$('level-list').innerHTML=LEVELS.map((l,i)=>`<button class="level-card" data-level="${i}" aria-pressed="${i===session.level}">${trackIcon(i)}<span><small>${l.tag}</small><strong>${l.name}</strong></span><span class="badge">${profile.data.medals[i]?starRow(profile.data.medals[i]):icon('forward')}</span></button>`).join('');
}
let advance = null;
let nextRound = null,closing = null;
/** The captain's last words wait a moment, or come at once when the player moves on. */
function onFinish62(result){
 clearTimeout(closing?.timer);
 closing={result,timer:setTimeout(()=>{const mine=closing?.result===result;if(mine&&session.reward===result&&session.status==='finished')void tellEnding62();else if(mine)closing=null;},2600)};
}
function tellEnding62(){const c=closing;closing=null;clearTimeout(c?.timer);return c?arcade.epilogue(c.result):Promise.resolve();}
function startRound(round) {
  if (session.status !== 'finished') return;
  advance = null;
  if (round === null) { returnToPits(); return; }
  session.clubRound = round;
  session.reset('campaign');menu();journey?.hideHome();journey?.animate('lobby');
  advance={brief:true,round,label:'Partenza'+' · '+courseName(round),seconds:6,last:null};
}

function updateAdvance(now) {
  if (!advance) return;
  if (document.hidden || !document.hasFocus() || document.querySelector('dialog[open], .studio-export[open]')) {
    advance.last = null;
    return;
  }
  if (advance.last !== null) advance.seconds -= Math.min(.25, now - advance.last);
  advance.last = now;
  const seconds = Math.max(0, Math.ceil(advance.seconds));
  const message = advance.label + ' tra ' + seconds + ' s';
  if ($('auto-start-note').textContent !== message) $('auto-start-note').textContent = message;
  if(advance.brief){$('first-run').textContent=message+' · oppure scegli IN GRIGLIA';if(seconds===0)begin();}else if(seconds===0)startRound(advance.round);
}
async function begin(refreshMenu=false){
 if(waiting63()||arcade.scene.open)return;advance=null;await arcade.briefing();if(waiting63())return;journey?.hideHome();
 await withLoading('race',()=>{
  const changedCar=session.player.chassis!==profile.data.car;session.carIndex=profile.data.car;session.rivalRating=profile.data.rivalRating;
  if(changedCar||session.status!=='ready'||session.mode!==$('mode').value)session.reset($('mode').value);
  setView(session.isLocal?'top':preferred);
 },()=>{session.start();focus();window.scrollTo({top:0,behavior:'instant'});});
}
async function beginTutorial(){
 if(waiting63())return;
 await withLoading('race',()=>{input.configure(1);session.beginTutorial();menu();setView(preferred);},()=>{focus();window.scrollTo(0,0);});
}
function back(){input.clear();session.reset($('mode').value);menu();loop?.resetClock();}
function finish(tutorial){
  advance = null;
  $('next-level').hidden = false;
  $('retry-round').hidden = true;
  $('auto-start-note').hidden = true;
  $('finish-progress').textContent='';$('finish-unlock').textContent='';
  const previousObjective=$('finish-objective');if(previousObjective){previousObjective.hidden=true;previousObjective.textContent='';}
  if(session.isLocal){const order=session.standings();$('finish-kicker').textContent='GARA LOCALE · STESSO SCHERMO';$('finish-title').textContent=order[0].name+' vince!';$('finish-stars').innerHTML=icon('flag');$('finish-summary').textContent=order.map((c,i)=>`${i+1}° ${c.name} · ${c.finishedAt===null?'non arrivato':formatTime(c.finishedAt)} · ${c.crashes} uscite`).join('\n');$('finish-reward').textContent='Stessa macchina e stessa fisica per tutti.';$('next-level').textContent='Rivincita';return;}const r=session.reward;if(session.mode==='playground')$('next-level').textContent='Prossimo mondo';$('finish-kicker').textContent=tutorial?'Scuola guida completata':session.track.level.name;$('finish-title').textContent=tutorial?'Ora sei al volante.':r.rank===1?'Il podio è tuo.':'Ogni giro conta.';$('finish-stars').innerHTML=tutorial?icon('trophy'):starRow(r.stars);$('finish-summary').textContent=tutorial?'Gas, rilascio, scambio: hai provato tutti i comandi.':`${placeLabel62(r.rank,session.event62)} · ${formatTime(session.elapsed)} · ${session.player.crashes} uscite`;$('finish-reward').textContent=tutorial?'La prima gara ti aspetta.':`+${r.credits} CR${r.unlocked?' · TAPPA SUCCESSIVA RAGGIUNTA':''}`;if(!tutorial&&r.skills?.points){$('finish-summary').textContent+=`\nGUIDA · ${r.skills.points} PT · ${r.skills.passes} ${r.skills.passes===1?'sorpasso pulito':'sorpassi puliti'} · ${r.skills.drifts} ${r.skills.drifts===1?'derapata ripresa':'derapate riprese'}`;}if(session.meeting){
    $('finish-reward').textContent='+'+r.credits+' CR · saldo '+profile.data.credits+' CR';
    const round = nextCampaignRace(session.clubRound,profile.data.results,profile.data.arcade53);
    nextRound = round;
    const replay = round === session.clubRound;
    const label = round === null ? 'Rientro ai box' : (replay ? 'Rivincita' : 'Partenza') + ' · ' + courseName(round);
    $('finish-title').textContent = round === null ? 'Campionato concluso' : r.arcade?.boss ? (r.arcade.bossWon ? 'Boss sconfitto!' : 'Il boss vince') : r.arcade?.bossOpened ? 'Boss sbloccato!' : replay ? 'Servono altri punti' : r.rank === 1 ? 'Vittoria!' : 'Gara completata!';
    $('next-level').textContent = round === null ? 'Torna ai box' : replay ? 'Riprova ora' : round % 10 === BOSS_ROUND ? 'Sfida il boss' : 'Prossima gara';
    $('next-level').hidden = round === null;
    $('retry-round').hidden = replay;
    // A part just won, or a captain just beaten, deserves all the time you want.
    const savour=['won','sold'].includes(r.arcade?.prize?.state)||!!r.arcade?.bossWon;
    $('auto-start-note').hidden = savour;
    $('auto-start-note').textContent = label + ' tra 8 s';
    advance = savour ? null : {round,label,seconds:8,last:null};
    return;
  }
  $('finish-panel').dataset.school=String(!!tutorial);
  $('retry-round').hidden=!!tutorial;
  $('next-level').textContent=tutorial?'La mia prima gara':session.mode==='playground'?(absurdSpec(session.playgroundId)?'Prossima pista assurda':'Prossimo mondo'):session.track.career?(session.track.career.id<MEETINGS.length-1?'Prossimo circuito':'Corri ancora'):Number.isInteger(session.mixCourse)&&session.mixCourse>=0?(session.mixCourse<ARCHIVE_MEETINGS.length-1?'Prossimo circuito':'Corri ancora'):session.level<LEVELS.length-1?'Prossimo circuito':'Corri ancora';}
on($('level-list'),'click',e=>{session.mixCareer=null;session.mixCourse=null;session.archiveMode=true;const button=e.target.closest('[data-level]');if(button){session.configure({level:Number(button.dataset.level)});menu();window.scrollTo({top:0,behavior:'smooth'});}});
function selectRound(id){advance=null;if(MEETINGS[id]&&raceOpen(profile.data.results,profile.data.arcade53,id)){session.clubRound=id;session.reset('campaign');menu();}}
on($('atlas-stops'),'click',e=>{const b=e.target.closest('[data-world]');if(b)selectRound(raceId(Number(b.dataset.world),0));});
on($('world-picker'),'change',()=>selectRound(raceId(Number($('world-picker').value),0)));
on($('lobby-nav'),'click',e=>{
  const target=e.target.closest('[data-target]')?.dataset.target;
  if(!target)return;
  const el=$(target==='club-calendar' && !session.meeting?'level-list':target);
  const control=el.querySelector('button:not(:disabled), select')??el;
  control.focus({preventScroll:true});el.scrollIntoView({block:'start'});
});
on($('club-calendar'),'click',e=>{const b=e.target.closest('[data-round]');if(b){selectRound(Number(b.dataset.round));$('start').focus({preventScroll:true});$('start').scrollIntoView({block:'center'});}});
const workshop=new Workshop(profile,session,renderer,menu);
workshop.onPreview=()=>{void withLoading('garage');};
arcade=new Arcade53({session,profile,input,reduced:()=>reducedMotion.matches,film:{sound:()=>audioWanted,onState:on=>{mix54.film=on;}}});
career=new Career62({session,profile,reduced:()=>reducedMotion.matches,select:id=>selectRound(id),
 world:w=>{if(w>=0&&w<=openWorld(profile.data.results,profile.data.arcade53))selectRound(raceId(w,firstRace(w)));},
 power:id=>{if(profile.equipPower(id)){if(session.status==='ready')session.energy?.equip(session.player,profile.arcadeKit);menu();}}});
{const rules=document.createElement('button');rules.type='button';rules.className='c62-rules';rules.setAttribute('aria-label','Difficoltà e regole di gara');rules.setAttribute('aria-expanded','false');rules.innerHTML=icon('optics');career.q('.c62-go').append(rules);
 on(rules,'click',()=>{const open=$('app').dataset.options62!=='true';$('app').dataset.options62=String(open);rules.setAttribute('aria-expanded',String(open));});}
on($('boss-card53'),'click',()=>{selectRound(Number($('boss-card53').dataset.round53));$('start').focus({preventScroll:true});$('start').scrollIntoView({block:'center'});});
journey=new Journey({session,profile,choose:(mode,featured)=>{
 advance=null;session.mixCourse=null;session.mixCareer=null;session.archiveMode=false;
 if(mode==='playground'){session.playgroundId=featured;session.level=0;session.reset('playground');}
 else if(mode==='career-world'){
  const world=Math.max(0,Math.min(WORLDS.length-1,featured));if(world>openWorld(profile.data.results,profile.data.arcade53))return;
  const first=firstRace(world);
  session.clubRound=raceId(world,Math.max(0,first));session.reset('campaign');
 }else if(mode==='round'){
  if(!raceOpen(profile.data.results,profile.data.arcade53,featured))return;
  session.clubRound=featured;session.reset('campaign');
 }else if(mode==='featured'){session.mixCareer=featured;session.careerIndex=featured;session.level=0;session.reset('grandprix');}
 else if(mode==='archive'){session.archiveMode=true;session.mixCourse=featured;session.level=ARCHIVE_MEETINGS[featured].level;session.reset('grandprix');}
 else if(mode==='mix'){
  if(!session.courseBag?.length){session.courseBag=Array.from({length:MEETINGS.length},(_,i)=>i);for(let i=session.courseBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[session.courseBag[i],session.courseBag[j]]=[session.courseBag[j],session.courseBag[i]];}}
  session.mixCareer=session.courseBag.pop();session.careerIndex=session.mixCareer;session.level=0;session.reset('grandprix');
 }else if(mode==='campaign')enterClub();else session.reset(mode);menu();
},grid:()=>{startAudio();void withLoading('race',()=>{session.startGrid();setView(preferred);},focus);},home:()=>{advance=null;input.clear();session.reset();menu();},restore:()=>{session.carIndex=profile.data.car;session.configure({upgrades:profile.data.upgrades,appearance:profile.data.appearance});setView('drone',true);enterClub();menu();}});

const skillGames=new SkillGames52({profile,
 onOpen:()=>{if(waiting63()||loadingState.active||!controlsReady)return false;advance=null;input.clear();session.pause();loop?.stop();sound.update(session,false);return true;},
 onClose:()=>{menu();if(applicationReady&&!preparing&&!loadingState.active&&!document.hidden){loop.resetClock();loop.start();}},
 garage:async prize=>{await openWorkshop();workshop.select(prize.key);if(prize.key==='tyres')workshop.tyreChoice51=prize.value;else workshop.choice=prize.value;workshop.render();}
});

for(const kind of ['pointerdown','keydown'])on($('lobby'),kind,()=>{if(advance?.brief){advance=null;$('first-run').textContent='Scegli il tuo assetto, poi entra in pista.';}});
for(const v of Object.keys(cameras))on($('view-'+v),'click',()=>changeView(v));
on($('export-ae'),'click',async()=>{
 const button=$('export-ae'),note=$('export-ae-note');
 if(button.disabled)return;
 button.disabled=true;
 const race={vehicle:FLEET[profile.data.car].name,upgrades:{...profile.data.upgrades},track:session.track.level.name,lanes:session.track.laneCount,duration:session.elapsed,events:[...raceEvents],...(session.reward||{})};
 try{
   const response=await fetch(new URL('../assets/grid-signal.png',import.meta.url));
   if(!response.ok)throw new Error('Semaforo non disponibile');
   const asset=await response.blob();
   const encoded=await new Promise((resolve,reject)=>{
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(reader.error);
     reader.readAsDataURL(asset);
   });
   const data=afterEffectsScript(race,encoded);
   const url=URL.createObjectURL(new Blob([data],{type:'text/javascript;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download='SLOT08-gara-after-effects.jsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
   note.textContent='In After Effects scegli File → Script → Esegui file di script. Il JSX estrae la lastra PNG accanto al file.';
 }catch{
   note.textContent='Download interrotto. Riprova quando il circuito è disponibile.';
 }finally{button.disabled=false;}
});
on($('start'),'click',()=>{startAudio();startScreen();if(!profile.data.tutorial&&session.mode==='race'&&session.level===0){void beginTutorial();}else void begin();});
on($('tutorial-start'),'click',()=>{startAudio();startScreen();void beginTutorial();});
/** Out of the driving school the story begins: the first race still to win. */
function leaveSchool63(){profile.data.tutorial=true;profile.save();input.clear();session.careerIndex=0;session.level=0;enterClub();$('mode').value=session.mode;menu();void begin();}
on($('tutorial-skip'),'click',leaveSchool63);
on($('next-level'),'click',()=>{
 if(session.mode==='playground'){const list=absurdSpec(session.playgroundId)?ABSURD:PLAYGROUNDS,next=(list.findIndex(w=>w.id===session.playgroundId)+1)%list.length;session.playgroundId=list[next].id;session.reset('playground');menu();begin();return;}
 if(session.meeting){const go=nextRound;if(closing&&session.reward===closing.result&&closing.result?.arcade?.firstWin)void tellEnding62().then(()=>startRound(go));else startRound(go);return;}
 if(session.isLocal){begin();return;}
 const tutorial=session.status==='tutorial-complete';
 if(tutorial){leaveSchool63();return;}
 if(session.track.career){session.archiveMode=false;session.mixCourse=null;session.careerIndex=Math.min(MEETINGS.length-1,session.track.career.id+1);session.mixCareer=session.careerIndex;session.level=0;}
 else if(Number.isInteger(session.mixCourse)&&session.mixCourse>=0){session.mixCourse=Math.min(ARCHIVE_MEETINGS.length-1,session.mixCourse+1);session.level=ARCHIVE_MEETINGS[session.mixCourse].level;}
 else session.level=Math.min(LEVELS.length-1,session.level+1);
 $('mode').value=session.mode==='grandprix'?'grandprix':'race';begin();
});
on($('retry-round'),'click',()=>restartRace());
/** Same car, same circuit, straight back to the lights. */
function restartRace(){
 if(waiting63()||session.tutorial)return;
 advance=null;input.clear();const mode=session.mode;session.reset(mode);$('mode').value=mode;menu();void begin();
}
on($('pause-restart'),'click',restartRace);
const hapticsButton=$('haptics-toggle');$('haptics-row').hidden=!haptics.supported;
function showHaptics(){hapticsButton.textContent=haptics.enabled?'Accesa':'Spenta';hapticsButton.setAttribute('aria-pressed',String(haptics.enabled));}
showHaptics();on(hapticsButton,'click',()=>{haptics.set(!haptics.enabled);showHaptics();haptics.play('contact');});
if(matchMedia('(pointer:coarse)').matches)session.goNotice='VIA! Scorri di lato per cambiare corsia.';
function returnToPits() {
  advance = null;
  const campaign = !!session.meeting;
  if (campaign) enterClub();
  else session.reset(session.isLocal||session.mode==='grandprix' ? session.mode : 'race');
  menu();
  if (campaign) void openWorkshop();
}
on($('finish-menu'),'click',returnToPits);
const pauseSettings=new MutationObserver(()=>{
  if($('pause-panel').hidden)return;
  $('pause-view').value=view;
  $('pause-power').value=Math.round(input.power[0]*100);
  $('pause-power-value').textContent=$('pause-power').value+'%';
});
pauseSettings.observe($('pause-panel'),{attributes:true,attributeFilter:['hidden']});
on($('pause-view'),'change',e=>changeView(e.target.value));
on($('pause-power'),'input',e=>{input.setPower(0,Number(e.target.value)/100);$('pause-power-value').textContent=Math.round(input.power[0]*100)+'%';});
for(const event of ['contextmenu','selectstart'])on($('app'),event,e=>{if(['running','countdown'].includes(session.status))e.preventDefault();});
on($('back-menu'),'click',back);on($('resume'),'click',pauseActions.resume);on($('pause'),'click',pauseActions.pause);
on($('mode'),'change',()=>{session.mixCourse=null;session.mixCareer=null;session.archiveMode=false;advance=null;if($('mode').value==='campaign')enterClub();else session.reset($('mode').value);menu();});for(const select of [difficulty,homeDifficulty])on(select,'change',()=>{
  session.configure({difficulty:select.value});
  try{local?.setItem('slot08.difficulty',session.difficulty);}catch{}
  menu();
});on($('weather-choice'),'change',()=>{session.weatherChoice=$('weather-choice').value;session.reset();menu();});on($('hazards'),'change',()=>{session.configure({hazards:$('hazards').checked});try{local?.setItem('slot08.hazards',session.hazards?'on':'off');}catch{}menu();});on($('assist'),'change',()=>{session.configure({assisted:$('assist').checked});menu();});
on($('garage-open'),'click',()=>{void openWorkshop();});
on($('help-open'),'click',()=>{input.clear();session.pause();$('help').showModal();});on($('help-close'),'click',()=>$('help').close());
on($('coach-setting'),'change',()=>{session.guidance=$('coach-setting').value;});
function compactHUD(enabled) {
  $('app').dataset.compact = String(enabled);
  $('compact-hud').setAttribute('aria-pressed',String(enabled));
}
try {compactHUD(local?.getItem('slot08.compact') !== 'false');} catch {compactHUD(true);}
on($('compact-hud'),'click',()=>{
  const enabled=$('app').dataset.compact !== 'true';
  compactHUD(enabled);
  try {local?.setItem('slot08.compact',String(enabled));} catch {}
});
on($('audio-settings'),'click',()=>{input.clear();session.pause();$('audio-mixer').showModal();});on($('audio-close'),'click',()=>$('audio-mixer').close());
const volume=()=>{sound.setVolumes({effects:Number($('effects-volume').value)/100});$('effects-value').textContent=$('effects-volume').value+'%';try{local?.setItem('slot08.mix.v1',JSON.stringify({music:0,effects:sound.effectsVolume}));}catch{}};
try{const mix=JSON.parse(local?.getItem('slot08.mix.v1')||'null');if(mix){sound.setVolumes({effects:mix.effects});$('effects-volume').value=Math.round(sound.effectsVolume*100);}}catch{}
volume();on($('effects-volume'),'input',volume);
const musicVolume=()=>{mix54.music=Number($('music-volume').value)/100;$('music-value').textContent=$('music-volume').value+'%';try{local?.setItem('slot08.music54',String(mix54.music));}catch{}};
try{const saved=local?.getItem('slot08.music54');if(saved!==null&&saved!==undefined&&Number.isFinite(Number(saved)))$('music-volume').value=Math.round(Math.min(1,Math.max(0,Number(saved)))*100);}catch{}
musicVolume();$('music-volume').addEventListener('input',musicVolume);
let audioWanted = true, audioBusy = false;
try { audioWanted = local?.getItem('slot08.audio') !== 'off'; } catch {}
function showAudio() {
  $('sound').innerHTML=icon('audio');$('sound').title=audioWanted?'Audio acceso':'Audio spento';$('sound').setAttribute('aria-label',$('sound').title);
  $('sound').setAttribute('aria-pressed', String(audioWanted));
  $('audio-state').textContent = sound.enabled ? 'Audio attivo · motore, gomme e contatti' : audioWanted ? 'Il suono parte con la gara' : 'Audio spento';
}
async function syncAudio() {
  if (audioBusy) return;
  audioBusy = true;
  try {
    while (audioWanted !== sound.enabled) {
      const target = audioWanted;
      await sound.toggle();
      if(sound.enabled)void mix54.load();
      if (sound.enabled !== target) {
        if (target === audioWanted) audioWanted = sound.enabled;
        break;
      }
    }
  } finally { audioBusy = false; showAudio(); }
}
function buttonFeedback(event){
  const button=event.target.closest?.('button');
  if(!audioWanted||!button||button.disabled||button.id==='sound'||button.closest('.touch-controls'))return;
  if(sound.enabled)sound.chirp(920,460,.045,.038);
  else void syncAudio().then(()=>{if(sound.enabled&&audioWanted)sound.chirp(920,460,.045,.038);});
}
document.addEventListener('pointerdown',event=>{
  if(event.isPrimary&&event.button===0&&(event.pointerType==='mouse'||sound.enabled))buttonFeedback(event);
},{capture:true,passive:true,signal:abort.signal});
// Touch supplies its first browser activation on release. Unlock before the click handler.
document.addEventListener('pointerup',event=>{if(event.isPrimary&&event.pointerType!=='mouse'&&!sound.enabled)buttonFeedback(event);},{capture:true,passive:true,signal:abort.signal});
// Keyboard activation, voice control and assistive clicks have no preceding pointer event.
document.addEventListener('click',event=>{if(event.detail===0)buttonFeedback(event);},{capture:true,signal:abort.signal});
function startAudio() { if (audioWanted) void syncAudio(); }
showAudio();
on($('sound'),'click',()=>{
  audioWanted = !audioWanted;
  try { local?.setItem('slot08.audio',audioWanted?'on':'off'); } catch {}
  showAudio(); void syncAudio(); focus();
});
// Real HDR light, only where screen and browser can show it; never on a phone already short of breath.
let batteryTold=false,hdrChoice='auto';try{hdrChoice=local?.getItem('slot08.hdr')??'auto';}catch{}
// Safari shows HDR pictures but no HDR canvas: there every lamp wears a real HDR light instead.
const applePhone=/apple/i.test(navigator.vendor??''),glowing=applePhone&&glowScreen63();
hdrStart=()=>{if(hdr||!graphics3D||hdrChoice==='off')return;if(glowing)hdr=new Glow63($('game'),renderer);else if(hdrScreen62()&&hdrWanted62(hdrChoice))hdr=new Hdr62($('game'));else return;void hdr.start();};
$('hdr-row').hidden=!glowing&&!hdrScreen62();$('hdr-choice').value=['on','off'].includes(hdrChoice)?hdrChoice:'auto';
on($('hdr-choice'),'change',()=>{hdrChoice=$('hdr-choice').value;try{local?.setItem('slot08.hdr',hdrChoice);}catch{}hdr?.stop();hdr=null;hdrStart();});
loop=new FixedLoop(dt=>{if(session.status==='ready')return;for(const c of session.cars){c.previousDistance=c.distance;c.previousPose=c.pose;c.previousDrift=c.driftAngle;c.previousState=c.state;if(c.crash){const previous=c.previousCrash??={};for(const key of CRASH_POSE_FIELDS)previous[key]=c.crash[key];}else c.previousCrash=null;}session.update(dt,input.readAll());},(alpha,now)=>{loop.setRenderRate(graphics.fps);if(session.status!=='ready'||renderer.garage)renderer.render(session,alpha);
if(!batteryTold&&session.status==='countdown'&&graphics.slowScreen){batteryTold=true;session.toast('SCHERMO A 30 IMMAGINI AL SECONDO · SPEGNI IL RISPARMIO ENERGETICO');}
if(hdr)hdr.frame(session.status!=='ready'&&!renderer.garage&&!(graphics.relief>(glowing?1:0)),glowing?session:undefined);
loading.updateLaunch(session,renderer.launchActive?.()??false);
const fx=$('weather-fx'),weather=['running','countdown','paused'].includes(session.status)&&!renderer.garage?session.track.weather:'dry';
if(fx.dataset.sky!==weather)fx.dataset.sky=weather;
const covered=String(!!session.track.tunnelAt(session.player.distance));
if(fx.dataset.covered!==covered)fx.dataset.covered=covered;
if(!fx.dataset.renderer)fx.dataset.renderer=graphics3D?'3d':'2d';
session.slowMotionActive=slowMotion>0&&session.status==='running'&&!reducedMotion.matches;hud.render(now);arcade.frame();updateAdvance(now);graphics.update(now);sound.update(session,session.status==='running');mix54.pedal=session.status==='countdown'?input.states?.[0]?.throttle??0:0;mix54.update(session,session.status==='running',Math.min(.1,Math.max(.001,now-(mix54.clock??now))));mix54.clock=now;},delta=>{
 if(session.status!=='running'||reducedMotion.matches){slowMotion=0;return 1;}
 slowMotionCooldown=Math.max(0,slowMotionCooldown-delta);
 const scale=1-.68*Math.min(1,slowMotion/.24);
 slowMotion=Math.max(0,slowMotion-delta);
 return scale;
});
if(requestedWorld){
  session.playgroundId=requestedWorld;session.reset('playground');
}else if(hyperGrid){
  session.level=0;
  session.reset('grandprix');
}else enterClub();
menu();
if(directGrid){
  setView(preferred);
  // A shared grid opens immediately. Browsers unlock sound on the first real control.
  for(const event of ['pointerup','keydown'])document.addEventListener(event,startAudio,{once:true,signal:abort.signal});
}

const suspend=()=>{input.clear();session.pause();sound.update(session,false);};on(window,'blur',suspend);on(document,'visibilitychange',()=>{if(document.hidden){suspend();loop.stop();}else if(applicationReady&&!preparing&&!loadingState.active&&!skillGames.dialog.open){loop.resetClock();loop.start();}});on(window,'pagehide',e=>{suspend();loop.stop();if(!e.persisted){workshop.destroy();journey?.destroy();skillGames.destroy();hud.destroy();input.destroy();renderer.destroy();loading.destroy();sound.destroy();abort.abort();}});on(window,'pageshow',e=>{if(e.persisted&&applicationReady&&!preparing&&!loadingState.active&&!skillGames.dialog.open){loop.resetClock();loop.start();}});
window.slot08=Object.freeze({snapshot:()=>({minigame:skillGames.snapshot(),status:session.status,phase:session.phase,mode:session.mode,world:session.track.theme,playground:session.track.playground?.id??null,challenge:session.challenge?.enabled?{key:session.challenge.key,label:session.challenge.label,progress:session.challenge.progress,target:session.challenge.target,complete:session.challenge.complete,claimed:profile.hasChallenge(session.challenge.key)}:null,skills:session.skillRun?{points:session.skillRun.points,chain:session.skillRun.chain,credits:session.skillRun.credits}:null,career:session.track.career??null,careerId:session.track.career?.id??null,variant:session.track.variant,lanes:session.track.laneCount,track:session.level,assisted:session.assisted,time:session.elapsed,selectedCar:profile.data.car,cars:session.cars.map(c=>({id:c.id,chassis:c.chassis,paint:c.color,lane:c.lane,queued:c.switchQueued,changing:!!c.change,drift:c.driftAngle,instability:c.instability,state:c.state,speed:c.speed,distance:c.distance,laps:c.laps,crashes:c.crashes,pit:c.pit?{phase:c.pit.phase,damage:c.pit.damage,remaining:c.pit.remaining,stops:c.pit.stops}:null})),loading:{...loadingState},render:renderer.stats?.()??{type:'2d'}})});

const bootReady=await withLoading('race',null,()=>{if(directGrid){journey.hideHome();session.start();focus();}},{behind:!directGrid});
applicationReady=true;
if(bootReady)screenControls.invite();
if(bootReady&&!preparing){loop.resetClock();if(!document.hidden)loop.start();}
