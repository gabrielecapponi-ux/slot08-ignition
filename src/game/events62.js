/** What a race asks for. A world never repeats the same request twice running. */
export const EVENTS62=Object.freeze({
 gara:{name:'Gara',goal:'Arriva tra i primi tre',short:'Tre giri, otto auto.'},
 eliminazione:{name:'Eliminazione',goal:'Resta tra i primi a ogni giro',short:'A ogni giro escono gli ultimi due.'},
 caccia:{name:'Caccia',goal:'Raggiungi e supera il fuggitivo',short:'Uno contro uno: lui parte davanti.'},
 fuga:{name:'Fuga',goal:'Parti primo e non farti prendere',short:'Hai vantaggio, ma il gruppo ha fretta.'},
 notte:{name:'Notturna',goal:'Arriva tra i primi tre',short:'Luci spente: restano solo i fari.'},
 tempesta:{name:'Pista impazzita',goal:'Arriva tra i primi tre',short:'Imprevisti senza tregua.'},
 duello:{name:'Duello',goal:'Batti il capitano',short:'Tre giri, solo voi due.'}
});
const ORDER=Object.freeze([
 ['gara','gara','fuga','eliminazione','notte','caccia','tempesta','eliminazione','fuga','duello'],
 ['gara','caccia','eliminazione','tempesta','fuga','notte','caccia','gara','eliminazione','duello']
]);
/** Only the very first world opens with two plain races: later ones swap in a night. */
const SWAP={1:'notte',4:'gara'};
export const eventKind62=meeting=>meeting?(meeting.world&&meeting.world%2===0&&SWAP[meeting.round])||ORDER[meeting.world%2][meeting.round]:null;
export const LEAD62=Object.freeze({caccia:7.5,fuga:6.5});
/** Cars still racing after each lap of an elimination. */
export const KEEP62=Object.freeze([6,4]);

/** Moves the grid before the lights: positions only, never forces. */
export function setGrid62(session){
 const kind=session.event62,me=session.cars[0];if(!kind)return;
 const shift=(car,by)=>{car.distance+=by;car.start=car.distance;car.pose=session.track.pose(car.distance,car.lane);};
 if(kind==='caccia')shift(session.cars[1],LEAD62.caccia);
 if(kind==='fuga')shift(me,LEAD62.fuga);
}
/** Lap by lap the slowest leave. Returns true when the player is one of them. */
export function eliminate62(session){
 if(session.event62!=='eliminazione')return false;
 const lap=session.cut62??0,keep=KEEP62[lap];if(!keep)return false;
 const running=session.cars.filter(c=>c.eliminatedAt==null);
 if(running.filter(c=>c.laps>lap||c.finishedAt!=null).length<keep)return false;
 const out=session.standings().filter(c=>c.eliminatedAt==null).slice(keep);session.cut62=lap+1;
 for(const [i,car] of out.reverse().entries()){car.eliminatedAt=session.elapsed+i*1e-4;car.speed=0;car.crash=null;car.change=null;car.airborne=null;car.state='eliminated';session.eliminationOrder.push(car.id);session.onEvent({type:'elimination',car});}
 session.toast(out.includes(session.player)?'SEI FUORI':out.map(c=>c.name.toUpperCase()).join(' E ')+' FUORI');
 return out.includes(session.player);
}
/** A hunt has two places: caught, or fifth as far as the score is concerned. */
export function placement62(session){
 const place=session.standings().indexOf(session.player)+1;
 return session.event62==='caccia'&&place>1?5:place;
}
/** How a place reads on the result: two cars never have a fifth. */
export const placeLabel62=(rank,kind)=>kind==='caccia'&&rank>1?'Preda scappata':rank+'° posto';
