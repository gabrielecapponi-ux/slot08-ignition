import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrack} from '../src/track/catalog.js';
import {stuntRange} from '../src/track/stunt-zones53.js';
import {SkillRun,SKILL_RULES} from '../src/game/skill-run.js';
import {ICON_NAMES,icon,powerIcon,starRow} from '../src/ui/icons.js';
import {POWERS} from '../src/game/powers53.js';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {buildStunts58}=await import('../src/render/stunts58.js');

const tracks=Array.from({length:80},(_,career)=>createTrack(0,{career,lanes:4}));

test('every career circuit is acrobatic, closed and continuous',()=>{
 const kinds=new Set(),shapes=new Set();
 tracks.forEach((track,id)=>{
  const zones=track.base.stunts53;assert.ok(zones.length>=1,'pista '+id);
  for(const z of zones)kinds.add(z.kind);
  shapes.add(track.length.toFixed(2)+zones.map(z=>z.kind+(z.count||z.turns||'')).join());
  const a=track.sample(0),b=track.sample(track.length-1e-6);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.01,'chiusura '+id);
  const sorted=zones.map(stuntRange).sort((p,q)=>p[0]-q[0]);
  for(let i=1;i<sorted.length;i++)assert.ok(sorted[i][0]>=sorted[i-1][1]-.01,'acrobazie sovrapposte '+id);
 });
 assert.ok(kinds.has('loop')&&kinds.has('roll')&&kinds.has('jump'));
 assert.equal(shapes.size,80,'ottanta piste diverse');
});

test('a landed stunt pays once per lap and scales with its size',()=>{
 const events=[],run=new SkillRun(tracks[0],{onEvent:e=>events.push(e)}),loop={kind:'loop',count:2},roll={kind:'roll',turns:1};
 run.clearStunt(loop,5);run.clearStunt(loop,6);run.clearStunt(roll,7);
 assert.deepEqual(events.map(e=>[e.kind,e.label]),[['stunt','GIRO DELLA MORTE DOPPIO'],['stunt','AVVITAMENTO']]);
 assert.equal(events[0].points,SKILL_RULES.stuntPoints.loop*2);
 run.lapStunts.clear();run.clearStunt(loop,40);assert.equal(events.length,3);
 const off=new SkillRun(tracks[0],{enabled:false});off.clearStunt(loop,1);assert.equal(off.points,0);
});

test('steelwork is light to draw and leaves the driving volume free',()=>{
 for(const id of [0,5,13,24,37,52,60,68,79]){
  const track=tracks[id],root=buildStunts58(track,{mobile:true}),m=new THREE.Matrix4(),v=new THREE.Vector3();let parts=0;
  const road=Array.from({length:Math.ceil(track.length/.12)},(_,i)=>track.sample(i*.12)),cells=new Map(),key=(x,y,z)=>Math.round(x)+','+Math.round(y)+','+Math.round(z);
  for(const p of road){const k=key(p.x,p.z,p.y);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p);}
  const inside=point=>{
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)for(const p of cells.get(key(point.x+i,point.y+j,point.z+k))??[]){
    const dx=point.x-p.x,dz=point.y-p.z,dy=point.z-p.y,roll=p.stuntRoll||0,pitch=p.loopPitch||0;
    const flat=dx*p.tx+dy*p.ty,across=dx*p.nx+dy*p.ny,ahead=flat*Math.cos(pitch)+dz*Math.sin(pitch);
    const rise=-flat*Math.sin(pitch)+dz*Math.cos(pitch),side=across*Math.cos(roll)-rise*Math.sin(roll),up=across*Math.sin(roll)+rise*Math.cos(roll);
    if(Math.abs(ahead)<.08&&Math.abs(side)<track.width/2-.02&&up>.04&&up<.26)return p.s.toFixed(1)+' ('+side.toFixed(2)+', '+up.toFixed(2)+')';
   }
  };
  root.traverse(o=>{
   if(!o.geometry)return;parts++;
   if(o.name!=='Travi delle acrobazie')return;
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);for(let t=-.5;t<=.5;t+=.05){v.set(0,t,0).applyMatrix4(m);const hit=inside(v);assert.ok(!hit,'pista '+id+' trave '+i+' in corsia a '+hit);}}
  });
  assert.ok(parts>=2&&parts<=14,'pista '+id+': '+parts+' parti');
 }
});

test('one drawing family covers every control, power and star',()=>{
 for(const name of ICON_NAMES)assert.match(icon(name),/^<svg class="slot-icon".*<path d="M?m?[^"]+"/);
 const drawn=Object.keys(POWERS).map(powerIcon);assert.equal(new Set(drawn).size,drawn.length);
 assert.equal(starRow(2).match(/class="won"/g).length,2);assert.match(starRow(1),/1 stella su 3/);
});
