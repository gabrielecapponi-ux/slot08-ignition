import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
import {pitPose49} from '../src/track/pit-lane49.js';
import {pitGeometry49,drawPitTop49,appendPitChase49} from '../src/render/pit-canvas49.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {Canvas2D}=await import('../src/render/canvas2d.js');
const {drawChase}=await import('../src/render/chase-canvas.js');

function recorder(){
 const paths=[],fills=[];let points=[];
 const context=new Proxy({paths,fills,createPattern:null,
  beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
  stroke(){paths.push({color:this.strokeStyle,width:this.lineWidth,points:points.slice()});},
  fill(){fills.push({color:this.fillStyle,points:points.slice()});},
  createLinearGradient(){return {addColorStop(){}};},createRadialGradient(){return {addColorStop(){}};}
 },{get:(o,k)=>k in o?o[k]:()=>{}});
 return context;
}
function straight({lanes=4,opening=0,fork=0}={}){
 const t=createTrack(0,{lanes,service:false});
 t.length=100;t.switches=[];t.tunnels=[];t.conditions=[];t.pitLane=null;t.routes49=null;t.fork=fork?{start:0,end:100}:null;
 t.sample=s=>({s:((s%100)+100)%100,x:s,y:0,z:0,tx:1,ty:0,nx:0,ny:1,angle:0,curvature:0,bank:0,pitOpening:opening,fork:{offset:fork,first:0,second:0}});
 t.tunnelAt=()=>null;return t;
}
function top(track){const ctx=recorder();Canvas2D.prototype.road.call({ctx,track},18,20);return ctx.paths.filter(p=>p.color==='#172026');}
function chase(track){
 const ctx=recorder(),player={distance:18,lane:1,pose:track.pose(18,1),color:'#f80',driftAngle:0};
 drawChase(ctx,{width:844,height:390},{track,player,cars:[player]},null);
 return ctx.fills.filter(p=>p.color==='#9aa9ad');
}

test('actual compatibility renderers open the correct pit-side rail and retain the other side',()=>{
 for(const render of [top,chase]){
  const both=render(straight()),leftOpen=render(straight({lanes:2,opening:2})),allOpen=render(straight({opening:4}));
  assert.ok(both.length>0,'closed course draws rails');assert.ok(leftOpen.length>0,'two-lane pit retains its far rail');
  assert.equal(allOpen.length,0,'four-lane service entrances cannot remain visually blocked');
 }
 const one=top(straight({lanes:2,opening:2}));
 assert.ok(one.every(p=>p.points.every(q=>q[1]>0)),'negative side is the service opening');
});

test('actual compatibility renderers draw both interior fork barriers in addition to the outer pair',()=>{
 const t=straight({fork:1.55}),paths=top(t);
 const ys=[...new Set(paths.map(p=>Number(p.points[0][1].toFixed(4))))].sort((a,b)=>a-b);
 assert.equal(ys.length,4,'each single-slot bridge needs two visible edges');
 assert.ok(ys[1]<-.6&&ys[2]>.6,'internal rails follow separate bridge edges');
 const closed=chase(t),withoutInner=chase(straight({fork:0}));
 assert.ok(closed.length>withoutInner.length,'chase includes actual filled interior metal faces');
 assert.ok(closed.every(p=>p.points.every(q=>q.every(Number.isFinite))));
});

test('cached service ribbons meet the real pit pose at entry, all bays and exit on both sides',()=>{
 const track=createTrack(0,{lanes:4,playground:'garden'}),spec=track.pitLane,geometry=pitGeometry49(track);
 assert.equal(geometry,pitGeometry49(track),'reuse geometry while racing');
 assert.ok(geometry.length<=120&&geometry.length>90,'bounded static service geometry');
 for(const side of [-1,1]){
  const road=geometry.filter(s=>s.side===side&&s.faces[0].color==='#3c4651');assert.equal(road.length,48);
  for(const segment of road){
   const face=segment.faces[0],start=segment.a.s,end=segment.b.s,lane=side===1?3:0;
   for(const [s,indices]of [[start,[0,3]],[end,[1,2]]]){
    const p=pitPose49(track,s,{entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:lane,exitLane:lane,offset:Math.abs(spec.offset)*side});
    const a=face.points[indices[0]],b=face.points[indices[1]];
    assert.ok(Math.hypot((a.x+b.x)/2-p.x,(a.y+b.y)/2-p.y)<1e-8,'deck centred on guide');
    assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-spec.width)<1e-8,'real bay width');
   }
  }
  assert.ok(Math.abs(road[0].a.s-spec.entry)<1e-8);assert.ok(Math.abs(road.at(-1).b.s-spec.exit)<1e-8);
 }
 const ctx=recorder();drawPitTop49(ctx,track);
 assert.equal(ctx.fills.filter(p=>p.color==='#3c4651').length,96,'top view draws both service lanes');
 const shapes=[],project=(x,y,z)=>({x,y:y-z*.45,depth:x+1000});
 appendPitChase49(shapes,track,project,spec.stall);
 assert.equal(shapes.filter(p=>p.color==='#3c4651').length,96,'chase view draws both service lanes');
 assert.ok(shapes.every(p=>p.points.every(q=>Number.isFinite(q.x+q.y+q.depth))));
 const live=recorder(),player={distance:spec.stall,lane:0,pose:pitPose49(track,spec.stall,{entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:0,exitLane:0}),color:'#f80',driftAngle:0};
 drawChase(live,{width:844,height:390},{track,player,cars:[player]},null);
 assert.ok(live.fills.some(p=>p.color==='#3c4651'),'live chase actually submits service deck faces');
 const distant=[];appendPitChase49(distant,track,project,spec.exit+10);assert.equal(distant.length,0,'off-window bays allocate no projected faces');
 assert.equal(pitGeometry49(straight()).length,0);
});
