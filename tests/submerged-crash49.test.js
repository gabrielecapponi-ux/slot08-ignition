import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {createLandscape} from '../src/track/landscape.js';
import {createCar} from '../src/physics/car.js';
import {PhysicsEngine} from '../src/physics/engine.js';

test('a real submerged derail stays below sea level through 120 collision ticks and respawns on its original deck',()=>{
 const track=createTrack(0,{playground:'seaside',lanes:4}),physics=new PhysicsEngine(track);
 let position=null;
 for(let distance=0;distance<track.length;distance+=.1){const pose=track.pose(distance,0);if(pose.z<-1.7&&Math.abs(pose.curvature)<.001&&pose.y>track.shorelineY+2){position={distance,pose};break;}}
 assert.ok(position,'fixture must use the actual submerged road');
 const car=createCar({start:position.distance});car.pose=position.pose;car.speed=3;physics.derail(car,car.pose);
 const start=car.crash.z;let contacts=0;
 for(let tick=0;tick<120;tick++){
  physics.step(car,0,1/120);assert.ok(car.crash.z<-.5,'a submerged crash cannot jump to the surface');
  if(tick===0)assert.ok(car.crash.z-start<.02,'first contact must not project the body upward by metres');
  contacts=Math.max(contacts,car.crash.contacts||0);assert.equal(car.distance,position.distance);
 }
 assert.ok(contacts>0,'the real road/body contact path was exercised');
 for(let tick=120;tick<360;tick++)physics.step(car,0,1/120);
 assert.equal(car.state,'slotted');assert.equal(car.crash,null);assert.equal(car.distance,position.distance);
 assert.ok(car.pose.z<-1.7);assert.deepEqual(car.pose,track.pose(position.distance,0));
});

test('arcade and paddock share a flat floor; seaside uses its submerged seabed on the wet side',()=>{
 for(const theme of ['arcade','paddock']){const field=createLandscape(createTrack(0,{playground:theme,lanes:4}));for(const [x,y] of [[0,0],[100,100],[-100,-100]])assert.equal(field.height(x,y),0);}
 const track=createTrack(0,{playground:'seaside',lanes:4}),field=createLandscape(track);
 assert.equal(field.height(0,track.shorelineY+.1),-2.5);assert.ok(field.height(0,track.shorelineY-.1)>=0);
 for(let s=0;s<track.length;s+=.2){const p=track.sample(s);if(p.z<-.3)assert.ok(field.height(p.x,p.y)<p.z-.2);}
});

test('galleon water outside the visible island has a seabed, while every actual road remains over land',()=>{
 const track=createTrack(0,{playground:'galleon',lanes:4}),field=createLandscape(track),b=track.bounds,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,rx=(b.maxX-b.minX)/2+7,ry=(b.maxY-b.minY)/2+7;
 for(let angle=0;angle<Math.PI*2;angle+=.1)for(const radius of [.90,1.10]){
  const x=cx+Math.cos(angle)*rx*radius,y=cy+Math.sin(angle)*ry*radius;
  const shaderShore=Math.hypot((x-cx)/rx,(y-cy)/ry)+.025*Math.sin(x*.37)*Math.cos(y*.46);
  assert.equal(field.height(x,y)===-2.5,shaderShore>1);
 }
 for(let s=0;s<track.length;s+=.1)for(const lane of track.lanes){const p=track.pose(s,lane);assert.ok(field.height(p.x,p.y)>=0);}
});
