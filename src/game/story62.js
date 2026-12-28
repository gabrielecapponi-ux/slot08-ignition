import {CAPTAINS} from './story53.js';
import {bossBeaten} from './arcade53.js';
// Between the captains: what happens at night while the races go on.
// Told once, before the race that carries it. No race rule reads these lines.
const line=(who,text)=>Object.freeze({who,text});
export const BEATS62=Object.freeze({
 0:{3:[line('ivo','Senti che silenzio? Stanno staccando le piste una a una. Chi resta ultimo resta al buio.'),line('sol','Da noi si dice: a ogni giro si spengono due fari. Fa’ che non siano i tuoi.')],
    6:[line('ivo','Quei pezzi arancioni sono i miei. Li ho torniti io, uno per uno, e qualcuno li ha regalati ai rivali.'),line('ivo','Vai a riprenderteli. In pista, non in negozio.')]},
 1:{1:[line('volt','Vedi quello là davanti? È partito prima. Se lo prendi, quello che monta è tuo. Regola della sala giochi.')],
    5:[line('volt','Ho tolto la corrente ai neon. Così vediamo se guidi o se guardi le lucine.'),line('ivo','I fari li ho saldati io. Fidati di quelli.')]},
 2:{3:[line('nyx','Zero passa di qui ogni notte, alla stessa ora. Non ruba niente. Conta le macchine.'),line('nyx','Ieri ne ha contate otto. Poi ha detto: ne manca una.')],
    6:[line('ivo','Una volta c’era un cassetto, sotto il banco. Non si è più aperto.'),line('nyx','Forse nessuno ha provato abbastanza forte.')]},
 3:{1:[line('vega','Ho legato un barattolo a quello davanti! Senti che fracasso? Dai, acchiappalo!')],
    5:[line('vega','Di notte il mare fa più rumore. Zero si ferma sul molo ad ascoltarlo.'),line('vega','Non sembra un cattivo. Sembra uno che ha perso il pullman.')]},
 4:{3:[line('apex','Ho controllato i registri di Ivo. Telaio zero otto: tu. Telaio zero uno: venduto. Telaio zero zero: riga cancellata.')],
    6:[line('ivo','L’ho cancellata io, quella riga. Mi vergognavo.'),line('apex','Un errore si misura. Poi si corregge.')]},
 5:{1:[line('kiro','Zero qui ha saltato il cratere grande. Senza guida! Senza neanche un binario!')],
    5:[line('kiro','Lato in ombra! Qui il buio non lo fa Volt, lo fa la Luna!'),line('kiro','Se vedi due luci verdi dietro di te, non sono le mie.')]},
 6:{3:[line('nitro','L’ho visto. Mi ha guardato. Ha detto: «Dille di venire da sola». Da sola! Io non verrei nemmeno in due!')],
    6:[line('ivo','Se arrivi da lui prima di me, digli che il cassetto l’ho cercato. Tutte le sere.')]},
 7:{1:[line('zero','Hai preso i pezzi di tutti. Anch’io, all’inizio, credevo che bastassero i pezzi.')],
    5:[line('zero','Spengo io, stavolta. Io al buio ci ho vissuto.'),line('ivo','Accendi i fari e resta con lui. Non serve batterlo, adesso. Serve che non corra solo.')]}
});
export const beat62=meeting=>meeting?BEATS62[meeting.world]?.[meeting.round]??null:null;
/** What a beaten captain offers: a friend, or the purse. */
export const OFFERS62=Object.freeze({
 sol:{ask:'Se vuoi vengo con te. Oppure ti lascio la mia cassa e resto qui a spegnere le luci.',yes:'Allora andiamo. Piano, eh.',no:'Giusto così. Spendili bene.'},
 volt:{ask:'Senti, qui mi annoio. Mi prendi in squadra o vuoi i gettoni?',yes:'Lo sapevo! Metto io la musica.',no:'Tutti e subito, eh? Ci sta.'},
 nyx:{ask:'Posso seguirti. Lo faccio già. Oppure prendi il compenso e non mi vedrai più.',yes:'Non ti accorgerai di me. Zero sì.',no:'Come vuoi. Io aspetto.'},
 vega:{ask:'Vengo anch’io? Dai! Se no ti do quello che ho in tasca: conchiglie e crediti.',yes:'Onda in arrivo!',no:'Tieniti pure le conchiglie!'},
 apex:{ask:'Il regolamento prevede un premio in denaro. Oppure un posto nel tuo muretto. A te la scelta.',yes:'Presente dal prossimo semaforo.',no:'Bonifico eseguito.'},
 kiro:{ask:'Portami! Portami! O prenditi il premio, ma portami!',yes:'SÌ! Chi guida il razzo?',no:'Uffa. Tieni.'},
 nitro:{ask:'Se vengo prometto di non urlare. Quasi. Oppure i soldi, che è più sicuro per tutti.',yes:'Ce la faccio. Ce la faccio. Ce la facciamo.',no:'Meglio. Cioè, no. Cioè, ciao!'}
});
export const ALLY_ENERGY62=.09;
export const purse62=world=>500+world*220;
/** The first beaten captain still waiting for an answer, or -1. */
export const pendingAlly62=data=>CAPTAINS.findIndex(({id},world)=>!!OFFERS62[id]&&bossBeaten(data.results,world)&&typeof data.arcade53.allies?.[id]!=='boolean');
export const allies62=arcade=>Object.entries(arcade?.allies??{}).filter(([,v])=>v===true).map(([id])=>id);
export function finale62(allies){
 if(allies.length>=5)return [line('sol','Ci siamo tutti. Abbiamo riacceso noi le ultime luci.'),line('zero','Nove macchine. Adesso il conto torna.')];
 if(allies.length)return [line('zero','Non sei venuta da sola. Buono a sapersi.')];
 return [line('zero','Sei venuta da sola, come me. La prossima volta portane qualcuno.')];
}
