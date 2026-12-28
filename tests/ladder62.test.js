import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';register('../scripts/three-test-loader.mjs',import.meta.url);
const {RaceSession}=await import('../src/game/session.js');const {Profile}=await import('../src/game/profile.js');const {AIDriver}=await import('../src/ai/driver.js');
const {careerLevels62,playerStages62,categoryStage,stake62,PART_KEYS62}=await import('../src/game/ladder62.js');
const {EVENTS62,eventKind62,KEEP62}=await import('../src/game/events62.js');const {BEATS62,OFFERS62}=await import('../src/game/story62.js');const {MEETINGS}=await import('../src/game/club.js');
const {sanitizeArcade}=await import('../src/game/arcade53.js');const {CAPTAINS}=await import('../src/game/story53.js');const {carSetup}=await import('../src/game/setup.js');
const race=(round,upgrades={},seed=40)=>{const g=new RaceSession({seed,surfaceRandom:()=>.5});g.clubRound=round;g.upgrades=upgrades;g.reset('campaign');return g;};
const run=(g,{pace=.93,seed=5,stop=()=>false}={})=>{const me=new AIDriver(g.track,pace,{reaction:.2,errorRate:.12,seed,tactical:true,racecraft:.4});if(g.status==='ready')g.start();for(let t=0;t<300&&g.status!=='finished'&&!stop(g);t+=1/60)g.update(1/60,me.input(g.player,1/60,g.cars));return g;};
test('the first motor is an edge, never the whole race',()=>{
 for(let world=0;world<8;world++)for(const key of PART_KEYS62){
  const none=playerStages62({},world),a=carSetup('club',careerLevels62(none,world)),b=carSetup('club',careerLevels62({...none,[key]:1},world));
  for(const f of ['motorForce','maxSpeed','gripForce'])assert.ok(b[f]/a[f]<1.035,key+' '+f+' '+b[f]/a[f]);assert.notDeepEqual(a,b,key+' must still do something');}
});
test('buying one motor is worth a place or two, not a certain win',()=>{
 const places=up=>[0,1,2,3].map(k=>run(race(8,up,900+k*37),{pace:.9,seed:5+k}).placement),mean=a=>a.reduce((x,y)=>x+y)/a.length,base=places({}),motor=places({motor:5}),gain=mean(base)-mean(motor);
 assert.ok(gain>0&&gain<=3.5,'gain '+gain+': '+base+' / '+motor);assert.ok(motor.filter(p=>p===1).length<=1,'and it never wins by itself: '+motor);
});
test('a category caps every part, and old saves keep what they own',()=>{
 const max=Object.fromEntries(PART_KEYS62.map(k=>[k,30]));for(let w=0;w<8;w++)assert.ok(Object.values(playerStages62(max,w)).every(s=>s===categoryStage(w)));
 const p=new Profile(null);p.data.credits=9e4;assert.equal(p.upgrade('motor'),true);assert.equal(p.upgrade('motor'),false,'the second motor waits for the second world');p.data.arcade53.opened=1;assert.equal(p.upgrade('motor'),true);
 const old=new Profile({getItem:k=>k==='slot08.profile.v2'?JSON.stringify({restartRevision:53,careerRevision:50,progressionRevision:50,season:14,upgrades:{motor:30},credits:5}):null,setItem(){}});assert.equal(old.data.upgrades.motor,30);
});
test('six parts per world are won on the track, once each, by beating who carries them',()=>{
 for(let w=0;w<8;w++){const stakes=MEETINGS.slice(w*10,w*10+10).map(stake62).filter(Boolean);assert.deepEqual(stakes.map(s=>s.key).sort(),[...PART_KEYS62].sort());for(const s of stakes)assert.notEqual(s.rival,CAPTAINS[w].name);}
 const win=()=>{const g=race(1);g.cars.forEach((c,i)=>{c.finishedAt=20+i;});g.status='finished';return g;},p=new Profile(null),a=p.complete(win()).arcade.prize;
 assert.equal(a.state,'won');assert.equal(p.data.upgrades.grip,5);assert.equal(p.complete(win()).arcade.prize.state,'owned');assert.equal(p.data.upgrades.grip,5);
 const lost=win();lost.player.finishedAt=99;const q=new Profile(null);assert.equal(q.complete(lost).arcade.prize.state,'missed');assert.equal(q.data.upgrades.grip,0);
 for(let i=0;i<80;i++){const g=race(i);if(g.stake)assert.ok(g.cars.some(c=>c.name===g.stake.rival),'carrier on the grid of '+i);}
});
test('ten races, seven kinds, never the same twice running',()=>{
 for(let id=0;id<80;id++){const kind=eventKind62(MEETINGS[id]);assert.ok(EVENTS62[kind]);if(id%10&&id!==1)assert.notEqual(kind,eventKind62(MEETINGS[id-1]),String(id));}
 const hunt=race(5);assert.equal(hunt.cars.length,2);assert.ok(hunt.cars[1].distance>hunt.player.distance+6);hunt.cars[1].finishedAt=10;hunt.player.finishedAt=11;assert.equal(hunt.placement,5);
 const chase=race(2);assert.ok(chase.cars.slice(1).every(c=>chase.player.distance-c.distance>6));
 const night=race(4);night.hazards=false;run(night,{stop:g=>g.elapsed>1});assert.ok(night.chaos.dark>.5&&night.chaos.dark<1,'dark, but you can still read the bend');
});
test('an elimination sends out the last two at each lap and counts them last',()=>{
 const g=race(3);run(g,{stop:s=>s.cut62===1});assert.equal(g.cars.filter(c=>c.eliminatedAt==null).length,KEEP62[0]);
 const out=g.cars.filter(c=>c.eliminatedAt!=null);assert.ok(out.every(c=>g.standings().indexOf(c)>=6));
});
test('rewind brings every car back, erases the crash and spends one use',()=>{
 const g=race(0);run(g,{stop:s=>s.elapsed>7&&s.player.state==='slotted'&&!s.player.change&&!s.player.airborne});
 const uses=g.rewind.left,crashes=g.player.crashes,where=g.player.distance,rival=g.cars[1].distance;g.physics.derail(g.player,g.player.pose);assert.equal(g.player.crashes,crashes+1);
 for(let i=0;i<20;i++)g.update(1/60,{throttle:0,switchLane:false});const clock=g.elapsed;
 for(let i=0;i<80;i++)g.update(1/60,{throttle:0,switchLane:false,useRewind:i===0});
 assert.equal(g.player.state,'slotted');assert.equal(g.player.crash,null);assert.equal(g.player.crashes,crashes);assert.ok(g.player.distance<where+.5);assert.ok(g.cars[1].distance<rival+3);assert.equal(g.rewind.left,uses-1);assert.ok(g.elapsed>clock,'the clock never goes back');
 run(g,{});assert.equal(g.status,'finished');assert.equal(g.player.laps>=3||g.player.eliminatedAt!=null,true);
});
test('no rewind outside the story, and pausing never spends one',()=>{
 const free=new RaceSession({seed:3});free.reset('race');free.start();assert.equal(free.rewind.use(),false);
 const g=race(0);run(g,{stop:s=>s.elapsed>6});const left=g.rewind.left;g.pause();for(let i=0;i<30;i++)g.update(1/60,{throttle:1,useRewind:true});assert.equal(g.status,'paused');assert.equal(g.rewind.left,left);
});
test('allies and won parts survive a reload; a captain is asked once',()=>{
 const p=new Profile(null);p.data.credits=0;assert.ok(p.chooseAlly62('sol',0,true));assert.equal(p.chooseAlly62('sol',0,false),false);assert.ok(p.arcadeKit.head>0);p.chooseAlly62('volt',1,false);assert.equal(p.data.credits,720);
 const saved=sanitizeArcade(JSON.parse(JSON.stringify({...p.data.arcade53,parts62:{1:true,99:true,x:true}})));assert.deepEqual(saved.allies,{sol:true,volt:false});assert.deepEqual(saved.parts62,{1:true});
 for(const beats of Object.values(BEATS62))assert.ok(Object.keys(beats).length===2);assert.equal(Object.keys(OFFERS62).length,7);
});
