import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {chicaneOffset52} from '../src/track/chicanes52.js';
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);

test('all 80 actual chicanes retain pits, crossings and finite lane geometry',()=>{
 const signatures=new Set();let singles=0,splits=0;
 for(let id=0;id<80;id++){
  const t=createTrack(0,{career:id,lanes:4}),c=t.chicane52,r=t.routes49;
  assert.ok(c&&t.pitLane&&t.switches.length,`course ${id}`);
  assert.ok(c.start>r.start&&c.end<r.end);
  assert.ok(c.end<t.pitLane.entry||c.start>t.pitLane.exit);
  if(t.jump)assert.ok(c.end<t.jump.start-t.jump.approach||c.start>t.jump.start+t.jump.length+t.jump.landingLength);
  for(const g of t.switches)for(let s=g.start;s<g.end;s+=.2)near(t.sample(s).curvature,0);
  if(r.lanes===1)singles++;if(r.kind==='split')splits++;
  for(let s=c.start;s<c.end;s+=.19)for(const lane of t.lanes){
   const p=t.pose(s,lane),a=t.pose(s-.0001,lane),b=t.pose(s+.0001,lane);
   assert.ok([p.x,p.y,p.z,p.curvature,p.metric,p.pitch].every(Number.isFinite));
   const measured=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.0002;
   near(p.metric,measured,.008);
   assert.ok(p.metric>.65&&p.metric<2.1,`lane metric ${id}/${lane}: ${p.metric}`);
  }
  if(id<10)signatures.add(Array.from({length:17},(_,i)=>chicaneOffset52(c.start+c.length*i/16,c).offset.toFixed(5)).join(','));
 }
 assert.equal(signatures.size,10,'ten genuinely different first-world trajectories');
 assert.equal(singles,24);assert.ok(splits>=30,`forks ${splits}`);
});

test('S modules join without a position, tangent, curvature or curvature-rate seam',()=>{
 for(let id=0;id<10;id++){
  const t=createTrack(0,{career:id,lanes:4}),c=t.chicane52;
  for(const endpoint of [c.start,c.end]){
   const at=chicaneOffset52(endpoint,c),inside=chicaneOffset52(endpoint+(endpoint===c.start?1:-1)*1e-5,c);
   for(const k of ['offset','first','second','third']){near(at[k],0);near(inside[k],0,1e-4);}
  }
  const middle=t.pose((c.start+c.end)/2,0),other=t.pose((c.start+c.end)/2,3);
  if(t.routes49.lanes===1)near(Math.hypot(middle.x-other.x,middle.y-other.y,middle.z-other.z),0);
 }
});
