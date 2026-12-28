import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';register('../scripts/three-test-loader.mjs',import.meta.url);
const {RaceSession}=await import('../src/game/session.js');const {AIDriver}=await import('../src/ai/driver.js');const {Profile}=await import('../src/game/profile.js');
const events=await import('../src/game/events62.js');const {pendingAlly62}=await import('../src/game/story62.js');const {CAPTAINS}=await import('../src/game/story53.js');
const {embedRemaining}=await import('../scripts/standalone.mjs');
const race=(round,{seed=40,ahead=0}={})=>{const g=new RaceSession({seed,surfaceRandom:()=>.5});g.clubRound=round;g.reset('campaign');if(ahead){const me=g.player;me.distance+=ahead;me.start=me.distance;me.pose=g.track.pose(me.distance,me.lane);}return g;};
const run=(g,stop=()=>false)=>{const me=new AIDriver(g.track,.93,{reaction:.2,errorRate:.12,seed:5,tactical:true,racecraft:.4});if(g.status==='ready')g.start();for(let t=0;t<300&&g.status!=='finished'&&!stop(g);t+=1/60)g.update(1/60,me.input(g.player,1/60,g.cars));return g;};
const racing=g=>g.cars.filter(c=>c.eliminatedAt==null).length;
test('going back across an elimination puts the cut back too',()=>{
 for(const lap of [1,2]){
  const g=run(race(3,{ahead:9}),s=>s.cut62===lap),before=events.KEEP62[lap-2]??8;assert.equal(racing(g),events.KEEP62[lap-1]);assert.equal(g.status,'running','the player is still in it');
  const cuts=[];g.onEvent=e=>{if(e.type==='elimination')cuts.push(e.car.id);};
  g.physics.derail(g.player,g.player.pose);for(let i=0;i<20;i++)g.update(1/60,{throttle:0});
  g.update(1/60,{throttle:0,useRewind:true});for(let i=0;i<70;i++)g.update(1/60,{throttle:0});
  assert.equal(racing(g),before,'everybody is back');assert.equal(g.cut62,lap-1);assert.equal(g.eliminationOrder.length,8-before);
  run(g,s=>s.cut62===lap);assert.equal(racing(g),events.KEEP62[lap-1],'and the same number leaves again');assert.equal(cuts.length,2);
 }
});
test('the rewind key does nothing while the car is in its slot',()=>{
 const g=run(race(0),s=>s.elapsed>6&&s.player.state==='slotted'),left=g.rewind.left;g.update(1/60,{throttle:1,useRewind:true});
 assert.equal(g.rewind.left,left);assert.equal(g.rewind.play,null);
});
test('a lost hunt never speaks of a fifth place between two cars',()=>{
 assert.equal(events.placeLabel62(5,'caccia'),'Preda scappata');assert.equal(events.placeLabel62(1,'caccia'),'1° posto');assert.equal(events.placeLabel62(5,'gara'),'5° posto');
});
test('a beaten captain who was never answered asks again, one at a time, and only once',()=>{
 const p=new Profile(null),d=p.data;assert.equal(pendingAlly62(d),-1);d.results[9]=3;d.results[19]=2;assert.equal(pendingAlly62(d),0);
 p.chooseAlly62(CAPTAINS[0].id,0,false);assert.equal(pendingAlly62(d),1);p.chooseAlly62(CAPTAINS[1].id,1,true);assert.equal(pendingAlly62(d),-1);
 for(let w=0;w<8;w++)d.results[w*10+9]=3;for(let w=2;w<7;w++)p.chooseAlly62(CAPTAINS[w].id,w,true);assert.equal(pendingAlly62(d),-1,'the last captain has nothing to offer');
});
test('the offline copy leaves no picture, film or sound behind',()=>{
 const wanted=new Set(),out=embedRemaining("a=id=>new URL('../../assets/previews62/'+String(id).padStart(2,'0')+'.webp',import.meta.url).href;b=new URL('../../assets/film54/x.mp4?v=56.0.0',import.meta.url).href;",wanted);
 assert.doesNotMatch(out,/import\.meta/);assert.deepEqual([...wanted],['previews62','film54']);
 const files={'previews62/07.webp':'data:P','film54/x.mp4':'data:F'},slot08File=path=>files[path.replace('../../assets/','').replace(/\?.*/,'')];
 const made=new Function('slot08File','let a,b;'+out+'return [a(7),b];')(slot08File);assert.deepEqual(made,['data:P','data:F']);
});
