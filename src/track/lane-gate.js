import { mod } from '../core/math.js';

/** Next point this specific slot can actually take, in model metres. */
export function getNextLaneGate(track,car){
  if(car.change){
    const gate=track.switchAt(car.change.start);
    return gate?{gate,to:car.change.to,distance:0}:null;
  }
  const s=mod(car.distance,track.length);
  let next=null;
  for(const gate of track.switches){
    const to=track.switchTarget(gate,car.lane);
    if(to===car.lane)continue;
    const distance=s>=gate.start&&s<=gate.activationEnd?0:mod(gate.start-s,track.length);
    if(!next||distance<next.distance)next={gate,to,distance};
  }
  return next;
}
