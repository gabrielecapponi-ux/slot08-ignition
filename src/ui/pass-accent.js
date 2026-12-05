/** One compositor animation per confirmed clean pass. No timer, RAF, camera
 * movement or score inference; SkillRun remains the only source of the event. */
export class PassAccent {
 constructor(container){
  this.node=container.ownerDocument.createElement('div');this.node.className='race-pass-accent';
  this.node.setAttribute('aria-hidden','true');container.appendChild(this.node);
 }
 cancel(){this.animation?.cancel();this.animation=null;}
 update(session,reducedMotion=false){
  const run=session.skillRun,event=run?.last;
  if(run!==this.run){this.cancel();this.run=run;this.seen=null;}
  const fresh=!!event&&event!==this.seen;this.seen=event;
  if(reducedMotion||!run||!['running','paused'].includes(session.status)||session.player?.state!=='slotted'){
   this.cancel();return;
  }
  if(session.status==='paused'){
   if(this.animation?.playState==='running')this.animation.pause();
   return;
  }
  if(this.animation?.playState==='paused')this.animation.play();
  if(!fresh||event.type!=='skill'||event.kind!=='pass'||!Number.isFinite(event.time)||session.elapsed<event.time||session.elapsed-event.time>.25)return;
  this.cancel();
  this.animation=this.node.animate([
   {opacity:0},{opacity:.58,offset:.12},{opacity:0}
  ],{duration:620,easing:'cubic-bezier(.2,.65,.3,1)'});
 }
 destroy(){this.cancel();this.node.remove();this.run=null;this.seen=null;}
}
