import test from 'node:test';
import assert from 'node:assert/strict';
import {PassAccent} from '../src/ui/pass-accent.js';
import {SkillRun} from '../src/game/skill-run.js';

function fixture(){
 const animations=[],node={attributes:{},setAttribute(k,v){this.attributes[k]=v;},remove(){this.removed=true;},animate(frames,options){
  const a={frames,options,playState:'running',pauses:0,plays:0,cancels:0,pause(){this.playState='paused';this.pauses++;},play(){this.playState='running';this.plays++;},cancel(){this.playState='idle';this.cancels++;}};animations.push(a);return a;
 }};
 const container={ownerDocument:{createElement:()=>node},appendChild(n){this.child=n;}},accent=new PassAccent(container);
 const player={id:'player',state:'slotted',distance:0,speed:3,laps:0,crashes:0,contactUntil:0,finishedAt:null,skid:0,instability:0,pose:{section:0,s:0,curvature:0}};
 const session={status:'running',elapsed:3,player,skillRun:new SkillRun({length:100})};
 return{accent,node,animations,session};
}
const pass=time=>({type:'skill',kind:'pass',time});

test('only a real settled SkillRun pass starts one bounded side accent',()=>{
 const h=fixture(),s=h.session,rival={...s.player,id:'rival',speed:2,distance:1};
 s.skillRun.update(.01,{player:s.player,cars:[s.player,rival],elapsed:s.elapsed});h.accent.update(s);
 for(let i=0;i<220;i++){
  s.elapsed+=.01;s.player.distance+=.03;rival.distance+=.02;
  s.skillRun.update(.01,{player:s.player,cars:[s.player,rival],elapsed:s.elapsed});h.accent.update(s);
  if(s.skillRun.passes===0)assert.equal(h.animations.length,0);
 }
 assert.equal(s.skillRun.passes,1);assert.equal(h.animations.length,1);
 for(let i=0;i<120;i++)h.accent.update(s);
 assert.equal(h.animations.length,1);assert.ok(h.animations[0].options.duration<800);
 assert.deepEqual(h.animations[0].frames.at(-1),{opacity:0});assert.equal(h.node.attributes['aria-hidden'],'true');
});
test('ordinary notices, drift/lap awards and old events cannot trigger a pass accent',()=>{
 const h=fixture(),s=h.session;
 for(const event of [{type:'notice',kind:'pass',time:3},{type:'skill',kind:'drift',time:3},{type:'skill',kind:'lap',time:3},pass(2),pass(4)]){s.skillRun.last=event;h.accent.update(s);}
 assert.equal(h.animations.length,0);
});
test('pause freezes an active accent and resumes it once, without replaying the event',()=>{
 const h=fixture(),s=h.session;s.skillRun.last=pass(3);h.accent.update(s);const a=h.animations[0];
 s.status='paused';for(let i=0;i<30;i++)h.accent.update(s);assert.equal(a.pauses,1);assert.equal(a.plays,0);
 s.status='running';h.accent.update(s);h.accent.update(s);assert.equal(a.plays,1);assert.equal(h.animations.length,1);
});
test('reduced motion, crash, new race and disposal cancel without replay or retained DOM',()=>{
 const h=fixture(),s=h.session;s.skillRun.last=pass(3);h.accent.update(s,true);h.accent.update(s,false);assert.equal(h.animations.length,0,'no delayed replay after reduced motion');
 s.skillRun.last=pass(3);h.accent.update(s);const first=h.animations[0];h.accent.update(s,true);assert.equal(first.cancels,1);
 s.skillRun.last=pass(3);h.accent.update(s);s.player.state='derailed';h.accent.update(s);assert.equal(h.animations[1].cancels,1);
 s.player.state='slotted';s.skillRun=new SkillRun({length:100});h.accent.update(s);assert.equal(h.animations.length,2);
 s.skillRun.last=pass(3);h.accent.update(s);s.status='ready';h.accent.update(s);assert.equal(h.animations[2].cancels,1);
 h.accent.destroy();assert.equal(h.node.removed,true);assert.equal(h.accent.animation,null);
});
