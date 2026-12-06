import test from 'node:test';
import assert from 'node:assert/strict';
import {SoundEngine} from '../src/audio/sound.js';
import {SLOT_LAYERS, drivetrainTargets, slotTransients, conditionSound, waterContact} from '../src/audio/slot-voice.js';
import {RacingScore, raceSection, STEP} from '../src/audio/score.js';
// Verify graph control and scheduling without requiring a physical sound device.
class Param {constructor(v=0){this.value=v;} setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;} setValueAtTime(v){this.setTargetAtTime(v);} exponentialRampToValueAtTime(v){assert.ok(v>0);this.setTargetAtTime(v);} cancelScheduledValues(){} }
class Node {constructor(){for(const k of ['delayTime','gain','frequency','Q','pan','threshold','knee','ratio','attack','release','playbackRate'])this[k]=new Param();}connect(node){return node;}disconnect(){this.disconnected=true;}setPeriodicWave(wave){this.wave=wave;}start(){}stop(){this.stopped=true;} }
class Audio {constructor(){this.currentTime=0;this.sampleRate=8000;this.destination=new Node();this.state='suspended';this.nodes=[];} node(){const n=new Node();this.nodes.push(n);return n;}createGain(){return this.node();}createOscillator(){return this.node();}createBiquadFilter(){return this.node();}createDynamicsCompressor(){return this.node();}createDelay(){return this.node();}createStereoPanner(){return this.node();}createBufferSource(){return this.node();}createPeriodicWave(real,imag){return{real,imag};}createBuffer(channels,n,rate=this.sampleRate){const data=new Float32Array(n);return{duration:n/rate,length:n,sampleRate:rate,getChannelData:()=>data};}async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}}
function car(id='player'){return{id,ai:false,speed:2,throttle:1,skid:0,state:'slotted',finishedAt:null};}
test('default and restored legacy music settings cannot create a beat or idle sound; coach never schedules periodic chirps',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),player={...car(),speed:0,throttle:1,skid:.8,coach:{action:'brake'}},session={player,cars:[player],guidanceEnabled:true};
 try{
  assert.equal(sound.musicVolume,0);sound.setVolumes({music:1,effects:.75});await sound.prepare(session);await sound.toggle();const nodes=sound.context.nodes.length;
  for(let i=0;i<60*15;i++){sound.context.currentTime=i/60;sound.update(session,true);}
  assert.equal(sound.musicVolume,0);assert.equal(sound.music.gain.value,0);assert.equal(sound.score,undefined);
  assert.equal(sound.context.nodes.length,nodes,'no score, repeating warning tone or release impulses');
  for(const key of SLOT_LAYERS)assert.equal(sound.voices.get(player.id)[key].g.gain.value,0,`stalled ${key}`);
  assert.equal(sound.snapshot().transientVoices,0);
 }finally{sound.destroy();delete globalThis.window;}
});
test('loading prepares a silent reusable audio graph without resuming or enabling playback',async()=>{
 let resumes=0;
 class UnlockedAudio extends Audio{constructor(){super();this.state='running';}async resume(){resumes++;await super.resume();}}
 globalThis.window={AudioContext:UnlockedAudio};const sound=new SoundEngine(),cars=[car(),car('ai-1')],session={player:cars[0],cars};
 try{
  assert.equal(await sound.prepare(session),true);
  assert.equal(resumes,0);assert.equal(sound.enabled,false);assert.equal(sound.context.state,'suspended');
  assert.equal(sound.voices.size,2);
  for(const voice of sound.voices.values())for(const part of ['engine','sub','gear','rail','tyre','rubber','coast'])assert.equal(voice[part].g.gain.value,0);
  const count=sound.context.nodes.length;await sound.prepare(session);assert.equal(sound.context.nodes.length,count);
  assert.equal(await sound.toggle(),true);assert.equal(resumes,1);
  await sound.prepare(session);assert.equal(sound.context.state,'running');assert.equal(resumes,1);
  sound.destroy();assert.equal(await sound.prepare(session),false);
 }finally{sound.destroy();delete globalThis.window;}
});
test('audio is opt-in; engine, braking and skid layers follow actual state and silence on pause',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),c=car(),session={player:c,cars:[c],guidanceEnabled:false};assert.equal(sound.context,null);assert.equal(await sound.toggle(),true);sound.update(session,true);const voice=sound.voices.get('player'),pitch=voice.engine.o.frequency.value;assert.ok(voice.engine.g.gain.value>0);assert.equal(voice.coast.g.gain.value,0);
 c.speed=3;c.throttle=0;c.skid=.8;sound.context.currentTime+=.2;sound.update(session,true);assert.ok(voice.engine.o.frequency.value>pitch);assert.ok(voice.coast.g.gain.value>0);assert.ok(voice.tyre.g.gain.value>0);assert.ok(voice.rubber.g.gain.value>0);
 sound.update(session,false);for(const key of ['engine','sub','tyre','rubber','coast'])assert.equal(voice[key].g.gain.value,0);assert.equal(sound.music.gain.value,0);assert.equal(sound.score,undefined);
 sound.setVolumes({music:0,effects:.8});sound.update(session,true);assert.equal(sound.music.gain.value,0);assert.equal(sound.effects.gain.value,.8);assert.equal(await sound.toggle(),false);assert.equal(sound.context.state,'suspended');sound.destroy();assert.equal(sound.voices.size,0);delete globalThis.window;
});
test('removed rivals are silenced, sound volumes clamp and repeated score scheduling stays bounded',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine();await sound.toggle();const c=car(),other=car('p2');sound.update({player:c,cars:[c,other]},true);sound.update({player:c,cars:[c]},true);assert.equal(sound.voices.get('p2').engine.g.gain.value,0);sound.setVolumes({music:8,effects:-4});assert.equal(sound.musicVolume,0);assert.equal(sound.effectsVolume,0);
 const ctx=new Audio(),score=new RacingScore(ctx,new Node(),ctx.createBuffer(1,8000));score.update(true,.8);const count=ctx.nodes.length;for(let i=0;i<500;i++)score.update(true,.8);assert.equal(ctx.nodes.length,count,'same audio time cannot schedule repeated beats');ctx.currentTime=200;score.update(true,.8);assert.ok(ctx.nodes.length-count<30,'missed frames must not create a burst');score.update(false);assert.equal(score.running,false);sound.destroy();delete globalThis.window;
});

test('electric drivetrain is silent at rest; lifting changes the continuous coast layer without periodic transients', async () => {
  globalThis.window = {AudioContext:Audio};
  const sound = new SoundEngine();
  try {
    await sound.toggle();
    const player = {...car(), speed:0, throttle:0};
    const session = {player, cars:[player], mode:'time'};
    let releases = 0;
    sound.brushRelease = () => { releases++; };
    const tick = () => { sound.context.currentTime += .04; sound.update(session, true); };
    tick();
    const v = sound.voices.get(player.id);
    for (const layer of ['engine','sub','gear','rail']) assert.equal(v[layer].g.gain.value, 0);
    Object.assign(player, {speed:2, throttle:1}); tick();
    assert.ok(v.gear.g.gain.value > 0 && v.rail.g.gain.value > 0);
    const pitch = v.gear.o.frequency.value;
    Object.assign(player, {speed:1.98, throttle:.25, pose:{tunnel:{id:0}}}); tick();
    assert.ok(v.tunnel.gain.value > 0);
    Object.assign(player, {speed:1.95, throttle:.17, pose:{tunnel:null}}); tick();
    assert.equal(v.tunnel.gain.value, 0);
    Object.assign(player, {speed:1.9, throttle:.1}); tick(); tick();
    assert.equal(releases, 0);
    assert.ok(v.coast.g.gain.value > 0 && v.gear.o.frequency.value < pitch);
    sound.update(session, false);
    for (const layer of ['engine','sub','gear','rail','coast','tyre','rubber']) assert.equal(v[layer].g.gain.value, 0);
  } finally { sound.destroy(); delete globalThis.window; }
});

test('duel has a stable distance window; final lap and recovery override it', () => {
  const player = {...car(),distance:10,laps:0}, rival = {...car('ai-1'),distance:11,laps:0};
  const session = {cars:[player,rival], mode:'race',elapsed:5};
  assert.equal(raceSection(session, player, 'groove'), 'duel');
  rival.distance=12.1;
  assert.equal(raceSection(session, player, 'duel'), 'duel');
  assert.equal(raceSection(session, player, 'groove'), 'groove');
  rival.distance=12.5;
  assert.equal(raceSection(session, player, 'duel'), 'groove');
  player.laps=2;
  assert.equal(raceSection(session, player, 'duel'), 'final');
  session.mode='time';
  assert.equal(raceSection(session, player, 'final'), 'groove');
  player.state='derailed';
  assert.equal(raceSection(session, player, 'groove'), 'recovery');
});

test('soundtrack changes arrangement on a bar boundary and keeps the beat clock', () => {
  const ctx = new Audio(), score = new RacingScore(ctx,new Node(),ctx.createBuffer(1,8000));
  const tones = [], hits = [];
  score.tone = (...args) => tones.push(args);
  score.percussion = (...args) => hits.push(args);
  score.update(true,.8,'groove');
  for(let step=1;step<16;step++){ctx.currentTime=step*STEP;score.update(true,.8,'duel');}
  assert.equal(score.section,'groove');
  for(let step=16;step<32;step++){ctx.currentTime=step*STEP;score.update(true,.8,'duel');}
  assert.equal(score.section,'duel');
  assert.ok(tones.some(([pitch])=>pitch===185));
  for(let step=32;step<48;step++){ctx.currentTime=step*STEP;score.update(true,.8,'final');}
  assert.equal(hits.filter(hit=>hit[3]===4800).length,4);
  assert.equal(score.step,48);
});


test('slot motor follows wheel and pinion orders with bounded sample-rate-safe targets and a different brushless contact',()=>{
 const car={speed:3,throttle:.75,skid:.4,chassis:2,upgrades:{motor:0,gearing:0}};
 const scratch={};assert.equal(drivetrainTargets(car,0,1,1,scratch),scratch);
 assert.ok(scratch.rpm>7500&&scratch.rpm<10000);
 assert.equal(scratch.meshHz/scratch.shaftHz,9);
 assert.ok(scratch.tyreGain<scratch.rubberGain/5,'friction must be predominantly noise, not a pure racing tyre squeal');
 const stockBrush=scratch.brushGain;car.upgrades.motor=30;drivetrainTargets(car,0,1,1,scratch);
 assert.equal(scratch.brushless,true);assert.ok(scratch.brushGain<stockBrush*.2);
 for(const rate of [8000,22050,44100,48000,96000])for(const speed of [0,.03,3,7,30]){
  car.speed=speed;drivetrainTargets(car,7,.2,1.05,scratch,rate);
  for(const key of ['shaftHz','meshHz','motorCutoff','airCutoff','tyreHz'])assert.ok(scratch[key]>=0&&scratch[key]<rate/2,`${key} below Nyquist at ${rate}`);
 }
 car.speed=0;car.throttle=0;car.skid=0;drivetrainTargets(car,0,1,1,scratch);
 for(const key of ['motorGain','rotorGain','gearGain','brushGain','tyreGain','rubberGain'])assert.equal(scratch[key],0);
});

test('lifting repeatedly uses the prepared contact graph; collisions have bounded polyphony and share PCM',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),player=car(),session={player,cars:[player],mode:'time'};
 try{
  sound.setVolumes({music:0});await sound.prepare(session);await sound.toggle();
  const count=sound.context.nodes.length;
  for(let i=0;i<600;i++){sound.context.currentTime=i/60;player.throttle=i%12<6?1:0;player.speed=i%12<6?2:1.9;sound.update(session,true);}
  assert.equal(sound.context.nodes.length,count,'continuous driving and brush releases create zero native nodes');
  const buffers=new Set(Object.values(sound.transients));
  for(let i=0;i<50;i++)sound.impact(1,{pan:i%2?-.8:.8,material:i%2?'rail':'plastic'});
  assert.equal(sound.snapshot().transientVoices,4);
  assert.ok(sound.transientPool.every(slot=>buffers.has(slot.source.buffer)));
  assert.equal(sound.context.nodes.length-count,50,'one small single-use source per impact, no new filters, panners or buffers');
  sound.update(session,false);
  for(const slot of sound.transientPool)assert.equal(slot.gain.gain.value,0);
  for(const v of sound.voices.values())for(const part of SLOT_LAYERS)assert.equal(v[part].g.gain.value,0);
 }finally{sound.destroy();delete globalThis.window;}
});

test('new race preparation retires disconnected voices, while same identities reuse every source',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine();
 try{
  await sound.prepare({cars:[car('old')]});const retired=sound.voices.get('old'),oldNodes=retired.nodes;
  await sound.prepare({cars:[car('new')]});assert.equal(sound.voices.size,1);assert.equal(sound.voices.has('old'),false);
  assert.ok(oldNodes.every(node=>node.disconnected));assert.ok(oldNodes.filter(node=>node.buffer||node.wave).every(node=>node.stopped));
  const count=sound.context.nodes.length;await sound.prepare({cars:[car('new')]});assert.equal(sound.context.nodes.length,count);
 }finally{sound.destroy();delete globalThis.window;}
});

test('wet rolling is suppressed under the actual roof; outside rain remains quieter and filtered; stereo follows position',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),player={...car(),pose:{x:0,y:0,angle:0}},ai={...car('ai'),ai:true,pose:{x:0,y:1}},session={player,cars:[player,ai],track:{weather:'rain',length:30,conditions:[]},mode:'time'};
 try{
  sound.setVolumes({music:0});await sound.toggle();sound.update(session,true);
  assert.ok(sound.rain.g.gain.value>0);assert.ok(sound.voices.get('ai').pan.pan.value>0);
  const railWet=sound.voices.get('player').rail.g.gain.value,rainOutside=sound.rain.g.gain.value,cutoffOutside=sound.rain.f.frequency.value;
  player.pose.tunnel={id:1};ai.pose.y=-1;sound.context.currentTime+=.02;sound.update(session,true);
  assert.ok(sound.rain.g.gain.value>0&&sound.rain.g.gain.value<rainOutside*.4);assert.ok(sound.rain.f.frequency.value<cutoffOutside*.3);assert.ok(sound.voices.get('player').tunnel.gain.value>0);assert.ok(sound.voices.get('player').rail.g.gain.value<railWet);assert.ok(sound.voices.get('ai').pan.pan.value<0);
  assert.equal(conditionSound(session.track,player),'');
  sound.update(session,false);assert.equal(sound.rain.g.gain.value,0);
 }finally{sound.destroy();delete globalThis.window;}
});

test('original impact buffers are finite, short and contain audible shell modes rather than low sub rumbles',()=>{
 const context=new Audio();context.sampleRate=48000;const bank=slotTransients(context);
 for(const [kind,buffer] of Object.entries(bank)){
  const data=buffer.getChannelData(0);assert.ok(buffer.duration<=.24);
  let peak=0,sum=0,energy=0;for(const value of data){assert.ok(Number.isFinite(value));peak=Math.max(peak,Math.abs(value));sum+=value;energy+=value*value;}
  assert.ok(peak>.7&&peak<.82);assert.ok(Math.abs(sum/data.length)<.0001);assert.ok(energy>1);
  assert.ok(Math.abs(data.at(-1))<.0001,'no hard final cut');
  // Direct DFT projection around the material resonance versus sub frequencies.
  const projection=f=>{let re=0,im=0;for(let i=0;i<data.length;i++){const a=2*Math.PI*f*i/48000;re+=data[i]*Math.cos(a);im+=data[i]*Math.sin(a);}return re*re+im*im;};
  const mode=kind==='plastic'?670:kind==='rail'?1260:kind==='earth'?380:kind==='rubber'?260:870;
  assert.ok(projection(mode)>projection(65)*10,`${kind} has shell/guide energy well above sub bass`);
 }
});


test('collision audio follows actual contact serials, not airborne derailment, and never replays on resume or restore',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),player=car(),session={player,cars:[player],mode:'time'};
 try{
  sound.setVolumes({music:0});await sound.prepare(session);await sound.toggle();const hits=[],clicks=[];
  sound.impact=(...args)=>hits.push(args);sound.transient=(...args)=>clicks.push(args);
  const tick=(active=true)=>{sound.context.currentTime+=.02;sound.update(session,active);};
  tick();player.state='derailed';player.crash={contacts:0,x:0,y:0,z:.6};tick();
  assert.equal(hits.length,0);assert.equal(clicks.length,1);assert.equal(clicks[0][0],'switch');assert.ok(clicks[0][1]<=.18);
  tick();assert.equal(hits.length,0);
  player.crash.contacts=1;player.crash.lastContact={serial:1,speed:1.6,material:'metal',part:'underbody'};tick();
  assert.equal(hits.length,1);assert.equal(hits[0][1].material,'metal');assert.equal(hits[0][1].part,'underbody');assert.ok(hits[0][0]>.3&&hits[0][0]<.7);
  tick();assert.equal(hits.length,1,'unchanged contact cannot retrigger');
  tick(false);player.crash.contacts=2;player.crash.lastContact={serial:2,speed:2,material:'road',part:'rubber'};tick(false);tick();assert.equal(hits.length,1,'paused contacts cannot replay');
  player.crash.contacts=3;player.crash.lastContact.serial=3;tick();assert.equal(hits.length,2,'a fresh active bounce does sound');
  player.crash={contacts:9,lastContact:{serial:9,speed:2,material:'earth',part:'body'}};await sound.prepare(session);tick();assert.equal(hits.length,2,'loading a saved crash consumes old contacts');
  player.crash.contacts=10;player.crash.lastContact.serial=10;sound.context.currentTime+=2;tick();assert.equal(hits.length,2,'a long interruption consumes missed contacts');
 }finally{sound.destroy();delete globalThis.window;}
});


test('wet rolling follows real rain film and depth rather than the weather flag',()=>{
 let film=0,depth=0;const track={length:30,weather:'rain',conditions:[],rainWater:{wetnessAt:()=>film,depthAt:()=>depth}},player={lane:1,distance:5,pose:{tunnel:null}};
 assert.equal(waterContact(track,player),0);assert.equal(conditionSound(track,player),'');
 film=.2;assert.equal(conditionSound(track,player),'damp');const first=waterContact(track,player);assert.ok(first>0&&first<.2);
 film=.9;depth=2;assert.ok(waterContact(track,player)>first);assert.equal(conditionSound(track,player),'water');
 player.pose.tunnel={id:1};assert.equal(waterContact(track,player),0);assert.equal(conditionSound(track,player),'');
});

test('muting consumes collision playheads and release envelopes so unmute cannot replay them',async()=>{
 globalThis.window={AudioContext:Audio};const sound=new SoundEngine(),player=car(),session={player,cars:[player],mode:'time'};
 try{
  sound.setVolumes({music:0});await sound.prepare(session);await sound.toggle();sound.update(session,true);
  sound.impact(1);const sources=sound.transientPool.map(slot=>slot.source).filter(Boolean),voice=sound.voices.get(player.id);
  voice.release.g.gain.value=.1;voice.releaseArmed=true;
  assert.equal(await sound.toggle(),false);assert.equal(sound.context.state,'suspended');
  assert.ok(sources.every(source=>source.stopped&&source.disconnected));assert.equal(sound.snapshot().transientVoices,0);assert.equal(voice.release.g.gain.value,0);assert.equal(voice.releaseArmed,false);
  const count=sound.context.nodes.length;assert.equal(await sound.toggle(),true);player.throttle=0;sound.update(session,true);
  assert.equal(sound.context.nodes.length,count);assert.equal(sound.snapshot().transientVoices,0);assert.equal(voice.release.g.gain.value,0);
 }finally{sound.destroy();delete globalThis.window;}
});
