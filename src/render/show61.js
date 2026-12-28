import {Vector3} from 'three';
/** Which film belongs to which moment of a race. Reads events, decides nothing. */
export class Show61{
 constructor(particles){this.particles=particles;this.shields=new Map();this.fireworks=0;this.spot=new Vector3();}
 event(e){
  if(!this.enabled||!this.particles.ready)return;const at=e.car?.crash??e.car?.pose,fx=this.particles;
  if(e.type==='smash')fx.play('anello',at.x,(at.z||0)+.1,at.y,{grow:e.pushed?.95:.7,speed:2.2,color:[255,205,150,e.pushed?34:20]});
  if(e.type==='landing')fx.play('anello',at.x,(at.z||0)+.085,at.y,{grow:.8,speed:2,color:[210,200,190,28]});
  if(e.type==='wave'&&e.result==='hit')fx.play('scossa',at.x,(at.z||0)+.14,at.y,{scale:.8,life:.55});
  if(e.type==='chaos'&&e.phase==='start'&&e.kind==='scossa'&&at)fx.play('scossa',at.x,(at.z||0)+.1,at.y,{scale:.7,life:.45});
  if(e.type==='chaos-hit'&&e.saved)fx.play('anello',at.x,(at.z||0)+.12,at.y,{grow:1.7,speed:1.6,color:[120,210,255,60]});
  if(e.type==='finish'&&this.session?.standings()[0]===this.session?.player)this.fireworks=6;
  if(e.type==='reset')this.reset();
 }
 reset(){this.particles.clear();this.shields.clear();this.fireworks=0;this.clock=null;}
 update(session,dt,camera,enabled,alpha=1){
  this.enabled=enabled;const fx=this.particles;
  if(!enabled||!fx.ready){if(fx.live.length)this.reset();fx.mesh.visible=false;return;}
  if(this.session!==session){this.session=session;this.reset();}
  const clock=session.elapsed+(session.celebration||0),live=Math.min(.05,Math.max(0,clock-(this.clock??clock)));this.clock=clock;
  for(const car of session.cars){
   const own=this.shields.get(car.id);
   if(car.shield>0&&car.state==='slotted'&&car.pose){
    const a=car.previousPose??car.pose,b=car.pose,k=Math.hypot(b.x-a.x,b.y-a.y)<.5?alpha:1,x=a.x+(b.x-a.x)*k,y=(a.z||0)+((b.z||0)-(a.z||0))*k+.079,z=a.y+(b.y-a.y)*k;
    if(!own?.handle.exists)this.shields.set(car.id,fx.play('scudo',x,y,z,{color:[150,215,255,95]}));
    else own.handle.setLocation(x,y,z);
   }else if(own){fx.stop(own);this.shields.delete(car.id);}
  }
  if(this.fireworks>0&&session.status==='finished'){
   const before=this.fireworks;this.fireworks-=live;const p=session.player.pose;
   if(Math.floor(before/.45)!==Math.floor(this.fireworks/.45)){
   // Always inside the picture, between the lens and the winner, on the side
   // the result card leaves free.
   const e=camera.matrixWorldInverse.elements,far=-(e[2]*p.x+e[6]*(p.z||0)+e[10]*p.y+e[14]),d=Math.max(.9,far*.72),v=this.spot.set(-.25+(before*7.3%1)*1.05,.05+(before*3.7%1)*.7,.5).unproject(camera).sub(camera.position),f=-(e[2]*v.x+e[6]*v.y+e[10]*v.z);v.multiplyScalar(d/f).add(camera.position);
   fx.play('fuochi',v.x,v.y,v.z,{scale:Math.min(1,d/3.2),color:[[255,190,90,255],[150,215,255,255],[255,120,110,255]][Math.floor(before*2.2)%3]});}
  }
  fx.update(live,camera);
 }
}
