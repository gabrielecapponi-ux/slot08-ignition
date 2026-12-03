import * as THREE from 'three';
import {clamp,smootherstep} from '../core/math.js';
import {overviewFrame} from './overview.js';

const bezier=(out,a,b,c,d,t)=>{const u=1-t;return out.copy(a).multiplyScalar(u*u*u).addScaledVector(b,3*u*u*t).addScaledVector(c,3*u*t*t).addScaledVector(d,t*t*t);};

/** A camera-only tour, evaluated by the existing countdown, never its own clock. */
export class LaunchTour{
 constructor(track,aspect,start){
  this.track=track;this.aspect=aspect;const frame=overviewFrame(track,aspect,'iso');
  this.eye=frame.eye;this.focus=frame.target;this.fov=frame.fov;
  let corner=start,bend=0,high=0;
  // Select an actual visible bend, not an invented model or a route illustration.
  for(let i=0;i<96;i++){
   const s=track.length*i/96,p=track.sample(s);high=Math.max(high,p.z||0);
   if(i>3&&i<38&&!track.tunnelAt?.(s)&&Math.abs(p.curvature||0)>bend){corner=p;bend=Math.abs(p.curvature);}
  }
  const b=track.bounds,span=Math.max(b.maxX-b.minX,b.maxY-b.minY),lift=Math.max(4,span*.22,high+2);
  this.cornerEye=new THREE.Vector3(corner.x+(corner.nx||0)*lift*.25,lift+corner.z,corner.y+(corner.ny||0)*lift*.25);
  const tx=start.tx??Math.cos(start.angle||0),ty=start.ty??Math.sin(start.angle||0);
  this.approachEye=new THREE.Vector3(start.x-tx*3,Math.max(high+2,start.z+3),start.y-ty*3);
  this.endEye=new THREE.Vector3();this.endFocus=new THREE.Vector3();
 }
 apply(camera,focus,progress,endFov){
  const t=smootherstep(clamp(progress,0,1));
  this.endEye.copy(camera.position);this.endFocus.copy(focus);
  bezier(camera.position,this.eye,this.cornerEye,this.approachEye,this.endEye,t);
  // Acquire the grid before the lens descends. Following the bend with the
  // look target too made the player's car leave a short landscape viewport.
  focus.lerpVectors(this.focus,this.endFocus,1-(1-t)**3);
  camera.fov=THREE.MathUtils.lerp(this.fov,endFov,t);
  camera.updateProjectionMatrix();camera.lookAt(focus);camera.updateMatrixWorld();
 }
}
