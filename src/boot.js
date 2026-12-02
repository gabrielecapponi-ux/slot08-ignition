import {loadingScreen} from './ui/loading-session.js';

const loading=loadingScreen();
loading.begin({title:'Accendiamo il circuito',stage:'workshop',detail:'Avvio del gioco'});
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
try{
 await import('./main.js');
}catch(error){
 console.error('Avvio Slot 08 interrotto',error);
 loading.fail('Il caricamento è stato interrotto. Riprova.',{retry:()=>location.reload()});
}
