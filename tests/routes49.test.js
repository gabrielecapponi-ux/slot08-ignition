import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';
import {positionClubSwitches,trafficAhead} from '../src/game/club.js';
import {samePhysicalLane} from '../src/track/routes49.js';
import {bodyContact} from '../src/physics/contacts.js';
import {hardwareComparison49} from '../src/game/hardware49.js';
import {carSetup} from '../src/game/setup.js';

test('seven worlds offer real two-slot sections, with separate single-slot branches in garden and paddock',()=>{
 let count=0;
 for(const world of PLAYGROUNDS){
  const t=createTrack(0,{lanes:4,playground:world.id}),r=t.routes49;
  if(!r)continue;count++;
  const s=(r.start+r.end)/2,p=t.pose(s,0),q=t.pose(s,1),other=t.pose(s,2);
  assert.ok(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-8,world.id+' must merge the actual guides');
  assert.ok(Math.hypot(p.x-other.x,p.y-other.y)>.28,world.id+' must keep opposing pairs distinct');
  assert.ok(t.routeHalfWidth(s)<.36);
  positionClubSwitches(t);
  assert.ok(t.switches.every(g=>g.end<=r.start||g.start>=r.end),world.id+' switch inside funnel');
  assert.ok(t.pitLane.exit<r.start||t.pitLane.entry>r.end,world.id+' overlaps service');
  if(['garden','paddock'].includes(world.id)){
   assert.equal(r.kind,'split');assert.ok(t.sample(s).fork.offset>1.5);
   assert.ok(Math.hypot(p.x-other.x,p.y-other.y)>1.7);
  }
 }
 assert.equal(count,7);
});
test('merged logical slots share physical contacts and AI traffic without changing lap distance',()=>{
 const t=createTrack(0,{lanes:4,playground:'garden'}),s=(t.routes49.start+t.routes49.end)/2;
 const car=(lane,distance)=>({lane,distance,pose:t.pose(distance,lane),state:'slotted',finishedAt:null,driftAngle:0});
 const a=car(0,s),b=car(1,s+.2),c=car(2,s+.2);
 assert.equal(samePhysicalLane(t,a,b),true);assert.equal(samePhysicalLane(t,a,c),false);
 assert.ok(bodyContact(a,b),'merging cars must not phase through each other');
 assert.ok(!bodyContact(a,c));assert.ok(Math.abs(trafficAhead(t,a,[a,b,c])-.2)<1e-8);
 assert.equal(a.distance,s);
});
test('guide tangents and metric agree with finite differences through every merge and split',()=>{
 for(const id of ['garden','paddock','orbital','arcade']){
  const t=createTrack(0,{lanes:4,playground:id}),r=t.routes49;
  for(let i=0;i<=100;i++)for(let lane=0;lane<4;lane++){
   const s=r.start-.02+(r.end-r.start+.04)*i/100,h=1e-4,p=t.pose(s,lane),a=t.pose(s-h,lane),b=t.pose(s+h,lane);
   const dx=(b.x-a.x)/(2*h),dy=(b.y-a.y)/(2*h),dz=(b.z-a.z)/(2*h),metric=Math.hypot(dx,dy,dz);
   assert.ok(Number.isFinite(p.curvature)&&p.metric>.5);
   assert.ok(Math.abs(metric-p.metric)<.002,id+' physical distance derivative');
   assert.ok(Math.abs(dx/Math.hypot(dx,dy)-p.tx)<.002);
   assert.ok(Math.abs(dy/Math.hypot(dx,dy)-p.ty)<.002);
  }
 }
});
test('garage compares the actual next setup increment, including diminishing relative gains',()=>{
 const first=hardwareComparison49('motor',{motor:0}),late=hardwareComparison49('motor',{motor:20});
 assert.ok(first.gain>late.gain);
 for(const key of ['motor','grip','brake','brush','gearing','diffuser']){
  const value=hardwareComparison49(key,{[key]:30});assert.equal(value.next,30);assert.equal(value.gain,0);
 }
 const u={diffuser:13},v=hardwareComparison49('diffuser',u),a=carSetup('club',u),b=carSetup('club',{diffuser:14});
 assert.ok(v.gain<0);assert.equal(v.gain,(b.aerodynamicDrag/a.aerodynamicDrag-1)*100);
});
