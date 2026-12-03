import * as THREE from 'three';

/** Fit the complete racing envelope, including elevated decks, once per view. */
export function overviewFrame(track,aspect,mode='iso'){
 const b=track.bounds;let low=0,high=0;
 for(let i=0;i<128;i++){const z=track.sample(track.length*i/128).z||0;low=Math.min(low,z);high=Math.max(high,z);}
 high+=.8;low-=.2;
 const target=new THREE.Vector3((b.minX+b.maxX)/2,(low+high)/2,(b.minY+b.maxY)/2);
 const direction=new THREE.Vector3(0,mode==='top'?1:.8,mode==='top'?.001:.6).normalize();
 const up=new THREE.Vector3(0,direction.z,-direction.y),fov=48,tanY=Math.tan(fov*Math.PI/360)*.80,tanX=tanY*aspect;
 let distance=1;
 for(const x of [b.minX,b.maxX])for(const y of [low,high])for(const z of [b.minY,b.maxY]){
  const delta=new THREE.Vector3(x,y,z).sub(target),depth=delta.dot(direction);
  distance=Math.max(distance,Math.abs(delta.x)/tanX+depth,Math.abs(delta.dot(up))/tanY+depth);
 }
 return {target,eye:target.clone().addScaledVector(direction,distance),fov};
}

/** Weather fog begins near the racing surface, not in the empty air above it. */
export function overviewFogOffset(cameraY,subjectY){return Math.max(0,cameraY-subjectY-3);}
