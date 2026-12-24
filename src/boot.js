import {loadingScreen} from './ui/loading-session.js';
import {moveToLatest} from './ui/fresh57.js';

const loading=loadingScreen();
loading.begin({title:'Accendiamo il circuito',stage:'workshop',detail:'Avvio del gioco'});
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const current=new URL(import.meta.url).searchParams.get('v'),base=new URL('../',import.meta.url);
if(await moveToLatest({current,base}))await new Promise(()=>{});
// Reopened after a while from the Home Screen: refresh only on the home page, never during a race.
let checked=Date.now();
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState!=='visible'||Date.now()-checked<60000||document.getElementById('app')?.dataset.home!=='true'||document.querySelector('dialog[open]'))return;
 checked=Date.now();void moveToLatest({current,base});
});
try{
 await import('./main.js');
}catch(error){
 console.error('Avvio Slot 08 interrotto',error);
 loading.fail('Il caricamento è stato interrotto. Riprova.',{retry:()=>location.reload()});
}
