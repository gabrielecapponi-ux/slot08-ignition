import {PaddockMotion,PaddockFilm,searchCourses} from './paddock47.js';
import { icon } from './icons.js';
import {SECTORS} from '../track/sectors.js';
import { CHAPTERS,courseName } from '../track/championship.js';
import {createTrack} from '../track/catalog.js';
import { MEETINGS,openWorld } from '../game/tour.js';
import { formatTime } from '../core/math.js';
import { TECHNICAL_COURSES,TECHNICAL_COURSE_IDS } from '../track/technical-courses.js';
import {PLAYGROUNDS,playgroundCard} from '../track/playgrounds.js';
const $=id=>document.getElementById(id);
const MODES=[
 ['campaign','arcade','Arcade','Una tessera, dieci mondi. La tua storia al club.'],
 ['mix','duel','Griglia a sorpresa','Pesca un circuito tra 100. Otto piloti e 35 crediti per ogni giro pulito.'],
 ['masone','wheel','Masone Verticale','Un giro della morte tra gli alberi.'],
 ['riviera','wheel','Riviera Doppio Loop','Due anelli verticali sul rettilineo costiero.'],
 ['time','chrono','Time Trial','Solo tu, tre settori e un tempo da battere.'],
 ['grandprix','trophy','Grand Prix','Otto auto, tre giri e partenza diretta.'],
 ['elimination','duel','Ultimo rimasto','Dopo 45 secondi esce l’ultimo. Poi ogni 35.'],
 ['local2','wheel','Club locale','Due o tre piloti, fianco a fianco sullo stesso schermo.']
];
export function drawCourse(canvas,track){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const project=p=>({x:(p.x-p.y*.38),y:(p.x*.24+p.y*.62-p.z*1.4)});
 const paths=track.lanes.map(l=>Array.from({length:601},(_,i)=>project(track.pose(i/600*track.length,l))));
 const all=paths.flat(),xs=all.map(p=>p.x),ys=all.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min((w-80)/(maxX-minX),(h-60)/(maxY-minY));
 const xy=p=>[(p.x-(minX+maxX)/2)*scale+w/2,(p.y-(minY+maxY)/2)*scale+h/2];
 c.clearRect(0,0,w,h);
 const haze=c.createRadialGradient(w*.5,h*.55,5,w*.5,h*.55,w*.5);haze.addColorStop(0,'#1260d60b');haze.addColorStop(1,'#eef2f400');c.fillStyle=haze;c.fillRect(0,0,w,h);
 c.lineJoin='round';c.lineCap='round';
 const stroke=(points,width,color,dy=0)=>{c.beginPath();points.forEach((p,i)=>{const q=xy(p);q[1]+=dy;i?c.lineTo(...q):c.moveTo(...q);});c.lineWidth=width;c.strokeStyle=color;c.stroke();};
 const thick=Math.max(3,.29*scale);
 for(const points of paths)stroke(points,thick+4,'#17232c20',5);
 for(const points of paths){stroke(points,thick+1,'#7b8b94');stroke(points,thick-1,'#26343d');stroke(points,.8,'#f5f7facc');}
 const p=xy(project(track.pose(0,1)));c.fillStyle='#f4491f';c.beginPath();c.arc(...p,5,0,Math.PI*2);c.fill();
 c.font='15px "Slot Sans", sans-serif';c.fillStyle='#17232c';c.fillText('Partenza',p[0]+10,p[1]+5);
 c.font='13px "Slot Sans", sans-serif';c.fillStyle='#536571';c.fillText('Geometria reale · '+track.laneCount+' corsie',24,h-15);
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
  let featured=36;
  const showFeatured=()=>{
    const track=createTrack(MEETINGS[featured].level,{variant:featured,lanes:4});
    drawCourse($('featured-map'),track);this.animate('featured-map');
    $('featured-title').textContent=track.level.name;
    $('featured-info').textContent=track.level.subtitle+' · '+Math.round(track.length)+' m';
    $('featured-map').setAttribute('aria-label','Tracciato di '+track.level.name);
    for(const button of $('track-picker-list').children)button.setAttribute('aria-pressed',String(Number(button.dataset.featured)===featured));
  };
  for(const [id,step] of [['featured-prev',-1],['featured-next',1]])on(id,'click',()=>{featured=(featured+step+MEETINGS.length)%MEETINGS.length;showFeatured();});
  on('featured-race','click',()=>{choose('featured',featured);picker.close();this.hideHome();this.animate('lobby');$('start').focus({preventScroll:true});});
  document.querySelector('.featured-course').insertAdjacentHTML('beforeend',`<details class="technical-courses"><summary>${TECHNICAL_COURSE_IDS.length} sfide tecniche · Esse e chicane</summary><div>${TECHNICAL_COURSE_IDS.map(id=>`<button data-technical-course="${id}" disabled data-boot-disabled><strong>${TECHNICAL_COURSES[id].name}</strong><small>${TECHNICAL_COURSES[id].feature}</small></button>`).join('')}</div></details>`);
  on(document.querySelector('.technical-courses'),'click',e=>{
    const button=e.target.closest('[data-technical-course]');if(!button)return;
    featured=Number(button.dataset.technicalCourse);showFeatured();e.currentTarget.open=false;$('featured-race').focus();
  });
  this.courses=MEETINGS.map((meeting,id)=>({id,label:courseName(id)+' '+SECTORS[meeting.world][0]+' '+(TECHNICAL_COURSES[id]?.feature??'')}));
  const filterCourses=()=>{const found=searchCourses(this.courses,$('track-filter').value);$('track-picker-list').innerHTML=found.map(course=>`<button data-featured="${course.id}" aria-pressed="${course.id===featured}"><span>${SECTORS[MEETINGS[course.id].world][0]}</span><strong>${courseName(course.id)}</strong></button>`).join('');$('track-picker-empty').hidden=found.length>0;};
  on('track-filter','input',filterCourses);on('track-picker-list','click',event=>{const button=event.target.closest('[data-featured]');if(!button)return;featured=Number(button.dataset.featured);showFeatured();});
  filterCourses();showFeatured();
  document.querySelector('.home-save').insertAdjacentHTML('afterend',`<section class="playground-shelf" aria-labelledby="playground-title"><div class="section-heading"><h2 id="playground-title">Fuori dall’ordinario.</h2><p>Cinque ambienti, cinque modi di leggere la pista.</p></div><div class="playground-cards">${PLAYGROUNDS.map(world=>`<button data-playground="${world.id}" disabled data-boot-disabled><img src="${playgroundCard(world.id)}" width="640" height="360" loading="lazy" alt=""><span class="world-card-copy"><small>${world.tag.split(' / ')[1]?.toLocaleLowerCase('it')??world.tag}</small><strong>${world.name}</strong><span>${world.feature}</span></span></button>`).join('')}</div></section>`);
  on(document.querySelector('.playground-cards'),'click',e=>{const b=e.target.closest('[data-playground]');if(!b)return;choose('playground',b.dataset.playground);this.hideHome();this.animate('lobby');});
  $('mode-choices').insertAdjacentHTML('beforeend',MODES.map(([id,symbol,title,copy])=>`<button data-play-mode="${id}" disabled data-boot-disabled>${icon(symbol)}<span><strong>${title}</strong><small>${copy}</small></span></button>`).join(''));
  on('mode-choices','click',e=>{const b=e.target.closest('[data-play-mode]');if(b){choose(b.dataset.playMode);this.hideHome();this.animate('lobby');}});
  on('mode-home-button','click',()=>{home();this.showHome();});
  $('restore-arcade').hidden=!profile.hasBackup;
  on('restore-arcade','click',()=>{if(profile.restorePrevious()){restore();this.showHome();$('reset-note').textContent='Progressi precedenti ripristinati. La nuova partita è conservata come copia.';}});
  on('grid-start','click',()=>{$('qualifying-grid').hidden=true;grid();});
  on('grid-skip','click',()=>{session.reset();$('qualifying-grid').hidden=true;home();this.hideHome();});
  const iconButtons={'garage-open':'garage',fullscreen:'fullscreen',sound:'audio','compact-hud':'wheel','audio-settings':'motor','help-open':'spark','pause':'pause','mode-home-button':'arcade','tab-prev':'chevron','tab-next':'chevron'};
  for(const [id,symbol] of Object.entries(iconButtons)){const b=$(id);if(!['garage-open','mode-home-button'].includes(id))b.classList.add('round-action');b.setAttribute('aria-label',id==='garage-open'?'Garage · officina GT':id==='mode-home-button'?'Gara · scegli modalità':b.getAttribute('aria-label')||b.textContent);b.title=b.getAttribute('aria-label');b.innerHTML=icon(symbol)+(id==='garage-open'?'<span>Garage</span>':id==='mode-home-button'?'<span>Gara</span>':'');}
  $('start').insertAdjacentHTML('afterbegin',icon('play'));
  this.showHome();
 }
 animate(id){this.motion.reveal($(id),{kind:id.includes('map')||id.includes('preview')?'selection':'panel'});}
 ready(){this.film.activate();}
 destroy(){this.abort.abort();this.motion.destroy();this.film.destroy();}
 showHome(){$('qualifying-grid').hidden=true;window.scrollTo({top:0,behavior:'instant'});const world=openWorld(this.profile.data.results);$('lobby').scrollTop=0;$('mode-home').scrollTop=0;$('app').dataset.home='true';$('mode-home').hidden=false;$('home-progress').textContent='Il tuo campionato · mondo '+(world+1)+' di 10 · '+SECTORS[world][0];$('home-continue').textContent=this.profile.data.clubWins?this.profile.data.clubWins+' gare completate · riprendi la tua storia':'La tua prima GT è pronta. Il primo traguardo ti aspetta.';this.animate('mode-home');}
 hideHome(){window.scrollTo({top:0,behavior:'instant'});$('lobby').scrollTop=0;$('app').dataset.home='false';$('mode-home').hidden=true;}
 refresh(){
  const s=this.session,world=s.meeting?.world;
  const goal=s.challenge,node=$('race-objective');node.hidden=!goal?.enabled;if(goal?.enabled){node.replaceChildren();const title=document.createElement('strong'),copy=document.createElement('p');title.textContent=goal.label;copy.textContent=this.profile.hasChallenge?.(goal.key)?'Obiettivo conquistato':`${goal.hint??''}${goal.hint?' · ':''}+${goal.reward} CR alla prima riuscita`;node.append(title,copy);}
  $('chapter-title').textContent=s.track.playground?.name??(world!=null?SECTORS[world][0]:s.track.level.name);
  $('chapter-copy').textContent=s.track.playground?.brief??(world!=null?s.track.level.name+' · '+s.track.level.subtitle:MODES.find(m=>m[0]===s.mode)?.[3]||'Scegli il circuito e porta la tua auto in griglia.');
  $('chapter-kicker').textContent=world!=null?'CAPITOLO '+(world+1)+' · GARA '+(s.meeting.round+1)+' / 10':'SESSIONE LIBERA';
  $('start-label').textContent=s.mode==='time'?'Entra in pista':'Vai in griglia';
  const previewKey=[s.level,s.track.variant,s.mode,s.track.playground?.id,s.track.laneCount].join('/');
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
