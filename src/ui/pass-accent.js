/** One compositor animation per confirmed clean pass. No timer, RAF, camera
 * movement or score inference; SkillRun remains the only source of the event. */
export class PassAccent {
 constructor(container){
  this.node=container.ownerDocument.createElement('div');this.node.className='race-pass-accent';
  this.node.setAttribute('aria-hidden','true');container.appendChild(this.node);
  this.call=container.ownerDocument.createElement('div');this.call.className='stunt-call58';this.call.setAttribute('aria-hidden','true');container.appendChild(this.call);
 }
 cancel(){this.animation?.cancel();this.animation=null;this.calling?.cancel();this.calling=null;}
 update(session,reducedMotion=false){
  const run=session.skillRun,event=run?.last;
  if(run!==this.run){this.cancel();this.run=run;this.seen=null;}
  const fresh=!!event&&event!==this.seen;this.seen=event;
  if(reducedMotion||!run||!['running','paused'].includes(session.status)||session.player?.state!=='slotted'){
   this.cancel();return;
  }
  if(session.status==='paused'){
   for(const a of [this.animation,this.calling])if(a?.playState==='running')a.pause();
   return;
  }
  for(const a of [this.animation,this.calling])if(a?.playState==='paused')a.play();
  if(!fresh||event.type!=='skill'||!['pass','stunt'].includes(event.kind)||!Number.isFinite(event.time)||session.elapsed<event.time||session.elapsed-event.time>.25)return;
  if(event.kind==='stunt'){
   this.calling?.cancel();this.call.textContent=event.label;this.call.dataset.points='+'+event.points;
   this.calling=this.call.animate([
    {opacity:0,transform:'translate(-50%,0) skewX(-12deg) scale(1.7)'},
    {opacity:1,transform:'translate(-50%,0) skewX(-12deg) scale(1)',offset:.14},
    {opacity:1,transform:'translate(-50%,0) skewX(-12deg) scale(1)',offset:.74},
    {opacity:0,transform:'translate(-50%,-14px) skewX(-12deg) scale(1)'}
   ],{duration:1700,easing:'cubic-bezier(.2,.8,.25,1)'});return;
  }
  this.cancel();
  this.animation=this.node.animate([
   {opacity:0},{opacity:.58,offset:.12},{opacity:0}
  ],{duration:620,easing:'cubic-bezier(.2,.65,.3,1)'});
 }
 destroy(){this.cancel();this.node.remove();this.call.remove();this.run=null;this.seen=null;}
}
