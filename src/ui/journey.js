import {CAPTAINS} from '../game/story53.js';
import {bossGate} from '../game/arcade53.js';
import {Home62} from './home62.js';
import {PaddockMotion,PaddockFilm,searchCourses} from './paddock47.js';
import { icon } from './icons.js';
import {CAREER_WORLDS,CAREER_COURSES,careerName} from '../track/career50.js';
import {MEETINGS as ARCHIVE_MEETINGS} from '../game/legacy-tour49.js';
import { courseName } from '../track/championship.js';
import {createTrack} from '../track/catalog.js';
import {ABSURD} from '../track/absurd53.js';
import { MEETINGS,openWorld,worldProgress } from '../game/tour.js';
import { formatTime } from '../core/math.js';
const $=id=>document.getElementById(id);
const MODES=[
 ['campaign','arcade','L’ultima scintilla','La storia: otto mondi, otto boss, un potenziamento per ogni vittoria.'],
 ['mix','duel','Griglia a sorpresa','Pesca una delle 80 piste dei nuovi mondi. Otto piloti e 35 crediti per ogni giro pulito.'],
 ['orbital','wheel','Orbita Loop','Un giro della morte attraverso la stazione spaziale.'],
 ['underwater','wheel','Abissi Spirale','Una spirale fra strutture sommerse e fondali.'],
 ['time','chrono','Time Trial','Solo tu, tre settori e un tempo da battere.'],
 ['grandprix','trophy','Grand Prix','Otto auto, tre giri e partenza diretta.'],
 ['elimination','duel','Ultimo rimasto','Dopo 45 secondi esce l’ultimo. Poi ogni 35.'],
 ['local2','wheel','Club locale','Due o tre piloti, fianco a fianco sullo stesso schermo.']
];
export function drawCourse(canvas,track,accent=CAREER_WORLDS.find(w=>w.id===track.theme)?.accent??'#d5f451'){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const project=p=>({x:(p.x-p.y*.38),y:(p.x*.24+p.y*.62-p.z*1.4)});
 const paths=track.lanes.map(l=>Array.from({length:601},(_,i)=>project(track.pose(i/600*track.length,l))));
 const all=paths.flat(),xs=all.map(p=>p.x),ys=all.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min((w-80)/(maxX-minX),(h-60)/(maxY-minY));
 const xy=p=>[(p.x-(minX+maxX)/2)*scale+w/2,(p.y-(minY+maxY)/2)*scale+h/2];
 c.clearRect(0,0,w,h);
 c.lineJoin='round';c.lineCap='round';
 const stroke=(points,width,color,dy=0)=>{c.beginPath();points.forEach((p,i)=>{const q=xy(p);q[1]+=dy;i?c.lineTo(...q):c.moveTo(...q);});c.lineWidth=width;c.strokeStyle=color;c.stroke();};
 const thick=Math.max(3,.29*scale);
 for(const points of paths)stroke(points,thick+6,'#0009',7);
 for(const points of paths)stroke(points,thick+5,accent);
 for(const points of paths){stroke(points,thick+1,'#0a1228');stroke(points,thick-1,'#26345f');stroke(points,1.1,'#eef3ffd9');}
 const p=xy(project(track.pose(0,1)));c.fillStyle='#fff';c.beginPath();c.arc(...p,7,0,Math.PI*2);c.fill();
 c.font='700 17px system-ui, sans-serif';c.fillStyle='#fff';c.fillText('Partenza',p[0]+10,p[1]+5);
 c.font='15px system-ui, sans-serif';c.fillStyle='#b9c6ea';c.fillText(Math.round(track.length)+' m, '+track.laneCount+' corsie',24,h-15);
}
export class Journey {
 constructor({session,profile,choose,start,grid,home,restore}){
  Object.assign(this,{session,profile});this.motion=new PaddockMotion();this.film=new PaddockFilm($('menu-film'),$('app'));this.abort=new AbortController();
  const on=(target,type,callback)=>(typeof target==='string'?$(target):target).addEventListener(type,callback,{signal:this.abort.signal});
  const picker=$('track-picker');
  const closePicker=()=>{picker.close();$('tracks-open').focus({preventScroll:true});};
  on('tracks-open','click',()=>{picker.showModal();this.motion.reveal(picker);$('track-filter').focus({preventScroll:true});});
  on('tracks-close','click',closePicker);on('track-picker','cancel',()=>this.motion.cancel());
  on('home-race','click',()=>{choose('campaign');this.hideHome();this.animate('lobby');$('start').focus({preventScroll:true});});
  on('home-garage','click',()=>$('garage-open').click());
  let featured=0,archiveFeatured=false;
  $('featured-map').insertAdjacentHTML('beforebegin','<img id="featured-world-photo" width="640" height="360" alt="">');
  const showFeatured=()=>{
    const track=archiveFeatured?createTrack(ARCHIVE_MEETINGS[featured].level,{variant:featured,lanes:4}):createTrack(0,{career:featured,lanes:4});
    const photo=$('featured-world-photo');photo.hidden=archiveFeatured;if(!archiveFeatured){photo.src=CAREER_WORLDS[MEETINGS[featured].world].card;photo.alt='Ambiente reale: '+track.playground.name;}
    drawCourse($('featured-map'),track);this.animate('featured-map');
    $('featured-title').textContent=track.level.name;
    $('featured-info').textContent=(archiveFeatured?'Archivio classico · ':track.playground.name+' · ')+track.level.subtitle+' · '+Math.round(track.length)+' m';
    $('featured-map').setAttribute('aria-label','Tracciato di '+track.level.name);
    for(const button of $('track-picker-list').children)button.setAttribute('aria-pressed',String(!archiveFeatured&&Number(button.dataset.featured)===featured));
  };
  for(const [id,step] of [['featured-prev',-1],['featured-next',1]])on(id,'click',()=>{featured=(featured+step+(archiveFeatured?ARCHIVE_MEETINGS.length:MEETINGS.length))%(archiveFeatured?ARCHIVE_MEETINGS.length:MEETINGS.length);showFeatured();});
  on('featured-race','click',()=>{choose(archiveFeatured?'archive':'featured',featured);picker.close();this.hideHome();this.animate('lobby');$('start').focus({preventScroll:true});});
  document.querySelector('.featured-course').insertAdjacentHTML('beforeend',`<details class="technical-courses"><summary>Archivio · 100 circuiti classici</summary><p>Le piste precedenti restano disponibili in gara libera.</p><div>${ARCHIVE_MEETINGS.map((m,id)=>`<button data-archive-course="${id}"><strong>${courseName(id)}</strong><small data-archive-result="${id}">${m.name}</small></button>`).join('')}</div></details>`);
  on(document.querySelector('.technical-courses'),'click',e=>{const b=e.target.closest('[data-archive-course]');if(!b)return;archiveFeatured=true;featured=Number(b.dataset.archiveCourse);showFeatured();e.currentTarget.open=false;$('featured-race').focus();});
  this.courses=CAREER_COURSES.map(c=>({id:c.id,label:c.name+' '+CAREER_WORLDS[c.world].name+' '+c.feature}));
  const filterCourses=()=>{const found=searchCourses(this.courses,$('track-filter').value);$('track-picker-list').innerHTML=found.map(course=>{const w=CAREER_WORLDS[MEETINGS[course.id].world];return `<button data-featured="${course.id}" aria-pressed="${!archiveFeatured&&course.id===featured}"><img src="${w.card}" width="112" height="63" loading="lazy" alt=""><span>${w.name}</span><strong>${careerName(course.id)}</strong></button>`;}).join('');$('track-picker-empty').hidden=found.length>0;};
  on('track-filter','input',filterCourses);on('track-picker-list','click',event=>{const b=event.target.closest('[data-featured]');if(!b)return;archiveFeatured=false;featured=Number(b.dataset.featured);showFeatured();});
  filterCourses();showFeatured();
  document.querySelector('.home-save').insertAdjacentHTML('afterend',`<section class="playground-shelf" aria-labelledby="playground-title"><div class="section-heading"><h2 id="playground-title">Otto mondi da attraversare</h2><p>Fai punti in nove gare, poi sfida il boss: se lo batti si apre il mondo dopo.</p></div><div class="playground-cards">${CAREER_WORLDS.map(w=>`<button data-career-world="${w.world}" style="--card:${w.accent}"><img src="${w.card}" width="640" height="360" loading="lazy" alt=""><span class="world-card-copy"><small>Mondo ${w.world+1}</small><strong>${w.name}</strong><span data-world-state="${w.world}"></span></span></button>`).join('')}</div></section>`);
  on(document.querySelector('.playground-cards'),'click',e=>{const b=e.target.closest('[data-career-world]');if(!b||b.disabled)return;choose('career-world',Number(b.dataset.careerWorld));this.hideHome();this.animate('lobby');});
  document.querySelector('.playground-shelf').insertAdjacentHTML('afterend',`<section class="absurd-shelf" aria-labelledby="absurd-title"><div class="section-heading"><h2 id="absurd-title">Piste assurde</h2><p>Otto circuiti impossibili, già tutti aperti. Non danno stelle: solo crediti, record e capogiri.</p></div><div class="absurd-cards">${ABSURD.map(c=>`<button data-absurd="${c.id}" style="--card:${CAREER_WORLDS.find(w=>w.id===c.theme).accent}"><canvas width="640" height="340" aria-hidden="true"></canvas><span><strong>${c.name}</strong><small>${c.feature}</small></span></button>`).join('')}</div></section>`);
  const absurd=document.querySelector('.absurd-cards');
  on(absurd,'click',e=>{const b=e.target.closest('[data-absurd]');if(!b)return;choose('playground',b.dataset.absurd);this.hideHome();this.animate('lobby');});
  // Building a circuit costs a few milliseconds: draw each one as it scrolls in.
  this.absurdMaps=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){this.absurdMaps.unobserve(entry.target);drawCourse(entry.target.querySelector('canvas'),createTrack(0,{playground:entry.target.dataset.absurd,lanes:4}));}},{rootMargin:'240px'});
  for(const card of absurd.children)this.absurdMaps.observe(card);
  $('mode-choices').insertAdjacentHTML('beforeend',MODES.map(([id,symbol,title,copy])=>`<button data-play-mode="${id}" disabled data-boot-disabled>${icon(symbol)}<span><strong>${title}</strong><small>${copy}</small></span></button>`).join(''));
  on('mode-choices','click',e=>{const b=e.target.closest('[data-play-mode]');if(b){const mode=b.dataset.playMode;['orbital','underwater'].includes(mode)?choose('playground',mode):choose(mode);this.hideHome();this.animate('lobby');}});
  on('mode-home-button','click',()=>{home();this.showHome();});
  const showSwap=()=>{$('restore-arcade').hidden=!profile.hasOtherCareer53;$('restore-arcade').textContent=profile.data.arcade53.swapped?'Torna alla storia':'Riprendi la carriera precedente';$('reset-note').textContent=profile.hasOtherCareer53?'L’altra carriera è al sicuro: puoi cambiare quando vuoi.':'';};
  showSwap();
  on('restore-arcade','click',()=>{if(profile.swapCareer53()){restore();this.showHome();showSwap();}});
  on('grid-start','click',()=>{$('qualifying-grid').hidden=true;grid();});
  on('grid-skip','click',()=>{session.reset();$('qualifying-grid').hidden=true;home();this.hideHome();});
  const iconButtons={'garage-open':'garage',fullscreen:'fullscreen',sound:'audio','compact-hud':'wheel','audio-settings':'optics','help-open':'flag','pause':'pause','mode-home-button':'arcade','tab-prev':'chevron','tab-next':'chevron'};
  for(const [id,symbol] of Object.entries(iconButtons)){const b=$(id);if(!['garage-open','mode-home-button'].includes(id))b.classList.add('round-action');b.setAttribute('aria-label',id==='garage-open'?'Garage · officina GT':id==='mode-home-button'?'Gara · scegli modalità':b.getAttribute('aria-label')||b.textContent);b.title=b.getAttribute('aria-label');b.innerHTML=icon(symbol)+(id==='garage-open'?'<span>Garage</span>':id==='mode-home-button'?'<span>Gara</span>':'');}
  $('tracks-open').insertAdjacentHTML('afterbegin',icon('loop'));$('settings-open').querySelector('span')?.replaceWith(document.createRange().createContextualFragment(icon('optics')));
  $('start').insertAdjacentHTML('afterbegin',icon('play'));
  this.home62=new Home62(profile,id=>{choose('round',id);this.hideHome();this.animate('lobby');$('start').focus({preventScroll:true});});
  this.showHome();
 }
 animate(id){this.motion.reveal($(id),{kind:id.includes('map')||id.includes('preview')?'selection':'panel'});}
 ready(){this.film.activate();}
 destroy(){this.abort.abort();this.absurdMaps.disconnect();this.motion.destroy();this.film.destroy();}
 showHome(){$('qualifying-grid').hidden=true;window.scrollTo({top:0,behavior:'instant'});const world=openWorld(this.profile.data.results,this.profile.data.arcade53);$('lobby').scrollTop=0;$('mode-home').scrollTop=0;$('app').dataset.home='true';$('mode-home').hidden=false;$('home-progress').textContent='Sei nel mondo '+(world+1)+' di '+CAREER_WORLDS.length+', '+CAREER_WORLDS[world].name;$('home-continue').textContent=this.profile.data.clubWins?this.profile.data.clubWins+(this.profile.data.clubWins===1?' gara completata':' gare completate')+', la prossima ti aspetta in griglia':'La tua auto è pronta. Il primo traguardo ti aspetta.';this.home62?.render();const duel=bossGate(this.profile.data.results,this.profile.data.arcade53,world);$('home-race').textContent=duel.open&&!duel.beaten?'Sfida '+CAPTAINS[world].name:this.profile.data.clubWins?'Continua la storia':'Comincia la storia';for(const b of document.querySelectorAll('[data-career-world]')){const i=Number(b.dataset.careerWorld);b.disabled=i>world;b.querySelector('[data-world-state]').textContent=i>world?'Chiuso: batti '+CAPTAINS[i-1].name:worldProgress(this.profile.data.results,i).stars+' stelle su 30';}for(const el of document.querySelectorAll('[data-archive-result]')){const id=Number(el.dataset.archiveResult),stars=Math.max(0,Math.min(3,this.profile.data.archive49?.results?.[id]||0));el.textContent=ARCHIVE_MEETINGS[id].name+(stars?' · '+ '★'.repeat(stars):'');}this.animate('mode-home');}
 hideHome(){window.scrollTo({top:0,behavior:'instant'});$('lobby').scrollTop=0;$('app').dataset.home='false';$('mode-home').hidden=true;}
 refresh(){
  const s=this.session,world=s.meeting?.world;
  const goal=s.challenge,node=$('race-objective');node.hidden=!goal?.enabled;if(goal?.enabled){node.replaceChildren();const title=document.createElement('strong'),copy=document.createElement('p');title.textContent=goal.label;copy.textContent=this.profile.hasChallenge?.(goal.key)?'Obiettivo conquistato':`${goal.hint??''}${goal.hint?' · ':''}+${goal.reward} CR alla prima riuscita`;node.append(title,copy);}
  $('chapter-title').textContent=s.track.playground?.name??(world!=null?CAREER_WORLDS[world].name:s.track.level.name);
  $('chapter-copy').textContent=world!=null?s.track.level.name+' · '+s.track.level.subtitle:s.track.playground?.brief??MODES.find(m=>m[0]===s.mode)?.[3]??'Scegli il circuito e porta la tua auto in griglia.';
  $('chapter-kicker').textContent=world!=null?'Gara '+(s.meeting.round+1)+' di 10':'Sessione libera';
  $('start-label').textContent=s.mode==='time'?'Entra in pista':'Vai in griglia';
  $('start-track').textContent=s.track.level.name;$('start-rules').textContent=[...$('difficulty').options].find(o=>o.value===s.difficulty)?.textContent.split(' · ')[0]+(s.mode==='time'?', a tempo':', '+(s.cars.length-1)+' rivali')+(s.hazards?', imprevisti attivi':'');
  $('app').style.setProperty('--world',CAREER_WORLDS[world??0].accent);$('app').dataset.firstRace=String(!this.profile.data.clubWins);
  const current=$('club-calendar').querySelector('.current');if(current&&this.centred!==s.clubRound){this.centred=s.clubRound;$('club-calendar').scrollLeft=current.offsetLeft-24;}
  const previewKey=[s.level,s.track.variant,s.track.career?.id,s.mode,s.track.playground?.id,s.track.laneCount].join('/');
  if(this.previewKey===previewKey)return;
  this.previewKey=previewKey;
  drawCourse($('circuit-preview'),s.track);
  $('circuit-preview').setAttribute('aria-label','Anteprima isometrica del circuito '+s.track.level.name);
  this.animate('circuit-preview');
 }
 qualified(){
  const s=this.session;$('qualifying-grid').hidden=false;
  $('grid-results').innerHTML=s.grid.map(p=>`<li class="${p.id==='player'?'is-you':''}"><b>${p.position}</b><span>${p.name}</span><strong>${formatTime(p.time)}</strong></li>`).join('');
  $('grid-track').textContent=s.track.level.name+' · MIGLIOR GIRO SU DUE';this.animate('qualifying-grid');$('grid-start').focus({preventScroll:true});
 }
}
