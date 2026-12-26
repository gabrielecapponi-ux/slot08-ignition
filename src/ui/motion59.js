/** Two films drawn in After Effects: the opening title, inside the picture of the
 * very first loading, and the rush of lights behind every loading. Both are only
 * decoration: silent, never waited for, absent with reduced motion or data saving. */
const url=id=>new URL('../../assets/motion59/'+id+'.mp4',import.meta.url).href;
export class LoadingMotion59{
 constructor(root,view=globalThis){
  this.films={};this.titled=false;
  const quiet=!!view.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||!!view.navigator?.connection?.saveData;
  if(quiet||typeof root.ownerDocument?.createElement?.('video')?.play!=='function')return;
  const picture=root.querySelector('.loading-visual');
  for(const [id,parent,loop] of [['passaggio',root,true],['sigla',picture,false]]){
   const film=root.ownerDocument.createElement('video');film.className='motion59 motion59-'+id;film.muted=true;film.playsInline=true;film.loop=loop;film.preload='none';film.tabIndex=-1;film.setAttribute('aria-hidden','true');film.setAttribute('playsinline','');
   film.addEventListener('playing',()=>{film.dataset.live='true';});film.addEventListener('ended',()=>this.end(film));film.addEventListener('error',()=>this.end(film));
   if(id==='passaggio')parent.prepend(film);else parent.append(film);this.films[id]=film;
  }
 }
 start(){for(const [id,film] of Object.entries(this.films)){if(id==='sigla'){if(this.titled)continue;this.titled=true;}if(!film.src)film.src=url(id);film.play().catch(()=>this.end(film));}}
 end(film){delete film.dataset.live;}
 /** A race has its own map in the picture: the title leaves at once. */
 clearTitle(){const film=this.films.sigla;if(film?.dataset.live){film.pause();this.end(film);}}
 stop(){for(const film of Object.values(this.films)){film.pause();this.end(film);}}
}
