import {loadingTrack} from './loading-track.js';
import {LoadingMotion59} from './motion59.js';

const SCENES={
 workshop:{label:'Officina',title:'La tua GT prende vita.',detail:'Prepariamo la macchina e le sue finiture.'},
 track:{label:'Pista',title:'Ogni curva, al suo posto.',detail:'Prepariamo il circuito e la sua luce.'},
 grid:{label:'Griglia',title:'Manca solo il semaforo.',detail:'Prepariamo la prima inquadratura.'}
};
const ORDER=Object.keys(SCENES);
const MARKUP=`
 <div class="loading-shell">
  <header class="loading-header"><strong class="loading-brand">SLOT<span>08</span></strong><span class="loading-tag">IL TUO PROSSIMO GIRO</span></header>
  <div class="loading-content">
   <div class="loading-visual" aria-hidden="true">
    ${ORDER.map(stage=>`<img class="loading-photo loading-${stage}-scene" src="${new URL('../../assets/loading/'+stage+'.webp?v=63.0.0',import.meta.url).href}" width="960" height="540" alt="" decoding="async" fetchpriority="${stage==='workshop'?'high':'low'}">`).join('')}
    <div class="loading-map">
     <svg viewBox="0 0 640 360" focusable="false"><path class="loading-map-bed" data-loading="track-bed"></path><path class="loading-map-route" data-loading="track-route" pathLength="100"></path><circle class="loading-map-start" data-loading="track-start" r="5"></circle></svg>
     <div class="loading-map-heading"><strong data-loading="track-name"></strong><span data-loading="track-detail"></span></div>
    </div>
    <div class="loading-scene-caption"><span data-loading="scene-number">01</span><span data-loading="scene-label">Officina</span></div>
   </div>
   <div class="loading-copy">
    <p class="loading-eyebrow">PREPARAZIONE GARA</p><h2 id="loading-title" data-loading="title">La tua GT prende vita.</h2>
    <p class="loading-detail" data-loading="detail">Prepariamo la macchina e le sue finiture.</p>
    <div class="loading-progress-head"><span data-loading="stage-label">Officina</span><strong class="loading-number" aria-hidden="true"><span data-loading="percent">0</span><small>%</small></strong></div>
    <div class="loading-progress" data-loading="progress" role="progressbar" aria-label="Caricamento della gara" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="loading-progress-fill" data-loading="fill"></div></div>
    <button class="loading-retry" data-loading="retry" type="button" hidden>Riprova</button>
   </div>
  </div>
  <ol class="loading-steps" aria-label="Fasi del caricamento"><li data-loading-stage="workshop"><span>01</span>Officina</li><li data-loading-stage="track"><span>02</span>Pista</li><li data-loading-stage="grid"><span>03</span>Griglia</li></ol>
  <p class="loading-announcement" data-loading="status" role="status" aria-live="polite" aria-atomic="true"></p>
 </div>`;

/** Presentation only: percentages and stage transitions come from the loader.
 * No simulated timer advances the bar. Repeated begin/complete calls are safe. */
export class LoadingScreen{
 constructor(doc=globalThis.document){
  this.document=doc;this.view=doc.defaultView??globalThis;this.revision=0;this.progress=0;this.stage='workshop';this.pendingPaints=new Set();this.destroyed=false;
  this.root=doc.getElementById('loading-screen');this.created=!this.root;
  if(this.root&&this.root.tagName!=='DIALOG'){
   const previous=this.root;this.root=doc.createElement('dialog');this.root.id='loading-screen';this.root.hidden=previous.hidden;
   if(!previous.hidden)this.root.setAttribute('open','');previous.replaceWith(this.root);
  }
  if(!this.root){this.root=doc.createElement('dialog');this.root.id='loading-screen';this.root.hidden=true;doc.body.appendChild(this.root);}
  this.root.classList.add('loading-screen');this.root.setAttribute('role','dialog');this.root.setAttribute('aria-modal','true');this.root.setAttribute('aria-labelledby','loading-title');this.root.removeAttribute('aria-label');this.root.tabIndex=-1;
  this.root.innerHTML=MARKUP;this.nodes={};this.motion=new LoadingMotion59(this.root,this.view);
  for(const key of ['title','detail','scene-number','scene-label','stage-label','percent','progress','fill','retry','status','track-bed','track-route','track-start','track-name','track-detail'])this.nodes[key]=this.root.querySelector(`[data-loading="${key}"]`);
  this.skipButton=doc.createElement('button');this.skipButton.className='launch-skip';this.skipButton.type='button';this.skipButton.hidden=true;this.skipButton.textContent='Vai alla griglia';this.skipButton.setAttribute('aria-label','Salta la presentazione del circuito e mostra la griglia');doc.body.appendChild(this.skipButton);
  this.onSkip=e=>{e.preventDefault();e.stopPropagation();this.skipAction?.();this.skipButton.hidden=true;doc.getElementById('game')?.focus({preventScroll:true});};
  this.onSkipKey=e=>{if(e.key===' '||e.key==='Enter')this.onSkip(e);};
  this.skipButton.addEventListener('click',this.onSkip);this.skipButton.addEventListener('keydown',this.onSkipKey);
  this.steps=[...this.root.querySelectorAll('[data-loading-stage]')];this.active=!this.root.hidden;
  this.onKey=e=>{
   if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return;
   e.stopPropagation();
   if(e.key==='Tab'){e.preventDefault();(this.nodes.retry.hidden?this.root:this.nodes.retry).focus({preventScroll:true});}
   else if(e.key===' '&&e.target!==this.nodes.retry)e.preventDefault();
  };
  this.onRetry=async()=>{
   if(!this.retryAction||this.nodes.retry.disabled)return;
   const revision=this.revision;this.nodes.retry.disabled=true;
   try{await this.retryAction();}catch(error){if(revision===this.revision)this.fail(error?.message||'Il caricamento non è riuscito.',{retry:this.retryAction});}
   finally{if(revision===this.revision)this.nodes.retry.disabled=false;}
  };
  this.onCancel=e=>e.preventDefault();this.root.addEventListener('cancel',this.onCancel);
  doc.addEventListener('keydown',this.onKey,true);this.nodes.retry.addEventListener('click',this.onRetry);
  this._render();
 }
 begin({title,stage='workshop',detail}={}){
  if(this.destroyed)return;
  this.revision++;this._cancelPaints();this.completion=null;this.skipButton.hidden=true;this.setTrack(null);
  if(!this.active||!this.previousFocus)this.previousFocus=this.document.activeElement;
  this.background=this.document.getElementById('app');
  if(this.background&&!this.background.contains(this.root)&&this.wasInert===undefined){this.wasInert=!!this.background.inert;this.background.inert=true;}
  this.active=true;this.root.hidden=false;this.root.dataset.state='loading';this.nodes.progress.setAttribute('aria-busy','true');
  this.customTitle=title;this.progress=0;this.stage=SCENES[stage]?stage:'workshop';this.detail=detail??SCENES[this.stage].detail;
  this.nodes.retry.hidden=true;this.nodes.retry.disabled=false;this.retryAction=null;
  this._render();this._announce(`${SCENES[this.stage].label}. ${this.detail}`);this._showModal();this.root.focus({preventScroll:true});this.motion.start();
 }
 setTrack(track){
  const map=loadingTrack(track);this.root.dataset.track=String(!!map);
  if(!map)return;this.motion.clearTitle();
  this.nodes['track-bed'].setAttribute('d',map.path);this.nodes['track-route'].setAttribute('d',map.path);
  this.nodes['track-start'].setAttribute('cx',map.start.x);this.nodes['track-start'].setAttribute('cy',map.start.y);
  this.nodes['track-name'].textContent=map.name;this.nodes['track-detail'].textContent=map.detail;
 }
 bindLaunch({skip}={}){this.skipAction=skip;}
 updateLaunch(session,active=false){
  if(this.destroyed)return;
  const hidden=this.active||session.status!=='countdown'||!active;
  if(hidden&&!this.skipButton.hidden&&this.document.activeElement===this.skipButton)this.document.getElementById('game')?.focus({preventScroll:true});
  this.skipButton.hidden=hidden;
 }
 update(percent,{stage=this.stage,detail}={}){
  if(this.destroyed||!this.active||this.root.dataset.state!=='loading')return;
  if(Number.isFinite(percent))this.progress=Math.min(100,Math.max(0,percent));
  const changed=SCENES[stage]&&stage!==this.stage;
  if(SCENES[stage])this.stage=stage;
  if(detail!==undefined)this.detail=detail;else if(changed)this.detail=SCENES[this.stage].detail;
  this._render();
  // Announce stage changes, not each percentage or downloaded item.
  if(changed)this._announce(`${SCENES[this.stage].label}. ${this.detail}`);
 }
 complete(){
  if(this.destroyed||!this.active||this.root.dataset.state==='error')return Promise.resolve(false);
  if(this.completion)return this.completion;
  const revision=this.revision;
  this.update(100,{stage:'grid',detail:'Tutto pronto. Ci vediamo in pista.'});this.root.dataset.state='complete';this.nodes.progress.setAttribute('aria-busy','false');this._announce('Caricamento completato. La gara è pronta.');
  this.completion=this._afterPaint().then(()=>{
   if(this.destroyed||revision!==this.revision)return false;
   this._close();return true;
  });
  return this.completion;
 }
 /** The page is usable while work goes on behind it: close without claiming 100%. */
 dismiss(){if(this.destroyed||!this.active)return;this.revision++;this._cancelPaints();this.completion=null;this._close();}
 fail(message='Il caricamento si è interrotto.',{retry}={}){
  if(this.destroyed)return;
  this.revision++;this._cancelPaints();this.completion=null;
  if(!this.active)this.begin();
  this.root.dataset.state='error';this.nodes.progress.setAttribute('aria-busy','false');
  this.nodes.title.textContent='Una breve sosta ai box.';this.nodes.detail.textContent=String(message);
  this.retryAction=retry??(()=>this.view.location?.reload());this.nodes.retry.hidden=false;this.nodes.retry.disabled=false;
  this._announce(`Caricamento interrotto. ${message}`);this.nodes.retry.focus();
 }
 _render(){
  const scene=SCENES[this.stage],current=ORDER.indexOf(this.stage),percent=Math.floor(this.progress);
  this.root.dataset.stage=this.stage;this.nodes.title.textContent=this.customTitle??scene.title;this.nodes.detail.textContent=this.detail??scene.detail;
  this.nodes['scene-number'].textContent=String(current+1).padStart(2,'0');this.nodes['scene-label'].textContent=scene.label;this.nodes['stage-label'].textContent=scene.label;
  this.nodes.percent.textContent=String(percent);this.nodes.progress.setAttribute('aria-valuenow',String(percent));this.nodes.progress.setAttribute('aria-valuetext',`${percent}% · ${scene.label}`);this.nodes.fill.style.transform=`scaleX(${this.progress/100})`;
  this.nodes['track-route'].style.strokeDashoffset=String(100-this.progress);
  this.steps.forEach((step,i)=>{step.dataset.state=i<current?'done':i===current?'current':'next';if(i===current)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');});
 }
 _announce(message){if(this.nodes.status.textContent!==message)this.nodes.status.textContent=message;}
 _afterPaint(){
  return new Promise(resolve=>{
   let frame,timer,left=3,done=false;
   const finish=()=>{if(done)return;done=true;if(frame!==undefined)this.view.cancelAnimationFrame?.(frame);this.view.clearTimeout(timer);this.pendingPaints.delete(finish);resolve();};
   this.pendingPaints.add(finish);
   const next=()=>{if(--left===0)finish();else frame=this.view.requestAnimationFrame(next);};
   // A background tab may suspend rAF. It must not trap the coordinator forever.
   timer=this.view.setTimeout(finish,180);
   if(this.view.requestAnimationFrame)frame=this.view.requestAnimationFrame(next);
  });
 }
 _cancelPaints(){for(const finish of [...this.pendingPaints])finish();}
 _showModal(){
  // Garage/graphics panels use the top layer too. Reopening puts this loading
  // dialog above the panel whose resources are currently being prepared.
  if(this.root.open)this.root.close?.();
  try{if(this.root.showModal)this.root.showModal();else this.root.setAttribute('open','');}
  catch{this.root.setAttribute('open','');}
 }
 _close(){
  this.motion.stop();this.active=false;if(this.root.open)this.root.close?.();this.root.removeAttribute('open');this.root.hidden=true;
  if(this.background&&this.wasInert!==undefined)this.background.inert=this.wasInert;
  this.wasInert=undefined;
  if(this.previousFocus?.isConnected&&(this.document.activeElement===this.root||this.root.contains(this.document.activeElement)))this.previousFocus.focus?.({preventScroll:true});
  this.previousFocus=null;
 }
 destroy(){
  if(this.destroyed)return;this.destroyed=true;this.revision++;this._cancelPaints();this._close();
  this.document.removeEventListener('keydown',this.onKey,true);this.root.removeEventListener('cancel',this.onCancel);this.nodes.retry.removeEventListener('click',this.onRetry);this.skipButton.removeEventListener('keydown',this.onSkipKey);this.skipButton.remove();if(this.created)this.root.remove();
 }
}
