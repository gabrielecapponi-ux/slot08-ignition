import {cameraStunt} from '../track/stunt-zones53.js';
import * as THREE from 'three';
import { clamp, smootherstep } from '../core/math.js';
import {showroomFrame,fitShowroom} from './showroom.js';
import {racePose,crashPose,angleMix} from '../render/race-pose.js';
import {overviewFrame} from './overview.js';
import {LaunchTour} from './launch-tour.js';
import {RACE} from '../core/config.js';
import {TunnelCorridor} from './tunnel-corridor.js';
import {boundsFraming} from './framing.js';

export function smoothCameraArm(current,target,t){
 const yaw=angleMix(Math.atan2(current.z,current.x),Math.atan2(target.z,target.x),t);
 const radius=THREE.MathUtils.lerp(Math.hypot(current.x,current.z),Math.hypot(target.x,target.z),t);
 return current.set(Math.cos(yaw)*radius,THREE.MathUtils.lerp(current.y,target.y,t),Math.sin(yaw)*radius);
}
// Integrate a moving target over the frame, rather than treating the latest
// heading as if it had existed for the whole interval. This keeps 30/60/120 Hz
// camera paths consistent through corners and across the ±pi heading seam.
export function followCameraArm(current,target,previous,dt,rate=4){
 if(!(dt>0))return current;
 const decay=Math.exp(-rate*dt),ramp=1-(1-decay)/(rate*dt);
 const damp=(value,from,to)=>value*decay+from*(1-decay)+(to-from)*ramp;
 const from=Math.atan2(previous.z,previous.x),to=angleMix(from,Math.atan2(target.z,target.x),1);
 const yaw=damp(angleMix(from,Math.atan2(current.z,current.x),1),from,to);
 const radius=damp(Math.hypot(current.x,current.z),Math.hypot(previous.x,previous.z),Math.hypot(target.x,target.z));
 current.set(Math.cos(yaw)*radius,damp(current.y,previous.y,target.y),Math.sin(yaw)*radius);
 return current;
}
export function stuntCameraBlend(distance,zone){
 if(!zone)return 0;
 const approach=clamp((distance-zone.start+2.2)/2.2,0,1);
 const departure=clamp((zone.end+2-distance)/2,0,1);
 return smootherstep(Math.min(approach,departure));
}
// Anticipate the course with the arm, while the optical axis remains on the
// actual car. Looking ahead and then recentering the lens cancels anticipation.
export function droneHeading(track,distance,lane,change,heading,speed){
 const ahead=track.pose(distance+1.5+clamp(speed/5,0,1)*1.1,lane,change);
 const here=track.pose(distance,lane,change),dx=ahead.x-here.x,dy=ahead.y-here.y;
 if(Math.hypot(dx,dy)<.08)return heading;
 const turn=Math.atan2(Math.sin(Math.atan2(dy,dx)-heading),Math.cos(Math.atan2(dy,dx)-heading));
 return heading+clamp(turn,-.65,.65)*.55;
}
// The rig always aims at the car. On a wide screen that left the horizon outside
// the frame, so the lens itself slides up (no tilt, no change of the camera
// path): the car sits below the middle and the world behind it is visible.
export function lensRise(aspect,mode){
 return ['chase','drone'].includes(mode)?.17*smootherstep(clamp((aspect-.95)/.45,0,1)):0;
}
/** The sole owner of camera transforms. Race simulation never reads a camera. */
export class CameraRig {
  constructor(camera,track){this.camera=camera;this.track=track;this.mode='drone';this.age=0;this.focus=new THREE.Vector3();this.subject=new THREE.Vector3();this.projected=new THREE.Vector3();this.desiredPosition=new THREE.Vector3();this.desiredLook=new THREE.Vector3();this.arm=new THREE.Vector3();this.previousArm=new THREE.Vector3();this.crashSample={};this.initial=true;this.motion=window.matchMedia('(prefers-reduced-motion: reduce)');this.corridor=new TunnelCorridor(track);this.fitResult={};this.transitionLeft=0;this.viewPending=false;this.clearanceLift=0;}
  setTrack(track){this.cancelLaunch();this.track=track;this.corridor=new TunnelCorridor(track);this.clearanceLift=0;this.age=0;this.initial=true;this.followOffset=null;this.overview=null;}
  get transitioning(){return this.viewPending||this.transitionLeft>0;}
  setMode(mode){this.cancelLaunch();if(mode!==this.mode){this.viewPending=true;this.transitionLeft=this.initial||this.motion.matches?0:1.2;}this.mode=mode;this.initial=this.initial||this.motion.matches;this.followOffset=null;}
  startLaunch(session){
    this.cancelLaunch();
    if(this.motion.matches||session.isLocal||session.status!=='ready')return false;
    this.launch=new LaunchTour(this.track,this.camera.aspect,session.player.pose);this.initial=true;return true;
  }
  cancelLaunch(){if(this.launch){this.launch=null;this.followOffset=null;this.initial=true;}}
  update(session,dt,alpha=1){
    if(this.launch&&(this.motion.matches||this.garage||!['ready','countdown','running'].includes(session.status)))this.cancelLaunch();
    if(this.garage){
      this.wasGarage=true;this.camera.up.set(0,1,0);this.stuntBlend=0;
      const c=this.camera,width=c.aspect*1000,height=1000,frame=this.showroomFrame??showroomFrame();
      c.setViewOffset(width,height,width*(.5-frame.x),height*(.5-frame.y),width,height);
      const targets={brush:[.099,0,0],gearing:[-.091,.033,.027],diffuser:[-.109,.007,0],motor:[-.06,.01,0],brake:[.042,0,0],under:[0,.012,0],grip:[0,.006,0],wheels:[.095,.034,.075],hood:[.08,.073,0],wing:[-.12,.12,0],exhaust:[-.14,.045,0],glass:[0,.095,0],glazing:[0,.095,0],lights:[.13,.055,0],aero:[-.10,.03,0]};
      const point=this.detail==='under'?null:targets[this.detail];
      if(!this.manual&&!this.motion.matches)this.garageAngle=(this.garageAngle??.65)+dt*.18;
      const angle=this.garageAngle??.65,el=this.elevation??.20;
      const mix=this.initial||this.motion.matches?1:1-Math.exp(-dt*8);
      // Interpolate orbit coordinates, then solve the framing/clearance at
      // that pose. Cartesian lerp cuts through the chassis; interpolating a
      // new lens before its dolly arrives clips the car during high/low views.
      const orbit=this.showroomOrbit??={angle,elevation:el,zoom:this.zoom||1};
      orbit.angle=mix===1?angle:angleMix(orbit.angle,angle,mix);
      orbit.elevation=THREE.MathUtils.lerp(orbit.elevation,el,mix);
      orbit.zoom=THREE.MathUtils.lerp(orbit.zoom,this.zoom||1,mix);
      const {target,eye,fov}=fitShowroom(this.garageBounds,orbit.angle,orbit.elevation,c.aspect,frame,orbit.zoom,point);
      this.focus.copy(target);c.position.copy(eye);
      c.lookAt(this.focus);c.fov=fov;c.updateProjectionMatrix();this.initial=false;return true;
    }
    if(this.wasGarage){this.wasGarage=false;this.initial=true;this.viewPending=true;this.followOffset=null;this.clearanceLift=0;}
    if(session.status==='paused'&&!this.initial&&!this.transitioning)return false;
    this.camera.clearViewOffset();this.camera.up.set(0,1,0);
    this.age+=dt;const p=session.player.crash?crashPose(session.player,alpha,this.crashSample):racePose(session.player,alpha),c=this.camera,aspect=c.aspect,b=this.track.bounds;
    if(this.launch&&this.launch.aspect!==aspect)this.launch=new LaunchTour(this.track,aspect,session.player.pose);
    const width=b.maxX-b.minX,height=b.maxY-b.minY,span=Math.max(width/aspect,height)*1.45;
    let pos=this.desiredPosition.set((b.minX+b.maxX)/2,span*.98,span*.72),look=this.desiredLook.set((b.minX+b.maxX)/2,0,(b.minY+b.maxY)/2),fov=48;
    const ready=session.status==='ready',launching=!!this.launch,intro=ready&&!launching&&!this.motion.matches&&this.age<4.4;
    const moving=(launching||!ready)&&session.status!=='finished'&&session.status!=='tutorial-complete';
    const heading=p.launchAngle??p.guideAngle??p.angle??0,tx=Math.cos(heading),ty=Math.sin(heading),ground=(p.z||0)+.08;
    const closeView=['chase','drone','macro','rail'].includes(this.mode);
    const current=session.player.distance,previous=session.player.previousDistance;
    const distance=Number.isFinite(previous)&&Math.abs(current-previous)<1?previous+(current-previous)*alpha:current;
    const station=this.track.base?.stunts53||this.track.base?.loopZone||this.track.base?.rollZone?this.track.sample(distance).s:0,zone=cameraStunt(this.track,station),local=zone?station:0;
    const stuntBlend=moving&&zone&&!session.isLocal&&!session.player.crash&&['chase','drone','macro','rail'].includes(this.mode)?stuntCameraBlend(local,zone):0;
    this.stuntBlend=stuntBlend;
    if(intro){const u=smootherstep(clamp((this.age-.7)/3.7,0,1));const close=new THREE.Vector3(p.x+tx*.5-ty*.65,ground+.32,p.y+ty*.5+tx*.65);pos.lerpVectors(close,pos,u);look.lerpVectors(new THREE.Vector3(p.x,ground+.06,p.y),look,u);}
    else if(moving && this.mode==='chase'){
      const portal=this.track.tunnelAt?.(distance,2.4);
      const station=portal?this.track.sample(distance).s:distance;
      const approach=portal?smootherstep(clamp(1-Math.max(portal.start-station,station-portal.end,0)/2.4,0,1)):0;
      const blend=(outside,inside)=>outside+(inside-outside)*approach;
      const pace=clamp(session.player.speed/5,0,1);
      const lead=blend(1.25+pace*.9,.9);
      const road=this.track.pose(distance+lead,session.player.lane);
      // The road rises to the lens before a tight corner, so the way out is always readable.
      const tight=Math.max(0,...[1.1,2,3].map(d=>Math.abs(this.track.sample?.(distance+d).curvature||0))),rise=smootherstep(clamp((tight-.35)/.75,0,1));
      this.rise63=(this.rise63??0)+(rise-(this.rise63??0))*Math.min(1,dt*2.6);
      const reach=blend(aspect<1?1.08:.69,.62);
      // Just over a crest the road behind the car stands between lens and race: climb with it.
      const crest=clamp(Math.max(0,...[.35,.7,1].map(k=>(this.track.pose(distance-reach*1.12*k,session.player.lane).z||0)-(p.z||0))),0,.6);
      this.crest63=(this.crest63??0)+(crest-(this.crest63??0))*Math.min(1,dt*(crest>(this.crest63??0)?9:3));
      // A rival glued to the bumper stands between lens and car: look over its roof.
      let glued=0;for(const car of session.cars??[]){const q=car.pose;if(car===session.player||!q||car.crash||car.state==='eliminated')continue;
       const dx=p.x-q.x,dy=p.y-q.y,back=dx*tx+dy*ty,side=Math.abs(dx*ty-dy*tx);
       if(Math.abs((q.z||0)-(p.z||0))<.25)glued=Math.max(glued,clamp((back-.08)/.16,0,1)*clamp((reach*1.12+.55-back)/.25,0,1)*clamp((.20-side)/.07,0,1));}
      this.glued63=(this.glued63??0)+(glued-(this.glued63??0))*Math.min(1,dt*(glued>(this.glued63??0)?8:2.2));
      pos.set(p.x-tx*reach*1.12,ground+blend(aspect<1?.305:.155,aspect<1?.24:.165)+this.rise63*(aspect<1?.12:.075)+this.crest63*1.15+this.glued63*(aspect<1?.26:.24),p.y-ty*reach*1.12);
      look.set(p.x+tx*lead*.45+(road.x-p.x)*.55,ground+(aspect<1?.075:.088)+clamp(road.z-p.z,-.55,.7)*.55,p.y+ty*lead*.45+(road.y-p.y)*.55);
      // Low and close: the horizon comes into the picture and the road mirrors it.
      fov=(aspect<1?56:48)+(this.motion.matches?0:pace*8);
    }else if(moving&&this.mode==='drone'){
      const direction=session.player.crash||session.player.state==='pit'?heading:droneHeading(this.track,distance,session.player.lane,session.player.change,heading,session.player.speed);
      const portrait=aspect<1,phoneScale=clamp((390/844)/aspect,.8,1.1),reach=portrait?3.4*phoneScale:2.1,lift=portrait?1.55*phoneScale:1.05;
      pos.set(p.x-Math.cos(direction)*reach,ground+lift,p.y-Math.sin(direction)*reach);
      look.set(p.x,ground+.055,p.y);fov=portrait?60:54;
    }else if(moving&&!session.isLocal&&this.mode==='macro'){
      // At guide-pin height, a front three-quarter view keeps the grille, the rims and rails together.
      const portrait=aspect<.9, offset=portrait?.66:.47;
      pos.set(p.x+tx*offset-ty*.22,ground+.17,p.y+ty*offset+tx*.22);
      look.set(p.x,ground+.055,p.y);fov=portrait?44:34;
    }else if(moving&&this.mode==='rail'){
      pos.set(p.x-tx*.65-ty*1.5,ground+.62,p.y-ty*.65+tx*1.5);look.set(p.x+tx*.75,ground+.05,p.y+ty*.75);fov=52;
    }else if((this.mode==='top'||this.mode==='macro'&&session.isLocal)&&moving){pos.set((b.minX+b.maxX)/2,Math.max(width/aspect,height)*1.38,(b.minY+b.maxY)/2+.001);look.set((b.minX+b.maxX)/2,0,(b.minY+b.maxY)/2);}
    if(moving&&!session.isLocal&&['top','iso'].includes(this.mode)){
      const key=this.mode+':'+aspect;
      if(this.overview?.key!==key)this.overview={key,...overviewFrame(this.track,aspect,this.mode)};
      pos.copy(this.overview.eye);look.copy(this.overview.target);fov=this.overview.fov;
    }
    if(moving&&session.isLocal&&['top','iso'].includes(this.mode)){const ps=session.players.map(car=>car.crash??car.pose),xs=ps.map(q=>q.x),ys=ps.map(q=>q.y),loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys),cx=(loX+hiX)/2,cy=(loY+hiY)/2;const framing=Math.max((hiX-loX+9)/aspect,hiY-loY+8);pos.set(cx,framing*1.42,cy+(this.mode==='iso'?framing*.5:.001));look.set(cx,0,cy);}
    if(session.status==='finished'&&!session.isLocal&&!this.motion.matches){
      const t=Math.min(1,(session.celebration??0)/3),a=heading+.75+t*.48;
      look.set(p.x,ground+.05,p.y);pos.set(p.x+Math.cos(a)*(aspect<.9?1.7:1.25),ground+.48,p.y+Math.sin(a)*1.25);fov=42;
    }
    if(session.player.crash && moving && closeView && !session.isLocal){
      // Continue along the incoming camera arm. The body may spin, but an
      // incident never cuts to the other side of the road or another driver.
      const age=Math.max(0,3-(session.player.recoverIn??3)),pullBack=smootherstep(clamp(age/1.2,0,1));
      const drone=this.mode==='drone',phoneScale=clamp((390/844)/aspect,.8,1.1),reach=(drone?(aspect<1?3.4*phoneScale:2.1):(aspect<1?1.36:1.08))+pullBack*.15;
      pos.set(p.x-tx*reach,ground+(drone?(aspect<1?1.55*phoneScale:1.05):(aspect<1?.86:.67))+pullBack*.08,p.y-ty*reach);
      look.set(p.x,p.z+.055,p.y);fov=drone?(aspect<1?60:54):(aspect<1?64:58);
    }
    if(session.player.crash?.fell&&moving&&closeView&&!session.isLocal){
      // Falling out of a loop: behind the car there is only road and scaffolding.
      // Step to the open side and watch the whole drop from there.
      const side=(session.player.lane??0)<(this.track.laneCount??4)/2?1:-1,out=aspect<1?1.6:1.2;
      pos.set(p.x-tx*.55+ty*side*out,Math.max(.42,p.z*.55+.38),p.y-ty*.55-tx*side*out);look.set(p.x,p.z+.055,p.y);fov=aspect<1?66:58;
    }
    const crashSite=session.player.crash?this.corridor.locate(this.projected.set(p.x,p.z+.045,p.y)):null;
    // The deep drone needs enough road to bring its longer arm under the roof.
    // Give the trailing lens additional room on departure, instead of restoring
    // the whole 3.4 m arm within the old close-camera 2.2 m transition.
    const droneReach=aspect<1?3.4*clamp((390/844)/aspect,.8,1.1):2.1;
    const tunnelEntry=this.mode==='drone'?Math.max(2.2,droneReach+.9):2.2;
    const tunnelExit=this.mode==='drone'?Math.max(2.2,droneReach+1.5):2.2;
    const portal=closeView&&moving&&(session.player.crash?crashSite?.volume.tunnel:this.track.tunnelAt?.(distance,Math.max(tunnelEntry,tunnelExit)));
    let tunnelBlend=0;
    if(portal){
      // Follow the slot around the bend instead of looking through the tunnel wall.
      const cameraDistance=crashSite?.s??distance;
      const rear=this.track.pose(cameraDistance-.40,session.player.lane,session.player.change);
      const station=this.track.sample(cameraDistance).s;
      const blend=smootherstep(clamp(1-Math.max((portal.start-station)/tunnelEntry,(station-portal.end)/tunnelExit,0),0,1))*(1-stuntBlend);
      tunnelBlend=blend;
      pos.lerp(this.arm.set(rear.x,rear.z+.30,rear.y),blend);
      fov=THREE.MathUtils.lerp(fov,aspect<1?75:65,blend);
    }
    if(stuntBlend){
      fov=THREE.MathUtils.lerp(fov,aspect<1?68:58,stuntBlend);
    }
    const t=this.initial||this.motion.matches?1:1-Math.exp(-dt*(moving?6:3.8));
    const following=moving&&closeView;
    const lift=session.player.crash ? .045 : .135,pitch=p.loopPitch||0,roll=p.stuntRoll||0;
    const subject=this.renderSubject?this.subject.copy(this.renderSubject):this.subject.set(
      p.x-tx*Math.sin(pitch)*lift+(p.nx||0)*Math.sin(roll)*lift,
      p.z+lift*Math.cos(pitch)*Math.cos(roll),
      p.y-ty*Math.sin(pitch)*lift+(p.ny||0)*Math.sin(roll)*lift);
    if(following){
      // Smooth only the camera arm, never delay world translation relative to the car.
      const arm=this.arm.copy(pos).sub(subject);
      if(!this.followOffset){this.followOffset=new THREE.Vector3().subVectors(c.position,subject);this.previousArm.copy(arm);}
      if(this.initial||this.motion.matches||launching)this.followOffset.copy(arm);
      else followCameraArm(this.followOffset,arm,this.previousArm,dt,this.transitioning?8:4);
      this.previousArm.copy(arm);
      c.position.copy(subject).add(this.followOffset);
      if(stuntBlend)this.rideStunt(session.player,distance,subject,aspect,stuntBlend);this.focus.copy(subject);
    }else{this.followOffset=null;c.position.lerp(pos,t);this.focus.lerp(look,t);}
    if(moving&&!session.isLocal&&['top','iso'].includes(this.mode)){
      // Reveal the circuit centre only as the lens gains enough height to
      // contain it. A low camera must not look away from the car mid-transition.
      const reveal=smootherstep(clamp((c.position.y-subject.y-2)/Math.max(1,this.overview.eye.y-subject.y-2),0,1));
      this.focus.lerpVectors(subject,this.overview.target,reveal);
    }
    if(this.groundHeight && !portal && following && stuntBlend<.5){
      let lift=0;
      for(const amount of [.2,.4,.6,.8,1]){
        const x=THREE.MathUtils.lerp(subject.x,c.position.x,amount),z=THREE.MathUtils.lerp(subject.z,c.position.z,amount);
        const clearance=this.groundHeight(x,z)+(amount===1?.22:.06);
        lift=Math.max(lift,(clearance-THREE.MathUtils.lerp(subject.y,c.position.y,amount))/amount);
      }
      this.clearanceLift=Math.max(lift,THREE.MathUtils.damp(this.clearanceLift,lift,7,dt));c.position.y+=this.clearanceLift;
    }else this.clearanceLift=0;
    // Speed opens the lens: a little on the straights, a clear rush on turbo.
    if(following&&closeView&&!session.isLocal&&!session.player.crash&&!this.motion.matches){const pace=clamp((session.player.speed-2)/3.6,0,1);fov+=pace*pace*4+(session.player.turbo>0||session.player.boost>0?6:0);}
    // The opening tour follows the countdown alone, never the frame rate.
    c.fov=THREE.MathUtils.lerp(c.fov,fov,launching?1:t);
    c.updateProjectionMatrix();
    c.lookAt(this.focus);
    if(!ready && !['top','iso'].includes(this.mode)){
      const inside=following?this.corridor.locate(subject):null;
      this.keepCarVisible(subject,inside?.volume);
    }
    const rise=following&&!session.isLocal&&!launching?lensRise(aspect,this.mode)*(1-stuntBlend)*(1-tunnelBlend):0;
    const eased=this.initial||this.motion.matches?rise:THREE.MathUtils.damp(this.rise??0,rise,4,dt);
    // Close to the lens (tunnels, a retreating camera) the whole body wins.
    this.rise=eased<.0005?0:Math.min(eased,this.riseRoom());
    if(this.rise)c.setViewOffset(aspect*1000,1000,0,-this.rise*1000,aspect*1000,1000);
    if(launching){
      const progress=ready?0:session.status==='running'?1:1-session.countdown/RACE.countdown;
      this.launch.apply(c,this.focus,progress,fov);
      if(progress>=1)this.launch=null;
    }
    this.viewPending=false;this.transitionLeft=this.motion.matches?0:Math.max(0,this.transitionLeft-dt);
    this.initial=false;
    return intro||moving;
  }
  /** Fly through loops and rolls with the car: the lens trails it on the real
   * road surface, on the car's side of the deck, and its horizon turns with it.
   * With reduced motion the horizon stays level and only the position follows. */
  rideStunt(player,distance,subject,aspect,blend){
    const c=this.camera,reach=aspect<1?1.25:1.0,height=aspect<1?.46:.36;
    // A loop packs more road into each unit of station: trail by real metres.
    let back=0,left=reach;for(let i=0;i<60&&left>1e-6;i++){
      const metric=Math.max(.5,this.track.pose(distance-back-.02,player.lane,player.change).metric||1),step=Math.min(.04,left/metric);back+=step;left-=step*metric;}
    const q=this.track.pose(distance-back,player.lane,player.change),here=this.track.pose(distance,player.lane,player.change);
    const up=(p,out)=>{const pitch=p.loopPitch||0,roll=p.stuntRoll||0;return out.set(-p.tx*Math.sin(pitch)+p.nx*Math.sin(roll),Math.cos(pitch)*Math.cos(roll),-p.ty*Math.sin(pitch)+p.ny*Math.sin(roll)).normalize();};
    const there=up(q,this.stuntUp??=new THREE.Vector3()),now=up(here,this.carUp??=new THREE.Vector3());
    const eye=(this.stuntEye??=new THREE.Vector3()).set(q.x,q.z,q.y).addScaledVector(there,height);
    c.position.lerp(eye,blend);
    if(!this.motion.matches){now.lerp(there,.45).normalize();c.up.set(0,1,0).lerp(now,blend);if(c.up.lengthSq()<1e-4)c.up.copy(now);c.up.normalize();}
  }
  riseRoom(){
    if(!this.renderBounds||!this.renderMatrix)return 1;
    const c=this.camera,b=this.renderBounds,tan=Math.tan(THREE.MathUtils.degToRad(c.fov)/2);c.updateMatrixWorld();let low=0;
    for(let i=0;i<8;i++){
      const p=this.projected.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(this.renderMatrix).applyMatrix4(c.matrixWorldInverse);
      low=Math.max(low,-p.y/(Math.max(c.near,-p.z)*tan));
    }
    return Math.max(0,(.78-low)/2);
  }
  keepCarVisible(subject,tunnelVolume){
    const c=this.camera,radius=.22,tanY=Math.tan(THREE.MathUtils.degToRad(c.fov)/2);
    const tanX=tanY*c.aspect;
    // Aim at the actual rendered body center on every frame. There is no
    // thresholded lens shift to become visible at a bend or a tunnel entrance.
    this.focus.copy(subject);c.lookAt(subject);c.updateMatrixWorld();
    let retreat;
    if(this.renderBounds&&this.renderMatrix)retreat=boundsFraming(c,this.renderBounds,this.renderMatrix,this.projected,this.fitResult).retreat;
    else{
      const eye=this.projected.copy(subject).applyMatrix4(c.matrixWorldInverse);
      const minimum=radius+radius/(.78*Math.min(tanX,tanY));retreat=minimum+eye.z;
    }
    if(retreat>0){c.translateZ(retreat);c.updateMatrixWorld();}
    if(tunnelVolume&&this.corridor.constrain(c.position,tunnelVolume)){
      c.lookAt(subject);c.updateMatrixWorld();
      if(this.renderBounds&&this.renderMatrix){
        const fit=boundsFraming(c,this.renderBounds,this.renderMatrix,this.projected,this.fitResult);
        if(fit.fov>c.fov){c.fov=Math.min(100,fit.fov);c.updateProjectionMatrix();}
      }
    }

  }
}
