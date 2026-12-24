/** The story's animated scenes. Full screen, always skippable; whenever a film
 * cannot be shown the caller falls back to the illustrated dialogue. */
export const FILMS=Object.freeze({
 prologo:[[.2,5.8,'Quando il club chiude, le macchinine corrono sul serio.','ivo']],
 'sol-sfida':[[0,4,'Adesso solo noi due. All’ultimo giro non ti aspetto!','sol']],'sol-vinto':[[1.6,5,'Pulita fino in fondo! Tieni il mio scudo.','sol']],
 'volt-sfida':[[0,4,'Uno contro uno. Quando vedi blu, cambia corsia!','volt']],'volt-vinto':[[1.6,5,'Va bene, va bene. L’onda è tua.','volt']],
 'nyx-sfida':[[0,4,'Al terzo giro non mi vedrai più.','nyx']],'nyx-vinto':[[1.6,5,'Hai aspettato il momento giusto. Prendi il magnete.','nyx']],
 'vega-sfida':[[0,4,'Non so nemmeno io che cosa farò. Divertente, no?','vega']],'vega-vinto':[[1.6,5,'Che corsa! Prendi la mia riserva.','vega']],
 'apex-sfida':[[0,4,'Nessun trucco. Tre giri, e il cronometro decide.','apex']],'apex-vinto':[[1.6,5,'Tempo valido. I miei meccanici lavorano per te.','apex']],
 'kiro-sfida':[[0,4,'Tutto o niente! O vinco, o mi raccolgono sulla Luna!','kiro']],'kiro-vinto':[[1.6,5,'Che volo! Ti regalo il fantasma.','kiro']],
 'nitro-sfida':[[0,4,'Se mi stai attaccata sbaglio. Quindi non starmi attaccata!','nitro']],'nitro-vinto':[[1.6,5,'L’hai fatto! Prendi il mio turbo.','nitro']],
 'zero-sfida':[[0,4.4,'Mi ha chiuso in un cassetto il giorno in cui ha costruito te.','zero']],
 finale:[[4,8,'Bentornato a casa.','ivo']]
});
export const filmURL=id=>new URL('../../assets/film54/'+id+'.mp4?v=56.0.0',import.meta.url).href;
export const captionAt=(id,time)=>FILMS[id]?.find(([from,to])=>time>=from&&time<to)??null;
export class Film54{
 constructor({names={},patience=6000,onState=()=>{},sound=()=>true}={}){
  Object.assign(this,{names,patience,onState,sound});
  const node=document.createElement('dialog');node.id='film54';node.setAttribute('aria-label','Scena della storia');
  node.innerHTML='<video playsinline preload="none"></video><p class="film-caption54" aria-live="polite" hidden></p><button class="film-sound54" hidden>Attiva l’audio</button><button class="film-skip54">Salta</button>';
  document.body.append(node);this.node=node;this.video=node.querySelector('video');this.caption=node.querySelector('p');this.unmute=node.querySelector('.film-sound54');
  node.addEventListener('cancel',e=>{e.preventDefault();this.end(true);});node.querySelector('.film-skip54').addEventListener('click',()=>this.end(true));
  this.unmute.addEventListener('click',()=>{this.video.muted=false;this.unmute.hidden=true;});
  this.video.addEventListener('timeupdate',()=>this.subtitle());this.video.addEventListener('ended',()=>this.end(true));this.video.addEventListener('error',()=>{if(this.done)this.end(this.started);});
 }
 get open(){return this.node.open;}
 subtitle(){
  const line=captionAt(this.id,this.video.currentTime),key=line?this.id+line[0]:'';if(this.shown===key)return;this.shown=key;
  this.caption.hidden=!line;if(line){this.caption.textContent=line[2];const voice=this.names[line[3]];if(voice){const b=document.createElement('b');b.textContent=voice.name;b.style.color=voice.color;this.caption.prepend(b);}}
 }
 /** Resolves true when the scene was shown (or skipped), false if unavailable. */
 play(id){
  if(!FILMS[id]||this.done)return Promise.resolve(false);
  this.id=id;this.started=false;this.shown=null;this.caption.hidden=true;this.unmute.hidden=true;const v=this.video;
  return new Promise(done=>{
   this.done=done;this.onState(true);v.src=filmURL(id);v.muted=!this.sound();this.node.showModal();
   this.timer=setTimeout(()=>{if(!this.started)this.end(false);},this.patience);
   const go=()=>{this.started=true;clearTimeout(this.timer);this.node.dataset.live='true';};
   v.addEventListener('playing',go,{once:true});
   v.play().catch(()=>{if(!this.done)return;v.muted=true;this.unmute.hidden=!this.sound();v.play().catch(()=>this.end(false));});
  });
 }
 end(shown){
  const done=this.done;if(!done)return;this.done=null;clearTimeout(this.timer);this.video.pause();this.video.removeAttribute('src');this.video.load();delete this.node.dataset.live;if(this.node.open)this.node.close();this.onState(false);done(!!shown);
 }
}
