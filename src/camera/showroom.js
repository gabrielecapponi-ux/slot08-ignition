import * as THREE from 'three';

// Clear space inside the benches, window frames, floor and suspended lamps.
// The car is about0.35m long; these are scene metres, not screen coordinates.
export const SHOWROOM_EYE_BOUNDS={min:[-.95,-.22,-.95],max:[.95,.74,.95]};

export function showroomFrame(){
 const pad=typeof document!=='undefined'&&document.getElementById?.('orbit-pad');
 const canvas=typeof document!=='undefined'&&document.getElementById?.('game');
 const r=pad?.getBoundingClientRect(),v=canvas?.getBoundingClientRect();
 if(!r||!v||!r.width||!r.height||!v.width||!v.height)return {x:.5,y:.5,width:.9,height:.8};
 return {x:(r.left+r.width/2-v.left)/v.width,y:(r.top+r.height/2-v.top)/v.height,width:r.width/v.width,height:r.height/v.height};
}

/** Fit all eight body bounds corners inside the unobstructed preview area. */
export function fitShowroom(bounds,angle,elevation,aspect,frame,zoom=1,detail){
 const box=bounds??new THREE.Box3(new THREE.Vector3(-.18,0,-.10),new THREE.Vector3(.18,.14,.10));
 const center=detail?new THREE.Vector3(...detail):box.getCenter(new THREE.Vector3());
 const eyeDirection=new THREE.Vector3(Math.cos(angle)*Math.cos(elevation),Math.sin(elevation),Math.sin(angle)*Math.cos(elevation));
 // The photographic lens belongs to the preview, not to the hidden part of
 // the full-window canvas. A 205px bay in an844px canvas otherwise behaves
 // like a9.5-degree telephoto and moves the eye through the workshop wall.
 const previewHeight=THREE.MathUtils.clamp(frame.height,.05,1);
 let tanY=Math.tan(38*Math.PI/360)/previewHeight;
 // Keep the chassis in shot when the mechanic brings the replacement into place.
 const min=box.min,max=box.max;
 if(detail)center.lerp(box.getCenter(new THREE.Vector3()),.68);
 // Fit the complete orbit envelope once: the room must not breathe in/out as
 // a rotating car changes apparent width. The target remains the body centre.
 const radius=Math.hypot((max.x-min.x)/2,(max.z-min.z)/2),halfHeight=(max.y-min.y)/2;
 const sine=Math.abs(Math.sin(elevation)),cosine=Math.abs(Math.cos(elevation));
 const fitDistance=tangent=>{
  const horizontal=tangent*aspect*frame.width*.88,vertical=tangent*frame.height*.86;
  return Math.max(.16,radius*Math.hypot(1/horizontal,cosine)+halfHeight*sine,
   radius*(cosine+sine/vertical)+halfHeight*(sine+cosine/vertical))/zoom;
 };
 const target=center.clone();target.y+=.23;
 let clearance=Infinity;
 for(let axis=0;axis<3;axis++){
  const direction=eyeDirection.getComponent(axis);
  if(Math.abs(direction)>1e-8)clearance=Math.min(clearance,
   ((direction>0?SHOWROOM_EYE_BOUNDS.max:SHOWROOM_EYE_BOUNDS.min)[axis]-target.getComponent(axis))/direction);
 }
 // At a steep inspection angle or maximum zoom-out, widen the lens rather
 // than putting the eye behind the floor or roof. The regular presets retain
 // their38-degree preview lens and never depend on hiding architectural walls.
 if(fitDistance(tanY)>clearance){
  let low=tanY,high=tanY;
  while(fitDistance(high)>clearance&&high<256)high*=2;
  for(let i=0;i<18;i++){const middle=(low+high)/2;if(fitDistance(middle)>clearance)low=middle;else high=middle;}
  tanY=high;
 }
 return {target,eye:target.clone().addScaledVector(eyeDirection,fitDistance(tanY)),fov:2*Math.atan(tanY)*180/Math.PI};
}
