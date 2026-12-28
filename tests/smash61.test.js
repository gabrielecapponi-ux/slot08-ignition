import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createTrack} from '../src/track/catalog.js';
import {SMASH61,Smash61} from '../src/game/smash61.js';
import {loadJolt61,Solid61,stackSites61,SOLID61} from '../src/physics/solid61.js';
import {createLandscape} from '../src/track/landscape.js';
const src=await readFile(new URL('../src/game/smash61.js',import.meta.url),'utf8');
test('walls leave free lanes, stay off stunts and are few',()=>{
 let total=0;for(let id=0;id<80;id++){const track=createTrack(0,{lanes:4,career:id}),s=new Smash61(track,{enabled:true,seed:id+1});assert.ok(s.walls.length<=SMASH61.most,id+'');total+=s.walls.length;
  for(const w of s.walls){assert.ok(w.lane>=0&&w.lane<4);const p=track.sample(w.s);assert.ok(!p.loopMetric&&!p.stuntRoll&&!p.airGap,id+' on a stunt');for(const o of s.walls)if(o!==w)assert.ok(Math.abs(o.s-w.s)>2,'two walls together close the road');}}
 assert.ok(total>160,'walls in the career '+total);
});
test('one rule for everybody: a push breaks the wall and pays, cruising costs a quarter',()=>{
 const track=createTrack(0,{lanes:4,career:12});for(const ai of[true,false])for(const boost of[0,1]){
  const events=[],s=new Smash61(track,{enabled:true,seed:3,onEvent:e=>events.push(e)}),w=s.walls[0],gains=[],car={id:'a',ai,state:'slotted',lane:w.lane,change:null,finishedAt:null,speed:4,boost,distance:w.s-.1,pose:{angle:0}},energy={gain:(c,n)=>gains.push(n)};
  assert.ok(s.cross(car,w.s-.3,1,energy));assert.equal(car.speed,boost?4:4*SMASH61.drag);assert.equal(gains[0],boost?SMASH61.bonus:SMASH61.small);assert.equal(events.length,1);assert.equal(s.cross(car,w.s-.3,1.1,energy),null,'already down');
  const other={...car,lane:(w.lane+1)%4,speed:4};assert.equal(new Smash61(track,{enabled:true,seed:3}).cross(other,w.s-.3,1,energy),null,'free lane');}
});
test('Jolt keeps a wall standing, throws it down when hit and gives its memory back',async()=>{
 const J=await loadJolt61(),free=J.JoltInterface.prototype.sGetFreeMemory();assert.doesNotMatch(src,/solid61|jolt/i,'the race never asks the physics engine');
 for(const id of[12,43]){
  const track=createTrack(0,{lanes:4,career:id}),smash=new Smash61(track,{enabled:true,seed:id+5}),world=new Solid61(J,track,{walls:smash.walls}),session={elapsed:0,cars:[]},a={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},q={set(){}};
  assert.ok(world.stacks.length<=SOLID61.stacks);const wall=smash.walls[0],brick=world.walls[0].bricks[12],at=()=>{world.read(brick,a,q);return{x:a.x,y:a.y,z:a.z};},first=at();
  for(let i=0;i<60;i++){session.elapsed+=1/60;world.update(session,1/60);}
  const rest=at();assert.ok(Math.hypot(rest.x-first.x,rest.y-first.y,rest.z-first.z)<.01,'wall stands');
  const car={id:'p',state:'slotted',distance:wall.s-.15,lane:wall.lane,speed:3.4,boost:1,finishedAt:null,pose:track.pose(wall.s-.15,wall.lane)};session.cars=[car];
  for(let i=0;i<180;i++){const b=car.distance;car.distance+=3.4/60;car.pose=track.pose(car.distance,car.lane);session.elapsed+=1/60;smash.cross(car,b,session.elapsed);world.update(session,1/60);}
  const down=at();assert.ok(Object.values(down).every(Number.isFinite));assert.ok(Math.hypot(down.x-rest.x,down.z-rest.z)>.2,'thrown');world.destroy();
 }
 assert.equal(J.JoltInterface.prototype.sGetFreeMemory(),free);
});
