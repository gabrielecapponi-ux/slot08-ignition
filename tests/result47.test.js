import test from 'node:test';
import {icon,starRow} from '../src/ui/icons.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {RaceSession} from '../src/game/session.js';
import {Profile} from '../src/game/profile.js';
import {HUD} from '../src/ui/hud.js';
import {LEVELS} from '../src/track/catalog.js';
import {MEETINGS,WORLDS,raceId,openWorld} from '../src/game/tour.js';
import {MEETINGS as ARCHIVE_MEETINGS} from '../src/game/legacy-tour49.js';
import {PLAYGROUNDS} from '../src/track/playgrounds.js';
import {careerName as courseName} from '../src/track/career50.js';
import {formatTime} from '../src/core/math.js';
import {nextCampaignRace} from '../src/game/tour.js';
import {bossGate,BOSS_ROUND,raceOpen} from '../src/game/arcade53.js';
import {CAPTAINS} from '../src/game/story53.js';
import * as events62 from '../src/game/events62.js';
const {placeLabel62}=events62;

const [main,html]=await Promise.all([
 readFile(new URL('../src/main.js',import.meta.url),'utf8'),
 readFile(new URL('../index.html',import.meta.url),'utf8')
]);
// Run the shipped handlers, not a second implementation of their branches.
// Boundaries deliberately fail loudly if main is reorganized; no browser/GPU
// or render loop is needed to exercise these menu/result transitions.
function sourceBetween(start,end){
 const a=main.indexOf(start),b=main.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,`source boundary missing: ${start}`);
 return main.slice(a,b);
}
function dom(){
 const nodes=new Map();
 const create=()=>{
  const attributes=new Map(),children=new Map(),classes=new Set();
  return {id:'',hidden:false,textContent:'',innerHTML:'',dataset:{},disabled:false,
   style:{setProperty(){}},parentElement:{classList:{toggle(){}}},
   classList:{toggle(key,on){on?classes.add(key):classes.delete(key);}},
   getAttribute:key=>attributes.get(key)??null,setAttribute:(key,value)=>attributes.set(key,String(value)),
   querySelector(selector){if(!children.has(selector))children.set(selector,create());return children.get(selector);},
   append(...added){this.textContent+=added.map(node=>node.textContent).join('');},
   after(node){nodes.set(node.id,node);}
  };
 };
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){const node=create();node.id=id;nodes.set(id,node);}
 return {nodes,hidden:false,modal:false,hasFocus:()=>true,
  getElementById:id=>nodes.get(id)??null,createElement:create,
  querySelector(){return this.modal?{}:null;},querySelectorAll:()=>[]};
}
function harness(){
 const document=dom(),profile=new Profile(null),session=new RaceSession();
 const context=vm.createContext({document,profile,session,LEVELS,MEETINGS,WORLDS,raceId,openWorld,ARCHIVE_MEETINGS,PLAYGROUNDS,formatTime,courseName,icon,starRow,
  $:id=>document.getElementById(id),preparing:false,menuCalls:0,starts:0,told:[],bossGate,BOSS_ROUND,placeLabel62,raceOpen,setTimeout:()=>0,clearTimeout(){},arcade:{result:()=>'',epilogue:async r=>{context.told.push(r);}},CAPTAINS,points:n=>String(n),worldProgress:()=>({stars:0,eligible:false}),nextCampaignRace,handlers:new Map(),on(node,type,callback){context.handlers.set(node.id+':'+type,callback);},
  input:{clear(){}},menu(){context.menuCalls++;},begin(){context.starts++;session.start();},
  SkillGames52:class{constructor(options){this.options=options;}},
  Journey:class{constructor(options){this.options=options;}hideHome(){}animate(){}}
 });
 vm.runInContext([
  sourceBetween('function firstRace(world){','function presentResult(){'),
  sourceBetween('function leaveSchool63(){',"on($('tutorial-skip')"),
  sourceBetween('function presentResult(){','function menu(){'),
  sourceBetween('let advance = null;','async function begin('),
  sourceBetween('function finish(tutorial){',"on($('level-list')"),
  sourceBetween('journey=new Journey(',"for(const kind of ['pointerdown','keydown'])"),
  sourceBetween("on($('next-level'),'click',","on($('retry-round')")
 ].join('\n'),context,{filename:'main.js (actual result/navigation handlers)'});
 return {document,profile,session,context,run:code=>vm.runInContext(code,context)};
}
function showCompletedGoal(h){
 const {session:s,profile}=h;
 s.status='finished';s.player.laps=3;s.player.finishedAt=20;s.elapsed=20;
 s.challenge.update({enabled:true,cleanLaps:1});s.reward=profile.complete(s);
 h.run('finish(false);presentResult();');
 const objective=h.document.getElementById('finish-objective');
 assert.equal(objective.hidden,false);assert.match(objective.textContent,/Prima conquista \+40 CR/);
 return objective;
}

test('a local result removes the preceding single-player objective even when no reward exists',()=>{
 const h=harness(),objective=showCompletedGoal(h);
 h.session.reset('local2');h.session.player.laps=3;h.session.player.finishedAt=30;h.session.status='finished';
 h.session.reward=h.profile.complete(h.session);assert.equal(h.session.reward,null);
 h.run('finish(false);presentResult();');
 assert.equal(objective.hidden,true);assert.equal(objective.textContent,'');
 assert.equal(h.document.getElementById('next-level').textContent,'Rivincita');
});

test('tutorial completion removes the preceding objective without invoking presentResult',()=>{
 const h=harness(),objective=showCompletedGoal(h);
 h.session.beginTutorial();h.session.status='tutorial-complete';h.run('finish(true);');
 assert.equal(objective.hidden,true);assert.equal(objective.textContent,'');
 assert.equal(h.document.getElementById('finish-kicker').textContent,'Scuola guida completata');
});

test('preparing another circuit cancels the previous Arcade briefing countdown',()=>{
 const h=harness();h.session.clubRound=0;h.session.reset('campaign');h.session.status='finished';
 h.run('startRound(1);');assert.equal(h.session.status,'ready');
 h.run('updateAdvance(0);');
 h.document.modal=true;h.run('updateAdvance(20);');
 assert.equal(h.context.starts,0,'opening Piste cannot launch behind its dialog');
 h.context.journey.options.choose('featured',52);h.document.modal=false;
 assert.equal(h.session.mode,'grandprix');assert.equal(h.session.track.career.id,52);assert.equal(h.session.track.theme,'orbital');
 for(let now=20;now<=30;now+=.25)h.context.updateAdvance(now);
 assert.equal(h.context.starts,0,'Prepara gara must leave the new circuit at its manual preparation screen');
 assert.equal(h.session.status,'ready');assert.equal(h.run('advance'),null);
});

test('the actual briefing timer still starts normally when no other circuit was selected',()=>{
 const h=harness();h.session.clubRound=0;h.session.reset('campaign');h.session.status='finished';
 h.run('startRound(1);');
 for(let now=0;now<=6;now+=.25)h.context.updateAdvance(now);
 assert.equal(h.context.starts,1);assert.equal(h.session.status,'countdown');
});

test('pause HUD reads the current goal and persistent claim, then hides it in an excluded mode',()=>{
 const document=dom(),profile=new Profile(null),session=new RaceSession(),previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:document});
 try{
  const hud=Object.assign(Object.create(HUD.prototype),{session,profile,last:0,cache:new Map(),plungers:[],panelWidths:new Map(),
   powerButtons:[],sliders:[],passAccent:{update(){}},input:{power:[1,1,1],states:Array.from({length:3},()=>({throttle:false,switchCount:0}))}});
  session.status='paused';hud.render(1);
  const objective=document.getElementById('pause-objective');
  assert.equal(objective.hidden,false);assert.match(objective.textContent,/0\/1/);assert.ok(objective.textContent.includes(session.challenge.hint));
  session.challenge.update({enabled:true,cleanLaps:1});hud.render(2);
  assert.match(objective.textContent,/1\/1.*Completa la gara per \+40 CR/);
  assert.equal(profile.hasChallenge(session.challenge.key),false,'HUD completion must not grant credits');
  profile.data.challengeClaims[session.challenge.key]=true;hud.render(3);assert.match(objective.textContent,/Già conquistato/);
  session.reset('local2');session.status='paused';hud.render(4);assert.equal(objective.hidden,true);
  session.reset('grandprix');session.status='paused';hud.render(5);
  assert.equal(objective.hidden,false);assert.match(objective.textContent,/0\/1.*Già conquistato/,'reset reads a fresh attempt and the existing circuit claim');
 }finally{if(previous)Object.defineProperty(globalThis,'document',previous);else delete globalThis.document;}
});

test('compact and local HUD keep the real repair countdown on the visible lane button through pause and restore normal controls',()=>{
 const document=dom(),profile=new Profile(null),session=new RaceSession(),previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:document});
 try{
  const hud=Object.assign(Object.create(HUD.prototype),{session,profile,last:0,cache:new Map(),plungers:[],panelWidths:new Map(),powerButtons:[],sliders:[],passAccent:{update(){}},input:{power:[1,1,1],states:Array.from({length:3},()=>({throttle:false,switchCount:0}))}});
  session.status='running';const car=session.player,lane=document.getElementById('lane'),caption=lane.querySelector(':scope > span');
  car.state='pit';car.pit.phase='entering';hud.render(1);assert.equal(caption.textContent,'INGRESSO · 0.0 s');assert.equal(lane.disabled,true);assert.equal(lane.getAttribute('data-pit-active'),'true');
  car.pit.phase='repairing';car.pit.remaining=4.8;hud.render(2);assert.equal(caption.textContent,'RIPARAZIONE · 4.8 s');assert.match(lane.getAttribute('aria-label'),/4\.8 secondi al rientro/);
  session.pause();session.update(2,{throttle:1});hud.render(3);assert.equal(caption.textContent,'RIPARAZIONE · 4.8 s');
  car.pit.phase='exiting';hud.render(4);assert.equal(caption.textContent,'RIENTRO · 4.8 s');assert.equal(lane.disabled,true);
  car.pit.phase='requested';car.pit.waiting=true;car.state='slotted';hud.render(4.5);assert.equal(caption.textContent,'ATTESA BOX');car.pit.waiting=false;car.pit.phase='none';car.state='slotted';hud.render(5);assert.match(caption.textContent,/SCAMBIO/);assert.equal(lane.disabled,false);assert.equal(lane.getAttribute('data-pit-active'),'false');
  session.reset('local2');session.status='running';for(const [i,pilot] of session.players.entries()){pilot.state='pit';pilot.pit.phase='repairing';pilot.pit.remaining=i?4.2:1.3;}
  hud.render(6);assert.equal(document.getElementById('lane').querySelector(':scope > span').textContent,'RIPARAZIONE · 1.3 s');assert.equal(document.getElementById('lane-2').querySelector(':scope > span').textContent,'RIPARAZIONE · 4.2 s');
 }finally{if(previous)Object.defineProperty(globalThis,'document',previous);else delete globalThis.document;}
});


test('free career continuation advances the new identity and stops at80 without returning to legacy LEVELS',()=>{
 const h=harness();h.session.mixCareer=39;h.session.reset('grandprix');h.session.status='finished';h.context.handlers.get('next-level:click')();assert.equal(h.session.careerIndex,40);assert.equal(h.session.mixCareer,40);assert.equal(h.session.level,0);h.session.reset('grandprix');assert.equal(h.session.track.theme,'paddock');assert.equal(h.session.track.career.id,40);
 h.session.mixCareer=79;h.session.reset('grandprix');h.session.status='finished';h.context.handlers.get('next-level:click')();assert.equal(h.session.careerIndex,79);
});
test('explicit Archive continuation keeps legacy IDs, while tutorial return starts the bedroom career',()=>{
 const h=harness();h.context.journey.options.choose('archive',4);h.session.status='finished';h.context.handlers.get('next-level:click')();assert.equal(h.session.mixCourse,5);assert.equal(h.session.level,ARCHIVE_MEETINGS[5].level);assert.equal(h.session.archiveMode,true);
 h.session.beginTutorial();h.session.status='tutorial-complete';h.context.handlers.get('next-level:click')();assert.equal(h.session.archiveMode,false);assert.equal(h.session.mixCourse,null);assert.equal(h.session.careerIndex,0);
 // Out of the driving school the first race of the story is already on the grid.
 assert.equal(h.session.mode,'campaign');assert.equal(h.session.meeting.world,0);assert.equal(h.session.clubRound,0);assert.equal(h.profile.data.tutorial,true);
 h.session.reset('race');assert.equal(h.session.track.theme,'playroom');
});

/** A finished story race: the player in the given place. */
function storyRace(h,id,place=1){
 h.session.clubRound=id;h.session.reset('campaign');const s=h.session;s.cars.forEach((c,i)=>{c.laps=3;c.finishedAt=20+i;});if(place>1)s.player.finishedAt=99;
 s.status='finished';s.elapsed=20;s.reward=h.profile.complete(s);h.run('finish(false);presentResult();');return s.reward;
}
test('after a part is won the main button still leads to the next race',()=>{
 const h=harness(),r=storyRace(h,1);assert.equal(r.arcade.prize.state,'won');assert.equal(h.run('advance'),null,'time to enjoy it');
 h.context.handlers.get('next-level:click')();assert.equal(h.session.status,'ready');assert.equal(h.session.clubRound,2);
});
test('after a captain is beaten the button tells the ending, then opens the next world',async()=>{
 const h=harness();for(let i=0;i<9;i++){h.profile.data.results[i]=3;h.profile.data.arcade53.scores[i]=1500;}
 const r=storyRace(h,9);assert.equal(r.arcade.bossWon,true);assert.equal(r.arcade.firstWin,true);h.run("onFinish62(session.reward)");
 h.context.handlers.get('next-level:click')();await new Promise(done=>setImmediate(done));
 assert.deepEqual(h.context.told,[r],'the last words are heard once');assert.equal(h.session.status,'ready');assert.equal(h.session.clubRound,10);
});
test('the race shown at home is the race that starts, and a closed one never does',()=>{
 const h=harness();for(let i=0;i<4;i++){h.profile.data.results[i]=3;h.profile.data.arcade53.scores[i]=2000;}
 assert.equal(bossGate(h.profile.data.results,h.profile.data.arcade53,0).open,true);
 h.context.journey.options.choose('round',4);assert.equal(h.session.clubRound,4);h.context.journey.options.choose('round',33);assert.equal(h.session.clubRound,4);
});
