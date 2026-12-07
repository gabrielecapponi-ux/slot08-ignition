import * as THREE from 'three';

const DECK_HEIGHT=.075,TYRE_CLEARANCE=.00045,GUIDE_PIVOT=.105;
/** Render the car on the road's tangent plane. The simulation keeps ownership
 * of the guide pin; drifting is a rotation about that pin on the same plane. */
export function placeOnTrack(model,body){
 const state=model.userData.trackContact??={euler:new THREE.Euler(0,0,0,'YZX'),road:new THREE.Quaternion(),yaw:new THREE.Quaternion(),offset:new THREE.Vector3()};
 const guide=body.guideAngle??body.angle,drift=Math.atan2(Math.sin(body.angle-guide),Math.cos(body.angle-guide));
 const tx=Math.cos(guide),ty=Math.sin(guide),pitch=body.loopPitch||0,roll=body.stuntRoll||0;
 // racePose already includes the horizontal drift displacement. Recover the
 // physical guide once, then apply that displacement in the banked road frame.
 const gx=body.x-GUIDE_PIVOT*(tx-Math.cos(body.angle));
 const gy=body.y-GUIDE_PIVOT*(ty-Math.sin(body.angle));
 const floor=model.userData.motion?.floor??0;
 state.euler.set((body.bank||0)+roll,-guide,body.pitch||0,'YZX');
 state.road.setFromEuler(state.euler);
 state.offset.set(GUIDE_PIVOT*(1-Math.cos(drift)),TYRE_CLEARANCE-floor,-GUIDE_PIVOT*Math.sin(drift)).applyQuaternion(state.road);
 model.position.set(gx-tx*DECK_HEIGHT*Math.sin(pitch)+(body.nx||0)*DECK_HEIGHT*Math.sin(roll),
  body.z+DECK_HEIGHT*Math.cos(pitch)*Math.cos(roll),
  gy-ty*DECK_HEIGHT*Math.sin(pitch)+(body.ny||0)*DECK_HEIGHT*Math.sin(roll)).add(state.offset);
 state.yaw.set(0,Math.sin(-drift/2),0,Math.cos(drift/2));
 model.quaternion.copy(state.road).multiply(state.yaw);
 const shadow=model.userData.contactShadow;
 if(shadow)shadow.position.y=floor-TYRE_CLEARANCE+.00025;
 return model;
}
