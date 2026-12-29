import {icon} from './icons.js';
import {profileFor,GRAPHICS_PROFILES} from '../render/quality.js';
export function graphicsPreference(storage){
 let selected='ultra';
 try{
  const saved=storage?.getItem('slot08-graphics');
  if(storage?.getItem('slot08-quality42')==='1'&&GRAPHICS_PROFILES[saved])selected=saved;
  else{storage?.setItem('slot08-quality42','1');storage?.setItem('slot08-graphics','ultra');}
 }catch{}
 return selected;
}
export function installGraphics({renderer,storage,pause,prepare,signal}){
 const get=id=>document.getElementById(id),dialog=get('graphics-panel'),select=get('graphics-profile');
 get('graphics-open').innerHTML=icon('optics');get('graphics-open').title='Grafica e prestazioni';
 let selected=graphicsPreference(storage);
 const requested=new URLSearchParams(window.location.search).get('grafica');
 if(GRAPHICS_PROFILES[requested])selected=requested;
 const supported=typeof renderer.setQuality==='function';select.value=selected;select.disabled=!supported;
 renderer.setQuality?.(selected);
 if(renderer.mobile){
  const labels={photo:'HDR · 60 fps',race60:'Gara fluida · fino a 120 fps',mobile60:'Mobile HDR · 60 fps',auto:'Adattiva · fino a 120 fps',performance:'Fluidità · fino a 120 fps',quality:'Dettaglio · 60 fps',ultra:'Massima · si adatta al telefono'};
  for(const option of select.options)if(labels[option.value])option.textContent=labels[option.value];
 }
 get('graphics-open').addEventListener('click',()=>{pause();dialog.showModal();},{signal});
 get('graphics-close').addEventListener('click',()=>dialog.close(),{signal});
 select.addEventListener('change',()=>{selected=select.value;renderer.setQuality?.(selected);try{storage?.setItem('slot08-graphics',selected);}catch{}void prepare?.();},{signal});
 let last=-1;
 // Safari halves the rhythm of every page while the phone saves its battery.
 const slow=()=>!!renderer.mobile&&renderer.quality?.displayHz===30;
 return {get slowScreen(){return slow();},get fps(){return renderer.quality?.profile.fps??profileFor(selected).fps;},update(now){
  if(now-last<.5)return;last=now;
  const stats=renderer.stats?.()??{};
  if(!supported){get('graphics-live').textContent='Renderer di compatibilità · 3D non disponibile in questo browser';return;}
  const fps=Number.isFinite(stats.fps)&&stats.fps>0?Math.round(stats.fps)+' fps':'Misurazione in corso';
  get('graphics-live').textContent=`${stats.width??0} × ${stats.height??0} · ${fps} · ${renderer.kind.toUpperCase()}`;
  const display=renderer.quality?.displayHz;
  get('graphics-detail').textContent=renderer.kind==='2d'?'Vista di compatibilità 2D · risoluzione limitata e adattiva per mantenere il gioco fluido. Il rendering 4K richiede la modalità 3D.':selected==='ultra'&&renderer.mobile?`L’immagine esce con tutti i pixel dello schermo; il dettaglio della scena, ora al ${Math.round((stats.scale??1)*100)}%, sale quando il telefono ha margine.${slow()?' Lo schermo è fermo a 30 immagini al secondo: spegni il risparmio energetico nelle impostazioni della batteria.':display?' Schermo rilevato: '+display+' Hz.':''}`:selected==='ultra'?`Obiettivo 4K / 120 fps · dettaglio adattivo ${Math.round((stats.scale??1)*100)}%. Fino a 3840 px sul lato lungo;${display?' schermo rilevato '+display+' Hz.':' frequenza limitata dallo schermo.'} La risoluzione cresce quando c’è margine.`:`Obiettivo fino a ${renderer.quality?.profile.fps??profileFor(selected).fps} fps · risoluzione adattiva ${Math.round((stats.scale??1)*100)}%`;
  const node=get('scene-status');node.dataset.fps=(stats.fps||0).toFixed(1);node.dataset.drawCalls=stats.calls;node.dataset.triangles=stats.triangles;node.dataset.resolution=`${stats.width}x${stats.height}`;
 }};
}
