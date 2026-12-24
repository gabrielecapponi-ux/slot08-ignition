import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_WORLDS,CAREER_COURSES} from '../src/track/career50.js';
import {createTrack} from '../src/track/catalog.js';
import {MEETINGS,WORLDS,raceId,openWorld,worldProgress,nextCampaignRace,FLEET} from '../src/game/tour.js';
import {MEETINGS as ARCHIVE_MEETINGS} from '../src/game/legacy-tour49.js';
import {Profile,CAREER_BACKUP} from '../src/game/profile.js';
import {RaceSession} from '../src/game/session.js';
const memory=raw=>{const values=new Map(raw?[['slot08.profile.v2',JSON.stringify(raw)]]:[]);return{values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};

test('80 new career courses use eight actual worlds, closed distinct geometry and usable boxes/gates',()=>{
 assert.equal(MEETINGS.length,80);assert.equal(CAREER_WORLDS.length,8);const signatures=new Set();
 for(const c of CAREER_COURSES){
  const t=createTrack(0,{career:c.id,lanes:4}),w=CAREER_WORLDS[c.world];assert.equal(t.theme,w.id);assert.equal(t.playground.id,w.id);assert.equal(t.level.name,c.name);assert.equal(t.variant,-1);assert.equal(t.career.id,c.id);assert.ok(t.pitLane,c.id+' pit');assert.ok(t.switches.length,c.id+' gates');
  signatures.add(Array.from({length:80},(_,i)=>{const p=t.sample(i/80*t.length);return[p.x,p.y,p.z].map(v=>v.toFixed(3));}).join(';'));
  for(const lane of t.lanes){const a=t.pose(0,lane),b=t.pose(t.length-1e-5,lane);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.001);for(let i=0;i<800;i++){const p=t.pose(i/800*t.length,lane);assert.ok(Number.isFinite(p.x+p.y+p.z+p.metric+p.curvature));assert.ok(p.metric>.4,c.id+' metric');}}
  for(const gate of t.switches){assert.ok(!t.tunnels.some(v=>gate.start<v.end&&gate.end>v.start),c.id+' gate under roof');for(let s=gate.start;s<=gate.end;s+=.15)assert.ok(Math.abs(t.sample(s).curvature)<.001,c.id+' curved gate');}
  if(w.id==='seaside')for(let s=0;s<t.length;s+=.10){const p=t.sample(s);if(p.z+.09<t.seaLevel)assert.ok(t.tunnelAt(s),c.id+' submerged road outside tube');}
  if(w.id==='orbital')assert.ok(t.base.stunts53.length);if(w.id==='underwater')assert.ok(t.base.spiral);
 }
 assert.equal(signatures.size,80);assert.equal(ARCHIVE_MEETINGS.length,100);
});
test('all eight worlds require both six distinct courses and eighteen stars, with no skipped boundary',()=>{
 const results=Array(80).fill(0);
 for(let w=0;w<WORLDS.length;w++){
  assert.equal(openWorld(results),w);
  for(let r=0;r<5;r++)results[raceId(w,r)]=3;
  for(let r=5;r<10;r++)results[raceId(w,r)]=1;
  assert.equal(worldProgress(results,w).eligible,false);
  for(let r=0;r<10;r++)results[raceId(w,r)]=r<6?2:0;
  assert.equal(worldProgress(results,w).eligible,false);
  for(let r=0;r<6;r++)results[raceId(w,r)]=3;
  assert.equal(openWorld(results),Math.min(w+1,7));
 }
 results.fill(2);for(let i=0;i<80;i++)assert.equal(nextCampaignRace(i,results),i===79?null:i+1);
 assert.ok(FLEET.every(c=>c.world>=0&&c.world<8));
});
test('migration resets only new career progress, preserves all old licences and purchases, and runs once',()=>{
 const old={season:14,progressionRevision:46,results:Array(100).fill(3),credits:3750,car:8,upgrades:{motor:19,brake:11},appearance:{paint:'#ef6763',wing:3},owned:['wing:3'],vehicles:{4:{upgrades:{motor:21},appearance:{paint:'#8bbcff'},owned:['wheels:8'],tuning:'sprint'}},records:{'old-track':42},tutorial:true};
 const m=memory(old),p=new Profile(m);assert.equal(p.beginNewCareerOnce(),true);assert.equal(p.data.careerRevision,50);assert.equal(p.data.results.length,80);assert.ok(p.data.results.every(x=>x===0));assert.equal(p.data.clubWins,0);assert.equal(p.data.credits,3750);assert.equal(p.data.car,8);assert.equal(p.data.upgrades.motor,19);assert.deepEqual(p.data.owned,['wing:3']);assert.equal(p.data.appearance.paint,'#ef6763');assert.equal(p.data.vehicles[4].upgrades.motor,21);assert.equal(p.data.vehicles[4].tuning,'sprint');assert.equal(p.data.records['old-track'],42);assert.equal(p.data.tutorial,true);for(let id=0;id<9;id++)assert.ok(p.canDrive(id));assert.deepEqual(JSON.parse(m.values.get(CAREER_BACKUP)),old);
 p.data.results[0]=3;p.data.credits+=75;p.save();const reload=new Profile(m);assert.equal(reload.beginNewCareerOnce(),false);assert.equal(reload.data.results[0],3);assert.equal(reload.data.credits,3825);assert.equal(reload.restoreCareerArchive(),true);assert.deepEqual(reload.data.archive49.results,old.results);assert.equal(reload.data.results[0],3);assert.equal(reload.data.credits,3825);
});
test('failed backup or new-save write cannot reset current data, and retry preserves the first backup',()=>{
 for(const failKey of [CAREER_BACKUP,'slot08.profile.v2']){const raw={season:14,progressionRevision:46,results:Array(100).fill(3),credits:1200,car:4},m=memory(raw),write=m.setItem;m.setItem=(k,v)=>{if(k===failKey)throw Error('quota');write(k,v);};const p=new Profile(m);assert.equal(p.beginNewCareerOnce(),false);assert.equal(p.careerMigrationFailed,true);assert.equal(p.data.results.length,100);assert.equal(p.data.credits,1200);assert.equal(p.data.car,4);assert.deepEqual(JSON.parse(m.values.get('slot08.profile.v2')),raw);m.setItem=write;assert.equal(p.beginNewCareerOnce(),true);assert.deepEqual(JSON.parse(m.values.get(CAREER_BACKUP)),raw);}
});
test('career records/objectives have 80 unique identities separate from archive and free worlds',()=>{
 const session=new RaceSession(),keys=new Set(),goals=new Set();for(let i=0;i<80;i++){session.clubRound=i;session.reset('campaign');assert.equal(session.track.career.id,i);assert.equal(session.track.theme,CAREER_WORLDS[Math.floor(i/10)].id);keys.add(session.recordKey);goals.add(session.challenge.key);assert.match(session.recordKey,/career50/);}
 assert.equal(keys.size,80);assert.equal(goals.size,80);session.playgroundId='playroom';session.reset('playground');assert.ok(!keys.has(session.recordKey));assert.ok(!goals.has(session.challenge.key));session.mixCareer=null;session.mixCourse=0;session.reset('grandprix');assert.ok(!keys.has(session.recordKey));assert.ok(!goals.has(session.challenge.key));
});


test('all ordinary modes default to new worlds and explicit archive alone selects old roads',()=>{
 const s=new RaceSession();for(const mode of ['race','grandprix','time','local2','local3','elimination']){s.reset(mode);assert.equal(s.track.theme,'playroom');assert.equal(s.track.career.id,0);}
 s.careerIndex=43;s.reset('time');assert.equal(s.track.theme,'paddock');assert.equal(s.track.career.id,43);s.archiveMode=true;s.level=3;s.reset('race');assert.equal(s.track.career,null);assert.equal(s.track.theme,'coast');s.archiveMode=false;s.mixCourse=8;s.reset('grandprix');assert.equal(s.track.variant,8);assert.equal(s.track.career,null);s.mixCourse=null;s.reset('race');assert.equal(s.track.career.id,43);
});


test('an older club14 backup is restored only as Archive metadata, never over the new career wallet',()=>{
 const m=memory(),p=new Profile(m);p.data.credits=700;p.data.results[0]=3;p.save();m.setItem('slot08.before-club14',JSON.stringify({results:Array(100).fill(3),credits:9500,car:8}));const r=new Profile(m);assert.equal(r.hasCareerBackup,true);assert.equal(r.restoreCareerArchive(),true);assert.equal(r.data.careerRevision,50);assert.equal(r.data.results.length,80);assert.equal(r.data.results[0],3);assert.equal(r.data.credits,700);assert.equal(r.data.car,0);assert.equal(r.data.archive49.credits,9500);
});


test('automatic coach follows the first four career identities, with manual override and tutorial',()=>{
 const s=new RaceSession();
 for(const id of [0,3,4,10,56,79]){s.clubRound=id;s.reset('campaign');assert.equal(s.level,0);assert.equal(s.guidanceEnabled,id<4);}
 s.guidance='on';assert.equal(s.guidanceEnabled,true);s.guidance='off';assert.equal(s.guidanceEnabled,false);s.guidance='auto';s.beginTutorial();assert.equal(s.guidanceEnabled,true);
});

test('all80 campaign road banks remain restartable by the stock motor outside the powered loops',()=>{
 const s=new RaceSession();let steepest=0;
 for(let id=0;id<80;id++){
  s.clubRound=id;s.reset('campaign');const t=s.track,cfg=s.player.setup;
  for(let d=0;d<t.length;d+=.05)for(const lane of t.lanes){
   const p=t.pose(d,lane);if(p.loopMetric)continue;
   steepest=Math.max(steepest,Math.abs(p.pitch));
   // Conservative stall torque: omit the extra straight-line boost. A car
   // stopped by traffic must be able to restart on every normal uphill lane.
   const force=cfg.motorForce*1.8-cfg.rollingResistance-cfg.mass*cfg.gravity*Math.sin(p.pitch);
   assert.ok(force>.05,`course${id} lane${lane} at${d}: restart force${force}`);
  }
 }
 assert.ok(steepest<.85,`normal road pitch${steepest}`);
});
test('Anello di attracco56 finishes three laps with the original360s budget and lane requests',()=>{
 const s=new RaceSession();s.clubRound=56;s.reset('campaign');s.assisted=true;s.start();
 for(let i=0;i<120*(360+s.countdown)&&s.status!=='finished';i++)s.update(1/120,{throttle:1,switchLane:i%440===90});
 assert.equal(s.status,'finished');assert.equal(s.player.laps,3);assert.equal(s.player.crashes,0);
 const p=s.track.pose(71.06690185942557,3);assert.ok(p.pitch<.3,'former61-degree bank ramp is now below18degrees');
});
