import {PHYSICS} from '../core/config.js';

export function launchJump51(car,track,start,speed){
 const p=track.pose(start-1e-5,car.lane),angle=Math.atan(track.jump.slope),horizontal=speed*Math.cos(angle);
 car.distance=start;car.change=null;
 car.airborne={start,x:p.x,y:p.y,z:p.z,vx:p.tx*horizontal,vy:p.ty*horizontal,vz:speed*Math.sin(angle),horizontal,elapsed:0,pose:p};
 car.speed=speed;car.pose={...p,s:track.jump.start};
}

export function advanceJump51(car,track,dt,physics){
 const flight=car.airborne;flight.elapsed+=dt;
 const landing=track.pose(flight.start+track.jump.length+.001,car.lane);
 const landingTime=(flight.vz+Math.sqrt(flight.vz*flight.vz+2*PHYSICS.gravity*Math.max(0,flight.z-landing.z)))/PHYSICS.gravity;
 const t=Math.min(flight.elapsed,landingTime),distance=flight.start+flight.horizontal*t;
 const ground=track.pose(distance,car.lane);
 const z=flight.z+flight.vz*t-.5*PHYSICS.gravity*t*t,vz=flight.vz-PHYSICS.gravity*t;
 car.distance=distance;car.pose={...flight.pose,s:ground.s,x:flight.x+flight.vx*t,y:flight.y+flight.vy*t,z,pitch:Math.atan2(vz,flight.horizontal),airborne:true,curvature:0};
 car.skid=0;car.gripRatio=0;car.lateralForce=0;
 if(flight.elapsed<landingTime-1e-10)return null;
 car.airborne=null;
 if(distance<flight.start+track.jump.length){
  physics.derail(car,car.pose);Object.assign(car.crash,{vx:flight.vx,vy:flight.vy,vz,shortJump:true});
  car.distance=flight.start-(track.jump.runUp??track.jump.approach+2.5);return 'derail';
 }
 const cross=(car.pose.x-ground.x)*ground.nx+(car.pose.y-ground.y)*ground.ny;
 if(Math.abs(cross)>track.width*.5*(ground.landingWidth??1)||Math.abs(ground.z-landing.z)>.25){
  physics.derail(car,car.pose);Object.assign(car.crash,{vx:flight.vx,vy:flight.vy,vz});return 'derail';
 }
 car.speed=flight.horizontal;car.pose=ground;car.driftAngle*=.5;
 car.landings=(car.landings||0)+1;car.lastLanding={serial:car.landings,x:ground.x,y:ground.y,z:ground.z,speed:Math.abs(vz)};
 const remaining=flight.elapsed-landingTime;if(remaining>1e-9){const event=physics.step(car,car.throttle,remaining);if(event)return event;}
 return 'landing';
}
