import test from 'node:test';
import assert from 'node:assert/strict';
import {canvasCarPose, canvasFraming} from '../src/render/canvas2d.js';
import {RaceSession} from '../src/game/session.js';

test('2D fallback centres exactly the visible car through drift, interpolation and crashes',()=>{
 const s=new RaceSession({seed:808});
 for(const dimensions of [[390,650],[1280,720]])for(const alpha of [0,.35,1]) {
  s.player.pose=s.track.pose(10,0);s.player.previousPose=s.track.pose(9.98,0);s.player.driftAngle=.4;s.player.previousDrift=.3;
  for(const crash of [null,{x:31,y:-7,z:3,angle:2,roll:1}]) {
   s.player.crash=crash;const p=canvasCarPose(s.player,alpha),{center,scale}=canvasFraming(s,...dimensions,alpha);
   const x=dimensions[0]/2+(p.x-center.x)*scale,y=dimensions[1]/2+(p.y-p.z*.45-center.y)*scale;
   assert.equal(x,dimensions[0]/2);assert.equal(y,dimensions[1]/2);
  }
 }
});
test('local fallback framing keeps P1 central and every other human inside the viewport',()=>{
 const s=new RaceSession({seed:808});s.reset('local3');s.cars.forEach((c,i)=>c.pose=s.track.pose(i*8,c.lane));
 const w=390,h=650,{center,scale}=canvasFraming(s,w,h);
 for(const c of s.players){const p=canvasCarPose(c),x=w/2+(p.x-center.x)*scale,y=h/2+(p.y-p.z*.45-center.y)*scale;assert.ok(x>0&&x<w);assert.ok(y>0&&y<h);}
});
