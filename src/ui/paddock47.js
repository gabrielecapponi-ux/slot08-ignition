// Short, interruptible UI motion. Never owns an input, simulation or render loop.
export class PaddockMotion {
 constructor(view=globalThis){this.query=view.matchMedia?.('(prefers-reduced-motion: reduce)');this.active=new Map();this.changed=()=>{if(this.query?.matches)this.cancel();};this.query?.addEventListener?.('change',this.changed);}
 reveal(node,{direction=1,kind='panel'}={}){
  if(!node)return;this.active.get(node)?.cancel();this.active.delete(node);
  if(this.query?.matches||!node.animate)return;
  const distance=kind==='selection'?8:20,duration=kind==='selection'?180:260;
  const animation=node.animate([{opacity:.4,transform:`translateX(${direction*distance}px)`},{opacity:1,transform:'translateX(0)'}],{duration,easing:'cubic-bezier(.22,1,.36,1)'});
  this.active.set(node,animation);animation.onfinish=()=>{if(this.active.get(node)===animation)this.active.delete(node);};
 }
 cancel(){for(const animation of this.active.values())animation.cancel();this.active.clear();}
 destroy(){this.cancel();this.query?.removeEventListener?.('change',this.changed);}
}
export function searchCourses(courses,query){
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it');
 const words=normalize(query).trim().split(/\s+/).filter(Boolean);
 return courses.filter(course=>words.every(word=>normalize(course.label).includes(word)));
}

// A single optional establishing shot. The still remains the fallback at every
// interruption; no requests are made before boot or on reduced-data devices.
export class PaddockFilm {
 constructor(video,app,{source=new URL('../../assets/studio51/menu-reveal.mp4',import.meta.url).href,view=globalThis}={}){
  this.video=video;this.app=app;this.source=source;this.view=view;this.document=video.ownerDocument;this.ready=false;this.visible=false;this.used=false;this.abort=new AbortController();
  this.query=view.matchMedia?.('(prefers-reduced-motion: reduce)');this.update=()=>this.sync();
  this.query?.addEventListener?.('change',this.update);view.navigator?.connection?.addEventListener?.('change',this.update);
  this.document.addEventListener('visibilitychange',this.update,{signal:this.abort.signal});
  video.addEventListener('playing',()=>{if(this.allowed())video.classList.add('is-playing');else this.stop();},{signal:this.abort.signal});
  for(const event of ['ended','error'])video.addEventListener(event,()=>this.stop(),{signal:this.abort.signal});
  this.intersection=new view.IntersectionObserver(entries=>{this.visible=entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.15);this.sync();},{threshold:.15});this.intersection.observe(video.parentElement);
  this.observer=new view.MutationObserver(this.update);this.observer.observe(app,{attributes:true,attributeFilter:['data-home','data-garage','data-state','data-minigame']});
 }
 allowed(){return this.ready&&this.visible&&!this.query?.matches&&!this.view.navigator?.connection?.saveData&&!this.document.hidden&&this.app.dataset.home==='true'&&this.app.dataset.state==='ready'&&this.app.dataset.garage!=='true'&&this.app.dataset.minigame!=='true';}
 activate(){this.ready=true;this.sync();}
 sync(){if(!this.allowed()){this.stop();return;}if(this.used)return;this.used=true;this.video.muted=true;this.video.src=this.source;this.video.play()?.catch(()=>this.stop());}
 stop(){this.video.pause();this.video.classList.remove('is-playing');}
 destroy(){this.stop();this.abort.abort();this.observer.disconnect();this.intersection.disconnect();this.query?.removeEventListener?.('change',this.update);this.view.navigator?.connection?.removeEventListener?.('change',this.update);this.video.removeAttribute('src');this.video.load();}
}
