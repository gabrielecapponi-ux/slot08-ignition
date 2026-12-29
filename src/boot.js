import {loadingScreen} from './ui/loading-session.js';
import {moveToLatest} from './ui/fresh57.js';

const loading=loadingScreen();
loading.begin({title:'Accendiamo il circuito',stage:'workshop',detail:'Avvio del gioco'});
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
// The offline edition runs from a blob: it has no server to ask and no newer copy to open.
const online=/^https?:/.test(import.meta.url),current=online?new URL(import.meta.url).searchParams.get('v'):null,base=online?new URL('../',import.meta.url):null;
if(online&&await moveToLatest({current,base}))await new Promise(()=>{});
// Reopened after a while from the Home Screen: refresh only on the home page, never during a race.
let checked=Date.now();
const idle=()=>document.visibilityState==='visible'&&document.getElementById('app')?.dataset.home==='true'&&!document.querySelector('dialog[open]');
document.addEventListener('visibilitychange',()=>{
 if(!online||Date.now()-checked<60000||!idle())return;
 checked=Date.now();void moveToLatest({current,base,allowed:idle});
});
/** From the second visit the files are already on the phone. */
async function keepOnPhone(){
 const shelf=globalThis.navigator?.serviceWorker,local=/^(?:localhost|127\.|\[::1\])/.test(location.hostname);
 if(!online||!shelf||!current||local&&!new URLSearchParams(location.search).has('sw'))return;
 try{
  await shelf.register(new URL('sw.js?v='+current,base).href,{scope:base.href});
  const worker=(await shelf.ready).active,urls=performance.getEntriesByType('resource').map(entry=>entry.name).filter(name=>name.startsWith(base.href)&&!/\.(?:mp4|mp3|ogg|wav|m4a)(?:\?|$)/.test(name));
  // Right after an update the old worker may still be on duty: its shelf is not for these files.
  if(worker?.scriptURL.endsWith('?v='+current))worker.postMessage({type:'keep',urls});
 }catch(error){console.info('Copia sul telefono non disponibile',error?.message);}
}
try{
 await import('./main.js');
 setTimeout(()=>void keepOnPhone(),4000);
}catch(error){
 console.error('Avvio Slot 08 interrotto',error);
 loading.fail('Il caricamento è stato interrotto. Riprova.',{retry:()=>location.reload()});
}
