import { RaceSession } from './game/session.js';
import { Profile } from './game/profile.js';
import { FixedLoop } from './core/loop.js';
import { InputController } from './input/controller.js';
import { SoundEngine } from './audio/sound.js';
import { HUD } from './ui/hud.js';
import { Workshop } from './ui/workshop.js';
import { LEVELS, createTrack } from './track/catalog.js';
import { formatTime } from './core/math.js';
const $=id=>document.getElementById(id);let local;try{local=window.localStorage;}catch{}
const profile=new Profile(local),sound=new SoundEngine();let input,loop,renderer,view='drone',graphics3D=false;
const session=new RaceSession({onEvent:e=>{
  if(e.type==='lap'&&e.car===session.player&&!session.isLocal){const record=profile.record(session.recordKey,e.lap);session.toast(record?'NUOVO RECORD · '+formatTime(e.lap):'GIRO COMPLETATO · '+formatTime(e.lap));sound.event('lap');}
  if(e.type==='derail'){if(!e.car.ai)input?.clear(session.players.indexOf(e.car));else session.toast(e.car.name.toUpperCase()+' FUORI PISTA · 3 S DI RECUPERO');}
  if(e.type==='respawn'&&!e.car.ai)session.toast('IN PISTA · PREMI DI NUOVO IL GAS');
  if(['pause','reset','finish','tutorial-complete'].includes(e.type))input?.clear();
  if(['beep','tutorial-step'].includes(e.type))sound.beep(e.go);if(e.type==='switch')sound.event('switch');
  if(e.type==='finish'){sound.event('finish');session.reward=profile.complete(session);finish(false);}
  if(e.type==='tutorial-complete'){profile.data.tutorial=true;profile.save();finish(true);}
}});
session.configure({upgrades:profile.data.upgrades,appearance:profile.data.appearance});
const focus=()=>$('game').focus({preventScroll:true});
const pause=()=>{input?.clear();session.status==='paused'?session.resume():session.pause();};
const status=text=>$('scene-status').textContent=text;
let canvas=$('game');
try{if(new URLSearchParams(location.search).get('renderer')==='2d')throw Error('2D requested');const {Scene3D}=await import('./render/scene3d.js');renderer=new Scene3D(canvas,session.track,{onStatus:status,onLost:()=>{session.pause();status('GRAFICA SOSPESA');$('poster').hidden=false;},onRestored:()=>{$('poster').hidden=true;status('3D RIPRISTINATO');}});graphics3D=true;}
catch(e){console.warn('Canvas fallback',e);const copy=canvas.cloneNode(true);canvas.replaceWith(copy);canvas=copy;const {Canvas2D}=await import('./render/canvas2d.js');renderer=new Canvas2D(canvas,session.track,{onStatus:status});document.querySelectorAll('.camera-bar button').forEach(b=>{b.disabled=true;b.setAttribute('aria-pressed',String(b.id==='view-top'));});}
const setView=v=>{if(!graphics3D)v='top';view=v;renderer.setView(v);for(const mode of ['drone','rail','iso','top'])$('view-'+mode).setAttribute('aria-pressed',String(v===mode));};
const cycle=()=>{const views=['drone','rail','iso','top'];setView(views[(views.indexOf(view)+1)%4]);};
input=new InputController({canvas,throttle:$('throttle'),lane:$('lane'),toggle:$('toggle-throttle'),extra:[2,3].map(i=>({throttle:$('throttle-'+i),lane:$('lane-'+i)})),onPause:pause,onActivity:()=>{},onCamera:cycle,isDriving:()=>['running','countdown'].includes(session.status)});
const hud=new HUD(session,profile,input),abort=new AbortController(),on=(node,event,fn)=>node.addEventListener(event,fn,{signal:abort.signal});
function trackIcon(index){const t=createTrack(index),b=t.bounds;const points=Array.from({length:110},(_,i)=>{const p=t.sample(i/109*t.length);return`${((p.x-b.minX)/(b.maxX-b.minX)*60).toFixed(1)},${((p.y-b.minY)/(b.maxY-b.minY)*38).toFixed(1)}`;}).join(' ');return`<svg viewBox="0 0 60 38" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${LEVELS[index].color}" stroke-width="3" stroke-linejoin="round"/></svg>`;}
function menu(){input.configure(session.players.length);$('local-help').hidden=!session.isLocal;$('coach-setting').value=session.guidance;const level=LEVELS[session.level];$('track-name').textContent=level.name;$('track-subtitle').textContent=level.subtitle;$('track-length').textContent=Math.round(session.track.length)+' M';$('footer-track').textContent=String(session.level+1).padStart(2,'0')+' — '+level.name.toUpperCase();$('mode').value=session.mode;$('difficulty').value=session.difficulty;$('assist').checked=session.assisted;$('first-run').hidden=false;
  $('level-list').innerHTML=LEVELS.map((l,i)=>`<button class="level-card" data-level="${i}" aria-pressed="${i===session.level}">${trackIcon(i)}<span><small>${l.tag}</small><strong>${l.name}</strong></span><span class="badge">${profile.data.medals[i]?'★'.repeat(profile.data.medals[i]):'↗'}</span></button>`).join('');
}
function begin(){input.clear();session.reset($('mode').value);input.configure(session.players.length);session.start();setView(session.isLocal?'top':'drone');focus();window.scrollTo({top:0,behavior:'instant'});}
function back(){input.clear();session.reset($('mode').value);menu();loop?.resetClock();}
function finish(tutorial){if(session.isLocal){const order=session.standings();$('finish-kicker').textContent='GARA LOCALE · STESSO SCHERMO';$('finish-title').textContent=order[0].name+' vince!';$('finish-stars').textContent='🏁';$('finish-summary').textContent=order.map((c,i)=>`${i+1}° ${c.name} · ${c.finishedAt===null?'non arrivato':formatTime(c.finishedAt)} · ${c.crashes} uscite`).join('\n');$('finish-reward').textContent='Stessa macchina e stessa fisica per tutti.';$('next-level').textContent='RIVINCITA →';return;}const r=session.reward;$('finish-kicker').textContent=tutorial?'SCUOLA GUIDA COMPLETATA':LEVELS[session.level].name.toUpperCase();$('finish-title').textContent=tutorial?'Ora sei al volante.':r.rank===1?'Il podio è tuo.':'Ogni giro conta.';$('finish-stars').textContent=tutorial?'✓':'★'.repeat(r.stars)+'☆'.repeat(3-r.stars);$('finish-summary').textContent=tutorial?'Gas, rilascio, scambio: hai provato tutti i comandi.':`${r.rank}° posto · ${formatTime(session.elapsed)} · ${session.player.crashes} uscite`;$('finish-reward').textContent=tutorial?'La prima gara ti aspetta.':`+${r.credits} CR${r.unlocked?' · TAPPA SUCCESSIVA RAGGIUNTA':''}`;$('next-level').textContent=tutorial?'LA MIA PRIMA GARA →':session.level<LEVELS.length-1?'PROSSIMO CIRCUITO →':'CORRI ANCORA →';}
on($('level-list'),'click',e=>{const button=e.target.closest('[data-level]');if(button){session.configure({level:Number(button.dataset.level)});menu();window.scrollTo({top:0,behavior:'smooth'});}});
const workshop=new Workshop(profile,session,renderer,menu);
for(const v of ['drone','rail','iso','top'])on($('view-'+v),'click',()=>{setView(v);focus();});
on($('start'),'click',()=>{if(!profile.data.tutorial&&!session.isLocal&&session.level===0){input.configure(1);session.beginTutorial();menu();setView('drone');focus();window.scrollTo(0,0);}else begin();});
on($('tutorial-start'),'click',()=>{input.configure(1);session.beginTutorial();menu();setView('drone');focus();window.scrollTo(0,0);});
on($('tutorial-skip'),'click',()=>{profile.data.tutorial=true;profile.save();session.reset('race');$('mode').value='race';begin();});
on($('next-level'),'click',()=>{if(session.isLocal){begin();return;}const tutorial=session.status==='tutorial-complete';session.level=tutorial?0:Math.min(LEVELS.length-1,session.level+1);$('mode').value='race';begin();});
on($('finish-menu'),'click',()=>{session.reset(session.isLocal?session.mode:'race');menu();});on($('back-menu'),'click',back);on($('resume'),'click',()=>{session.resume();focus();});on($('pause'),'click',pause);
on($('mode'),'change',()=>{session.reset($('mode').value);menu();});on($('difficulty'),'change',()=>{session.configure({difficulty:$('difficulty').value});menu();});on($('assist'),'change',()=>{session.configure({assisted:$('assist').checked});menu();});
on($('garage-open'),'click',()=>{input.clear();workshop.open();window.scrollTo(0,0);});
on($('help-open'),'click',()=>{input.clear();session.pause();$('help').showModal();});on($('help-close'),'click',()=>$('help').close());
on($('coach-setting'),'change',()=>{session.guidance=$('coach-setting').value;});
on($('audio-settings'),'click',()=>{input.clear();session.pause();$('audio-mixer').showModal();});on($('audio-close'),'click',()=>$('audio-mixer').close());
const volume=()=>{sound.setVolumes({music:Number($('music-volume').value)/100,effects:Number($('effects-volume').value)/100});$('music-value').textContent=$('music-volume').value+'%';$('effects-value').textContent=$('effects-volume').value+'%';try{local?.setItem('slot08.mix.v1',JSON.stringify({music:sound.musicVolume,effects:sound.effectsVolume}));}catch{}};try{const mix=JSON.parse(local?.getItem('slot08.mix.v1')||'null');if(mix){sound.setVolumes(mix);$('music-volume').value=Math.round(sound.musicVolume*100);$('effects-volume').value=Math.round(sound.effectsVolume*100);}}catch{}volume();on($('music-volume'),'input',volume);on($('effects-volume'),'input',volume);
on($('sound'),'click',async()=>{const enabled=await sound.toggle();$('sound').setAttribute('aria-pressed',String(enabled));$('sound').textContent=enabled?'♪ Audio on':'♪ Attiva audio';$('audio-state').textContent=enabled?'Audio attivo · motore, gomme e musica':'Audio spento · premi Attiva audio in alto';focus();});
loop=new FixedLoop(dt=>{for(const c of session.cars){c.previousPose=c.pose;c.previousDrift=c.driftAngle;}session.update(dt,input.readAll());},(alpha,now)=>{renderer.render(session,alpha);hud.render(now);if(renderer.stats){const stats=renderer.stats();$('scene-status').dataset.drawCalls=stats.calls;$('scene-status').dataset.triangles=stats.triangles;$('scene-status').dataset.geometries=stats.geometries;$('scene-status').dataset.fps=stats.fps?.toFixed(1);}sound.update(session,session.status==='running');});
menu();await renderer.ready;renderer.render(session,1);document.querySelectorAll('[data-boot-disabled]').forEach(el=>el.disabled=false);$('start').disabled=false;$('tutorial-start').disabled=false;loop.start();$('poster').hidden=true;
const suspend=()=>{input.clear();session.pause();sound.update(session,false);};on(window,'blur',suspend);on(document,'visibilitychange',()=>{if(document.hidden){suspend();loop.stop();}else{loop.resetClock();loop.start();}});on(window,'pagehide',e=>{suspend();loop.stop();if(!e.persisted){workshop.destroy();input.destroy();renderer.destroy();sound.destroy();abort.abort();}});on(window,'pageshow',e=>{if(e.persisted)loop.start();});
window.slot08=Object.freeze({snapshot:()=>({status:session.status,track:session.level,assisted:session.assisted,time:session.elapsed,hazards:(session.hazards??[]).map(h=>({id:h.id,type:h.type,phase:h.phase,lane:h.lane,distance:h.distance,warning:h.warning,ttl:h.ttl})),cars:session.cars.map(c=>({id:c.id,lane:c.lane,queued:c.switchQueued,changing:!!c.change,drift:c.driftAngle,instability:c.instability,state:c.state,speed:c.speed,distance:c.distance,laps:c.laps,crashes:c.crashes})),render:renderer.stats?.()??{type:'2d'}})});
