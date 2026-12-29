import {hardwarePanel51,tyresPanel51,HARDWARE_LABELS51} from './garage-catalog51.js';
import {nextUpgrade51} from '../game/upgrade-stages51.js';
import {TYRES51} from '../game/tyres51.js';
import {hardwareComparison49} from '../game/hardware49.js';
import {PaddockMotion} from './paddock47.js';
import {garagePreview,activateGaragePreview} from './garage-preview48.js';
import {describePart} from '../game/part-effects.js';
import {setupBalance} from '../game/setup.js';
import {benchView,exactGarageModel} from '../render/part-bench.js';
import {onPartPhoto61,photoRevision61} from '../render/part-photos61.js';
import {previewReference,applyPreviewReference,referenceViewport} from '../render/preview-reference.js';
import { icon } from './icons.js';
import { PARTS, TRIM, PAINTS, DECALS, UPGRADE_LIMIT, PART_DETAILS, partPrice, hardwareName } from '../game/workshop.js';
import { FLEET,openWorld } from '../game/tour.js';
import {satin63} from '../game/paints63.js';
const DEPTS={fleet:'Scuderia',paint:'Colore',mechanics:'Meccanica',tyres:'Gomme',wheels:'Cerchi',wing:'Alettoni',hood:'Cofano',aero:'Aerodinamica',lights:'Luci',exhaust:'Scarichi',glass:'Abitacolo'};
const ROWS={wing:0,wheels:1,hood:2,aero:3,lights:4,exhaust:5};
const thumb=(row,col=0)=>`<span class="part-thumb" aria-hidden="true" style="background-position:${col*10}% ${row*100/6}%"></span>`;
const $=id=>document.getElementById(id);
export class Workshop {
 constructor(profile,session,renderer,onChange){this.motion=new PaddockMotion();this.profile=profile;this.session=session;this.renderer=renderer;this.onChange=onChange;this.department='fleet';this.category='wing';this.focus='fleet';this.choice=0;this.abort=new AbortController();this.showInstalledCar=false;this.thumbCache=new Map();
  const on=(id,type,fn)=>$(id).addEventListener(type,fn,{signal:this.abort.signal});
  this.primary=document.createElement('nav');this.primary.className='garage-primary50';this.primary.setAttribute('aria-label','Garage');
  this.primary.innerHTML='<button data-garage-page="fleet">Le tue auto</button><button data-garage-page="mechanics">Ricambi</button><button data-garage-page="paint">Personalizza</button>';
  document.querySelector('.atelier-nav').before(this.primary);
  this.primary.addEventListener('click',event=>{const button=event.target.closest('[data-garage-page]');if(button)this.select(button.dataset.garagePage);},{signal:this.abort.signal});
  this.activeCarLabel=document.createElement('small');this.activeCarLabel.id='garage-active-car50';$('atelier-model').after(this.activeCarLabel);
  this.previewStatus=document.createElement('p');this.previewStatus.className='garage-preview-status';this.previewStatus.setAttribute('role','status');$('part-bench').append(this.previewStatus);
  this.macroFallback=this.makeFallback($('part-bench'));
  this.carFallback=this.makeFallback($('orbit-pad'));
  this.balance=document.createElement('section');this.balance.className='setup-balance';this.balance.setAttribute('aria-label','Bilanciamento meccanico');document.querySelector('.garage-performance').prepend(this.balance);
  document.querySelector('.garage-panel').addEventListener('scroll',()=>{
   if(this.thumbnailFrame)return;
   this.thumbnailFrame=requestAnimationFrame(()=>{this.thumbnailFrame=0;if(!this.disposed&&this.latestThumbnailCar)this.paintThumbnails(this.latestThumbnailCar);});
  },{passive:true,signal:this.abort.signal});
  on('garage-close','click',()=>this.close());on('garage','cancel',()=>this.exit());
  const keys=Object.keys(DEPTS).filter(key=>!['fleet','mechanics','tyres'].includes(key));
  const move=step=>this.select(keys[(keys.indexOf(this.department)+step+keys.length)%keys.length],step);
  on('garage-categories','keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   if(event.key==='Home'||event.key==='End')this.select(keys[event.key==='Home'?0:keys.length-1]);
   else move(event.key==='ArrowRight'?1:-1);
   $('garage-categories').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  });
  on('tab-prev','click',()=>move(-1));on('tab-next','click',()=>move(1));
  on('garage-categories','click',e=>{const b=e.target.closest('[data-category]');if(b)this.select(b.dataset.category);});
  on('fleet-list','click',e=>{const b=e.target.closest('[data-car]');if(!b)return;this.chooseCar(Number(b.dataset.car));});
  let drag=null;on('orbit-pad','pointerdown',e=>{$('orbit-pad').setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];});
  on('orbit-pad','pointermove',e=>{if(drag){this.renderer.orbit?.((drag[0]-e.clientX)*.014,(e.clientY-drag[1])*.012);drag=[e.clientX,e.clientY];}});
  on('orbit-pad','lostpointercapture',()=>drag=null);
  on('garage-center','click',()=>{this.renderer.centerGarage?.();for(const b of $('garage-views').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.angle==='0.65'));});
  on('under-view','click',()=>{this.renderer.inspect?.('under');for(const b of $('garage-views').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id==='under-view'));});
  on('zoom-in','click',()=>this.renderer.magnify?.(1.2));on('zoom-out','click',()=>this.renderer.magnify?.(1/1.2));
  let start=null;const panel=document.querySelector('.garage-panel');
  const touchOptions={passive:true,signal:this.abort.signal};
  panel.addEventListener('touchcancel',()=>{start=null;},touchOptions);
  panel.addEventListener('touchstart',e=>{start=null;if(e.touches.length===1&&!e.target.closest('#part-options,select,input'))start=[e.touches[0].clientX,e.touches[0].clientY];},touchOptions);
  panel.addEventListener('touchend',e=>{if(start){const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)move(dx<0?1:-1);}start=null;},touchOptions);
  on('garage-show-car','click',()=>{this.showInstalledCar=!this.showInstalledCar;this.render();});
  this.stopPhotos=onPartPhoto61(()=>{if(this.disposed||!$('garage').open)return;cancelAnimationFrame(this.photoFrame);this.photoFrame=requestAnimationFrame(()=>{this.paintMacro();if(this.latestThumbnailCar)this.paintThumbnails(this.latestThumbnailCar);});});
  this.macroResize=new ResizeObserver(()=>{if($('garage').open&&!$('part-bench').hidden)this.paintMacro();});this.macroResize.observe($('part-macro'));
  on('compare-fit','click',()=>{this.compare=!this.compare;this.render();this.renderer.inspect?.(this.focus);});
  on('part-options','click',e=>{const button=e.target.closest('[data-choice]');if(button){this.compare=false;this.choice=Number(button.dataset.choice);this.focus=this.category;this.render();this.renderer.inspect?.(this.focus);this.previewMotion(this.focus);}});
  on('part-buy','click',()=>{
   if(this.department==='fleet'){
    const n=this.previewCar??this.profile.data.car;
    if(activateGaragePreview(this.profile,n)){this.session.carIndex=n;this.commit();this.render();this.onPreview?.();}
    return;
   }
   if(this.profile.equip(this.category,this.choice)){this.commit();this.render();this.fitted(this.category,PARTS[this.category].names[this.choice]);}
  });
  on('paint-options','click',e=>{const button=e.target.closest('[data-paint]');if(button&&this.profile.equip('paint',button.dataset.paint)){this.commit();this.render();}});
  on('decal-options','change',()=>{this.profile.equip('decal',Number($('decal-options').value));this.commit();this.render();});
  on('trim-options','click',e=>{const b=e.target.closest('[data-trim]');if(!b)return;
   if(this.profile.equip(b.dataset.trim,b.value)){this.commit();this.render();this.renderer.inspect?.(b.dataset.trim==='glass'?'glazing':'glass');$('trim-options').querySelector('[value="'+b.value+'"]')?.focus({preventScroll:true});}});
  on('upgrades','click',e=>{
    const system=e.target.closest('[data-system51]');if(system){const key=system.dataset.system51;if(key==='tyres')this.select('tyres');else{if(this.department==='tyres')this.select('mechanics');this.focus=key;this.mechanicalPreview=key;this.stage51=nextUpgrade51(this.profile.hardwareLevel(key));this.render();this.renderer.inspect?.(key);}return;}
    const stage=e.target.closest('[data-stage51]');if(stage){this.focus=stage.dataset.system;this.mechanicalPreview=this.focus;this.stage51=Number(stage.dataset.stage51);this.compare=false;this.render();this.renderer.inspect?.(this.focus);return;}
    const mount=e.target.closest('[data-mount51]');if(mount){if(this.profile.mountUpgrade(mount.dataset.mount51,Number(mount.dataset.level))){this.commit();this.mechanicalPreview=null;this.stage51=null;this.render();this.fitted(this.focus,hardwareName(this.focus,this.profile.data.upgrades[this.focus]));}return;}
    const tyre=e.target.closest('[data-tyre51]');if(tyre){this.tyreChoice51=Number(tyre.dataset.tyre51);this.compare=false;this.render();return;}
    const fitTyre=e.target.closest('[data-fit-tyre51]');if(fitTyre){if(this.profile.equip('tyres',Number(fitTyre.dataset.fitTyre51))){this.commit();this.render();this.fitted('wheels',TYRES51[Number(fitTyre.dataset.fitTyre51)].name);}return;}

    const preview=e.target.closest('[data-preview-upgrade]'),buy=e.target.closest('[data-upgrade]');
    if(preview){this.compare=false;this.focus=preview.dataset.previewUpgrade;this.mechanicalPreview=this.focus;this.render();this.renderer.inspect?.(this.focus);this.previewMotion(this.focus);}
    if(buy){this.focus=buy.dataset.upgrade;const bought=this.profile.upgrade(this.focus);if(bought)this.commit();this.mechanicalPreview=null;this.stage51=null;this.render();this.renderer.inspect?.(this.focus);if(bought)this.fitted(this.focus,({motor:'Motore',grip:'Tenuta',brake:'Freno motore',brush:'Spazzole',gearing:'Trasmissione',diffuser:'Fondo aerodinamico'})[this.focus]+' · livello '+this.profile.data.upgrades[this.focus]);}
    const tune=e.target.closest('[data-tuning]');if(tune&&this.profile.setTuning(tune.dataset.tuning)){this.commit();this.render();}
    if(e.target.closest('[data-reset-preview]')){this.mechanicalPreview=null;this.render();}
  });
  on('garage-views','click',e=>{const button=e.target.closest('[data-angle]');if(button){this.renderer.setGarageView?.(Number(button.dataset.angle));for(const b of $('garage-views').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));}});
 }
 select(key,direction){
  const previous=this.department,keys=Object.keys(DEPTS),panel=document.querySelector('.garage-panel');
  const rail=$('garage-categories'),sheet=panel.querySelector('.garage-sheet');
  const changed=key!==previous,reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focusInPage=sheet.contains(document.activeElement);
  if(changed){
   this.positions??=new Map();this.positions.set(previous,panel.scrollTop);
   this.motion.cancel();
  }
  this.compare=false;this.mechanicalPreview=null;if(changed)this.showInstalledCar=false;this.department=key;this.focus=key==='mechanics'?'motor':key;this.stage51=null;if(key==='mechanics'){this.mechanicalPreview='motor';this.stage51=nextUpgrade51(this.profile.hardwareLevel('motor'));}if(key==='tyres')this.tyreChoice51=this.profile.data.appearance.tyres||0;
  if(PARTS[key]){this.category=key;this.choice=this.profile.data.appearance[key];}
  this.render();this.renderer.inspect?.(this.focus);
  const onPrimary=key==='fleet'||key==='mechanics'||key==='tyres';
  const button=onPrimary?this.primary.querySelector('[aria-pressed=true]'):rail.querySelector('[aria-pressed=true]');
  if(changed){
   panel.scrollTop=this.positions.get(key)??0;
   if(focusInPage)button?.focus({preventScroll:true});
   this.motion.reveal(sheet,{direction:direction??Math.sign(keys.indexOf(key)-keys.indexOf(previous))});
  }
  if(onPrimary||!button)return;
  const visible=rail.getBoundingClientRect(),target=button.getBoundingClientRect();
  const delta=target.left<visible.left?target.left-visible.left:Math.max(0,target.right-visible.right);
  if(delta)rail.scrollBy({left:delta,behavior:reduce?'instant':'smooth'});
 }
 chooseCar(chassis){
  this.previewCar=chassis;this.mechanicalPreview=null;this.compare=false;
  // An available car is selected by its card. Locked cars remain labelled previews.
  if(activateGaragePreview(this.profile,chassis)){this.session.carIndex=this.profile.data.car;this.commit();}
  this.render();this.onPreview?.();$('fleet-list').querySelector('[data-car="'+chassis+'"]')?.focus({preventScroll:true});
 }
 previewMotion(key){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.renderer.fitPart?.(key);}
 fitted(key,name){
  const note=$('fitting-status');note.textContent='Montaggio · '+name;note.hidden=false;
  clearTimeout(this.fittingTimer);this.motion.reveal(document.querySelector('.garage-selection'),{kind:'selection'});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   this.renderer.fitPart?.(key);
  }
  this.fittingTimer=setTimeout(()=>{note.textContent='Montato · '+name;this.fittingTimer=setTimeout(()=>note.hidden=true,1250);},1200);
 }
 commit(){this.compare=false;this.pendingSetup=true;}
 applySetup(){this.pendingSetup=false;this.session.carIndex=this.profile.data.car;this.session.tuning=this.profile.vehicle.tuning;this.session.configure({upgrades:this.profile.data.upgrades,appearance:this.profile.data.appearance});this.onChange();}
 open(){this.preparedOnce=false;this.showInstalledCar=false;this.previewCar=this.profile.data.car;this.session.pause();this.choice=this.profile.data.appearance[this.category];$('app').dataset.garage='true';document.body.classList.add('garage-open');$('garage').showModal();this.select(this.department);this.motion.reveal(document.querySelector('.garage-panel'));$('garage-close').focus({preventScroll:true});}
 exit(){this.prepareRevision=(this.prepareRevision||0)+1;if(this.pendingSetup)this.applySetup();clearTimeout(this.fittingTimer);$('fitting-status').hidden=true;this.motion.cancel();document.body.classList.remove('garage-open');delete $('app').dataset.garage;this.renderer.setGarageMacro?.(false);this.renderer.setGarage?.(false);}
 close(){this.exit();$('garage').close();}
 render(){const p=this.profile,d=p.data,catalog=PARTS[this.category];
  clearTimeout(this.fittingTimer);$('fitting-status').hidden=true;
  const active=document.activeElement;
  const focusAttr=['data-car','data-choice','data-paint','data-system51','data-stage51','data-mount51','data-tyre51','data-fit-tyre51','data-upgrade','data-preview-upgrade','data-reset-preview','data-trim','aria-label'].find(attr=>active?.hasAttribute(attr));
  const focusValue=focusAttr&&active.getAttribute(focusAttr);
  const dep=this.department;$('garage').dataset.department=dep;
  const page=dep==='fleet'?'fleet':(dep==='mechanics'||dep==='tyres')?'mechanics':'paint';$('garage').dataset.page=page;
  const actionParent=page==='mechanics'?$('garage'):document.querySelector('.garage-selection');for(const id of ['garage-show-car','fitting-status'])if($(id).parentElement!==actionParent)actionParent.append($(id));
  for(const button of this.primary.children)button.setAttribute('aria-pressed',String(button.dataset.garagePage===page));
  this.activeCarLabel.textContent='In gara: '+FLEET[d.car].name;
  const shown=dep==='fleet'?(this.previewCar??d.car):d.car;
  $('atelier-model').textContent=FLEET[shown].name;
  $('department').textContent=DEPTS[dep];
  $('fleet-list').hidden=dep!=='fleet';$('pieces').hidden=!PARTS[dep];
  document.querySelector('.garage-performance').hidden=!['mechanics','tyres'].includes(dep);document.querySelector('.garage-finish').hidden=dep!=='paint';
  $('fleet-list').innerHTML=FLEET.map((c,i)=>({c,i})).sort((a,b)=>a.c.world-b.c.world).map(({c,i})=>{
   const locked=!p.canDrive(i),level=d.car===i?d.upgrades.motor:(d.vehicles[i]?.upgrades.motor??0);
   const state=d.car===i?'Selezionata per la gara':locked?'Anteprima · si sblocca nel mondo '+(c.world+1):'Tocca per usarla in gara';
   return `<button data-car="${i}" data-locked="${locked}" data-preview="${locked&&shown===i}" aria-pressed="${d.car===i}" aria-label="${c.name}, ${state}"><span aria-hidden="true" class="fleet-thumb" style="background-position:${(i%3)*50}% ${Math.floor(i/3)*50}%"></span><span class="fleet-copy"><strong>${c.name}</strong><small>${c.type}</small><small class="fleet-state">${state}</small><small>Motore livello ${level}</small><span class="bars60">${[['Velocità',c.speed],['Spinta',c.drive],['Tenuta',c.grip]].map(([label,v])=>`<span>${label} ${Math.round(v*100)}%<i style="--v:${Math.round(Math.max(12,Math.min(100,34+(v-1)*220)))}%"></i></span>`).join('')}</span></span></button>`;
  }).join('');
  $('trim-options').hidden=dep!=='glass';
  if(dep==='glass')$('trim-options').innerHTML=Object.entries(TRIM).filter(([key])=>key==='glass').map(([key,options])=>'<h3>'+(key==='glass'?'Vetri':'Sedili')+'</h3>'+options.map(([color,name])=>`<button data-trim="${key}" value="${color}" aria-pressed="${color===d.appearance[key]}">${name}</button>`).join('')).join('');
  $('garage-wallet').textContent=d.credits+' CR';
  if(!$('garage-categories').childElementCount)$('garage-categories').innerHTML=Object.entries(DEPTS).map(([key,label])=>`<button data-category="${key}">${icon({fleet:'garage',paint:'paint',mechanics:'motor',wheels:'tyre',wing:'wing',hood:'hood',aero:'aero',lights:'lights',exhaust:'exhaust',glass:'glass'}[key])}<span>${label}</span></button>`).join('');
  for(const b of $('garage-categories').children)b.setAttribute('aria-pressed',String(b.dataset.category===dep));
  $('part-options').innerHTML=catalog.names.map((name,i)=>`<button data-choice="${i}" aria-pressed="${i===this.choice}">${i?thumb(ROWS[this.category],i):'<canvas class="part-thumb automatic-thumb" width="256" height="192" aria-hidden="true"></canvas>'}<strong>${name}</strong><small>${p.owns(this.category,i)?d.appearance[this.category]===i?'MONTATO':'DISPONIBILE':partPrice(i)+' CR'}</small></button>`).join('');
  $('garage-views').hidden=false;$('part-name').textContent=catalog.label+' / '+catalog.names[this.choice];$('part-buy').hidden=!PARTS[dep];$('part-buy').textContent=this.choice===d.appearance[this.category]?'Montato':p.owns(this.category,this.choice)?'Monta ricambio':'Acquista · '+partPrice(this.choice)+' CR';$('part-buy').disabled=this.choice===d.appearance[this.category]||!p.owns(this.category,this.choice)&&partPrice(this.choice)>d.credits;
  if(dep==='fleet'){
   const active=shown===d.car,locked=!p.canDrive(shown);
   $('part-buy').hidden=true;$('part-buy').textContent=active?'Auto in gara':locked?'Disponibile dal mondo '+(FLEET[shown].world+1):'Usa in gara';$('part-buy').disabled=active||locked;
  }
  $('paint-options').innerHTML=PAINTS.map((color,i)=>`<button data-paint="${color}" aria-label="Vernice ${i+1}" aria-pressed="${d.appearance.paint===color}" style="--paint:${satin63(color)}"></button>`).join('');
  $('decal-options').innerHTML=DECALS.map((v,i)=>`<option value="${i}" ${i===d.appearance.decal?'selected':''}>${v}</option>`).join('');
  const labels={motor:['Motore','Spinta +6% e regime massimo +3,4% per livello'],grip:['Magnete di trazione','Tenuta +2,7% per livello · magnete sotto il telaio'],brake:['Freno motore','Freno motore +8% per livello · scheda sul telaio'],brush:['Spazzole in rame','Spinta +2,2% per livello'],gearing:['Pignone e corona','Regime di velocità +1,8% per livello'],diffuser:['Fondo aerodinamico','Minore resistenza all’aria sui rettilinei']};
  const balanceUpgrades=this.mechanicalPreview?{...d.upgrades,[this.mechanicalPreview]:this.stage51??nextUpgrade51(d.upgrades[this.mechanicalPreview])}:d.upgrades;
  const balance=setupBalance(balanceUpgrades,this.session.difficulty);this.balance.dataset.status=balance.status;
  const balanceOpen=this.balance.querySelector('details')?.open;
  this.balance.innerHTML=`<details ${balanceOpen?'open':''}><summary>${this.mechanicalPreview?'Assetto in prova':'Il tuo assetto'} · ${balance.status==='balanced'?'bilanciato':'da bilanciare'}</summary><div>${[['power','Spinta'],['grip','Tenuta'],['brake','Freno']].map(([key,label])=>`<span>${label}<b>+${Math.round((balance[key]-1)*100)}%</b></span>`).join('')}</div><p>${balance.advice}</p><small>Incrementi meccanici rispetto alla serie. La velocità d’ingresso e il fondo cambiano il limite in curva.</small></details>`;

  $('upgrades').innerHTML=dep==='tyres'?tyresPanel51(p,this.tyreChoice51):hardwarePanel51(p,HARDWARE_LABELS51[this.focus]?this.focus:'motor',this.mechanicalPreview?this.stage51??nextUpgrade51(d.upgrades[this.mechanicalPreview]):d.upgrades[this.focus]??0);
  $('part-detail').textContent=[PART_DETAILS[this.category][this.choice],describePart(this.category,this.choice)].filter(Boolean).join(' ');
  $('garage-note').textContent=dep==='glass'?'Vista aperta di sedili, cinture e vetratura.':dep==='mechanics'?(this.mechanicalPreview?'ANTEPRIMA · nessun credito speso. Monta per acquistare.':'Meccanica sotto la scocca: la vista aperta mostra il modello montato. In gara resta installato sulla stessa auto.'):PARTS[dep]?'Ogni ricambio montato resta su questa auto anche in gara. Il montaggio cambia questa auto in gara. Confronta la forma e l’effetto prima di acquistare.':'';
  $('garage-preview-caption').textContent=dep==='fleet'?(shown===d.car?'Questa è la macchina che guiderai':'Anteprima bloccata. In gara resta '+FLEET[d.car].name):'Modifiche per '+FLEET[d.car].name;
  if(!PARTS[dep])$('part-name').textContent=dep==='tyres'?'Gomme / '+TYRES51[this.tyreChoice51||0].name:dep==='mechanics'?(labels[this.focus]?.[0]??DEPTS[dep]):FLEET[shown].name+' / '+DEPTS[dep];
  if(focusAttr&&!active.isConnected){
   const section=document.querySelector('.garage-sheet');
   const replacement=[...section.querySelectorAll('button['+focusAttr+']')].find(node=>
      node.getAttribute(focusAttr)===focusValue&&node.value===active.value&&!node.closest('[hidden]'));
   if(replacement&&!replacement.disabled)replacement.focus({preventScroll:true});
   else if(replacement?.disabled)replacement.parentElement.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  const preview=garagePreview(p,shown);
  const previewUpgrades=dep==='fleet'?preview.upgrades:this.mechanicalPreview?{...d.upgrades,[this.mechanicalPreview]:this.stage51??nextUpgrade51(d.upgrades[this.mechanicalPreview])}:d.upgrades;
  document.querySelector('#garage').dataset.bay=dep==='fleet'?'scuderia':'officina';
  const appearance=dep==='fleet'?preview.appearance:dep==='tyres'&&!this.compare?{...d.appearance,tyres:this.tyreChoice51}:PARTS[dep]&&!this.compare?{...d.appearance,[dep]:this.choice}:d.appearance;
  const upgrades=this.compare?d.upgrades:previewUpgrades;
  this.renderer.setGarage?.(true,appearance,upgrades,shown);
  const inspectable=Boolean(PARTS[dep])||dep==='mechanics'||dep==='tyres';
  $('garage').dataset.inspectable=String(inspectable);
  const macro=inspectable&&!this.showInstalledCar;
  $('garage').dataset.preview=macro?'part':'car';
  $('part-bench').hidden=!macro;$('garage-show-car').hidden=!inspectable;
  $('garage-show-car').textContent=macro?'Vedi auto':'Vedi ricambio';
  $('garage-show-car').setAttribute('aria-pressed',String(this.showInstalledCar));
  $('garage-views').hidden=macro;this.renderer.setGarageMacro?.(macro);
  this.paintThumbnails({appearance:d.appearance,upgrades:d.upgrades,chassis:shown});
  if(inspectable){
    const key=PARTS[dep]?dep:this.focus;
    this.macroSpec={car:{appearance,upgrades,chassis:shown},key};
    const fitted=dep==='tyres'?this.tyreChoice51===(d.appearance.tyres||0):PARTS[dep]?this.choice===d.appearance[dep]:!this.mechanicalPreview;
    $('compare-fit').hidden=fitted;
    $('compare-fit').textContent=this.compare?'Mostra anteprima':'Confronta con il montato';
    $('bench-caption').textContent=(this.compare||fitted?'MONTATO':'ANTEPRIMA')+' · '+(dep==='tyres'?TYRES51[appearance.tyres||0].name:PARTS[dep]?catalog.names[appearance[dep]]:hardwareName(key,upgrades[key]));
    $('garage-preview-caption').textContent=$('bench-caption').textContent;
    if(macro)this.paintMacro();
  }
  this.paintCarAvailability?.(shown);
 }
 makeFallback(parent){
  const box=document.createElement('div');box.className='garage-preview-fallback';box.hidden=true;
  const image=document.createElement('span');image.className='garage-reference-image';image.setAttribute('role','img');
  const message=document.createElement('p');const retry=document.createElement('button');retry.type='button';retry.textContent='Riprova anteprima';
  retry.addEventListener('click',async event=>{event.stopPropagation();retry.disabled=true;retry.textContent='Caricamento…';try{await this.prepared({retry:true});}finally{retry.disabled=false;retry.textContent='Riprova anteprima';}},{signal:this.abort.signal});
  box.addEventListener('pointerdown',event=>event.stopPropagation(),{signal:this.abort.signal});
  box.append(image,message,retry);parent.append(box);return {box,image,message,retry};
 }
 showFallback(fallback,car,key,result){
  if(!fallback)return;
  fallback.box.hidden=result.pixels>0||result.status==='loading';
  if(fallback.box.hidden)return;
  const reference=previewReference(car,key);fallback.image.innerHTML=referenceViewport(reference);
  fallback.image.setAttribute('aria-label',reference.label);
  fallback.message.textContent='Immagine di riferimento · '+reference.label;
  fallback.retry.hidden=result.status==='loading';
 }
 paintCarAvailability(shown){
  const studio=this.renderer.studio??this.renderer,fleet=studio.fleet,model=exactGarageModel(fleet,shown);
  this.showFallback(this.carFallback,{chassis:shown},'car',{pixels:model?1:0,status:fleet?.status?.(shown)==='error'?'unavailable':'loading'});
  if(this.carFallback)$('orbit-pad').setAttribute('aria-hidden',String(this.carFallback.box.hidden));
 }
 async prepared({retry=false}={}){
  const revision=this.prepareRevision=(this.prepareRevision||0)+1;
  const shown=this.department==='fleet'?(this.previewCar??this.profile.data.car):this.profile.data.car;
  const studio=this.renderer.studio??this.renderer;
  // The root loading session awaits this hook after kit/fleet preparation. Also
  // serve an explicit retry locally; never restart downloads in render().
  try{
   await studio.ready;
   if(retry)await studio.prepareAssets?.({retry:true});
   if(retry&&studio.kit?.prepareWorkshop)await studio.kit.prepareWorkshop();
   if(studio.fleet)await studio.fleet.load(shown,{retry});
  }catch(error){this.previewError=error;}
  if(this.disposed||revision!==this.prepareRevision||!$('garage').open)return;
  this.preparedOnce=true;this.thumbCache.clear();this.render();
 }
 paintMacro(){
  if(!this.macroSpec||$('part-bench').hidden)return;
  const canvas=$('part-macro'),rect=canvas.getBoundingClientRect();
  if(rect.width>0&&rect.height>0){
   const density=Math.min(2,globalThis.devicePixelRatio||1,1600/rect.width,1000/rect.height);
   const w=Math.max(1,Math.round(rect.width*density)),h=Math.max(1,Math.round(rect.height*density));
   if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  }
  const {car,key}=this.macroSpec,result=benchView(canvas,this.renderer,car,key),studio=this.renderer.studio??this.renderer;
  if(!result.pixels&&(this.preparedOnce||studio.fleet?.status?.(car.chassis)==='error'))result.status='unavailable';
  canvas.hidden=!result.pixels;canvas.dataset.rendered=String(result.pixels>0);
  if(this.previewStatus){this.previewStatus.textContent=result.reason;this.previewStatus.hidden=!result.reason;}
  this.showFallback(this.macroFallback,car,key,result);return result;
 }
 paintThumbnails(car){
  this.latestThumbnailCar=car;
  const studio=this.renderer.studio??this.renderer,kit=studio.kit;
  const version=[kit?.revision,studio.fleet?.revision,exactGarageModel(studio.fleet,car.chassis)?.uuid,photoRevision61()].join(':');
  if(this.thumbKit!==kit||this.thumbVersion!==version){this.thumbKit=kit;this.thumbVersion=version;this.thumbCache.clear();}
  const render=(canvas,key,level,automatic=false)=>{
   // Software macro thumbnails have real depth tests. Draw only the visible
   // catalogue rows; scrolling schedules the next ones without blocking entry.
   if(canvas.getBoundingClientRect&&globalThis.innerHeight){
    const r=canvas.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight+120)return;
   }
   const config=automatic?{...car,appearance:{...car.appearance,[key]:0}}:{...car,upgrades:{...car.upgrades,[key]:level}};
   const token=automatic?'auto:'+key+':'+JSON.stringify(config):key+':'+level+':'+car.chassis+':'+(car.appearance?.aero||0);
   let tile=this.thumbCache.get(token),result;
   if(!tile){
    tile=document.createElement('canvas');tile.width=256;tile.height=192;result=benchView(tile,this.renderer,config,key);
    if(result.pixels){this.thumbCache.set(token,tile);if(this.thumbCache.size>24)this.thumbCache.delete(this.thumbCache.keys().next().value);}
   }
   const ctx=canvas.getContext('2d');
   if(ctx&&(!result||result.pixels)){
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(tile,0,0,canvas.width,canvas.height);canvas.dataset.rendered='true';
    if(canvas.style)canvas.style.backgroundImage='';
   }else{
    canvas.dataset.rendered='false';
    if(!ctx||result?.status==='unavailable'||this.preparedOnce||studio.fleet?.status?.(car.chassis)==='error')applyPreviewReference(canvas,previewReference(config,key));
   }
  };
  if(this.department==='tyres')for(const canvas of $('upgrades').querySelectorAll('[data-tyre-preview]')){const config={...car,appearance:{...car.appearance,tyres:Number(canvas.dataset.tyrePreview)}};const result=benchView(canvas,this.renderer,config,'tyres');canvas.dataset.rendered=String(result.pixels>0);if(!result.pixels)applyPreviewReference(canvas,previewReference(config,'tyres'));}
  if(this.department==='mechanics')for(const canvas of $('upgrades').querySelectorAll('[data-hardware]'))render(canvas,canvas.dataset.hardware,Number(canvas.dataset.level));
  if(PARTS[this.department]){const canvas=$('part-options').querySelector('.automatic-thumb');if(canvas)render(canvas,this.department,0,true);}
 }
 destroy(){this.disposed=true;this.prepareRevision=(this.prepareRevision||0)+1;clearTimeout(this.fittingTimer);if(this.thumbnailFrame)cancelAnimationFrame(this.thumbnailFrame);this.motion.destroy();this.abort.abort();this.macroResize?.disconnect();this.stopPhotos?.();this.thumbCache.clear();}

}
