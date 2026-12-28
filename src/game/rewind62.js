/** Three seconds back. Cars return along the very poses they had; the clock of
 * the race keeps running, so time lost stays lost. */
export const REWIND62=Object.freeze({every:.05,keep:7,before:1.5,least:.9,length:.95,unused:120,uses:{rookie:3,club:2,pro:1,hyper:1}});
const NESTED=['change','crash','airborne','pit'];
export const freeze62=car=>{const copy={...car};for(const k of NESTED)if(copy[k]&&typeof copy[k]==='object')copy[k]={...copy[k]};copy.lapTimes=[...car.lapTimes];return copy;};
function restore(car,saved){
 // Fields born after the picture must not survive the return.
 for(const k of Object.keys(car))if(!(k in saved))delete car[k];
 const pit=car.pit,fresh=freeze62(saved);Object.assign(car,fresh);
 if(pit&&fresh.pit)car.pit=Object.assign(pit,fresh.pit);
}
export class Rewind62{
 constructor({enabled=false,difficulty='club',onEvent=()=>{}}={}){this.enabled=enabled;this.left=enabled?REWIND62.uses[difficulty]??2:0;this.used=0;this.onEvent=onEvent;this.frames=[];this.tick=0;this.play=null;}
 record(dt,cars,race=null){
  if(!this.enabled||!this.left)return;
  this.tick-=dt;if(this.tick>0)return;this.tick+=REWIND62.every;
  const shot=cars.map(freeze62);if(race){shot.cut=race.cut62;shot.out=[...race.eliminationOrder];}
  this.frames.push(shot);if(this.frames.length>REWIND62.keep/REWIND62.every)this.frames.shift();
 }
 /** The last moment the player was still in the slot, and a little earlier. */
 target(){
  const f=this.frames,steps=Math.round(REWIND62.before/REWIND62.every);let i=f.length-1;while(i>=0&&f[i][0].state!=='slotted')i--;
  i=Math.max(0,i-steps);while(i>0&&(f[i][0].state!=='slotted'||f[i][0].airborne||f[i][0].change))i--;
  return f[i]&&f[i][0].state==='slotted'&&(f.length-1-i)*REWIND62.every>=REWIND62.least?i:-1;
 }
 get ready(){return this.enabled&&this.left>0&&!this.play&&this.target()>=0;}
 use(){if(!this.ready)return false;this.play={from:this.frames.length-1,to:this.target(),time:0};this.left--;this.used++;this.onEvent({type:'rewind',phase:'start'});return true;}
 /** Runs the film backwards; true while it is running. */
 update(dt,cars,race=null){
  if(!this.play)return false;
  const p=this.play;p.time+=dt;const k=Math.min(1,p.time/REWIND62.length),e=k*k*(3-2*k),i=Math.round(p.from+(p.to-p.from)*e);
  const shot=this.frames[i];cars.forEach((car,n)=>restore(car,shot[n]));
  // Whoever comes back into the race must be able to leave it again.
  if(race&&shot.out){race.cut62=shot.cut;race.eliminationOrder=[...shot.out];}
  if(k>=1){this.frames.length=p.to+1;this.play=null;this.tick=0;this.onEvent({type:'rewind',phase:'end'});}
  return true;
 }
}
