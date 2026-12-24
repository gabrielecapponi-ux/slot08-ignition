const LOOPS=['motore-basso','motore-medio','motore-alto','stridio','rotolamento','folla'];
const SHOTS=['sgommata','urto-leggero','urto-forte','urto-enorme','ribaltamento','raschio','turbo','esplosione','folla-ooh','vento'];
const MUSIC=['musica-gara','musica-boss','musica-menu'];
export const MIX54=Object.freeze({loops:LOOPS,shots:SHOTS,music:MUSIC,gears:5,topSpeed:6.2,rivals:3,shotVoices:12});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
export const sampleURL=name=>new URL('../../assets/audio54/'+name+'.mp3?v=56.0.0',import.meta.url).href;
/** Speed to revs through five gears: each change drops the pitch and climbs again. */
export function gearbox(speed,out={}){
 const t=clamp(speed/MIX54.topSpeed)*MIX54.gears,gear=Math.min(MIX54.gears-1,Math.floor(t)),within=clamp(t-gear);
 out.gear=gear;out.rpm=gear===0?.14+.76*within:.46+.05*gear+(.50-.05*gear)*within;return out;
}
/** Which recording speaks for a crash: the harder the hit, the bigger the sound. */
export const crashSample=force=>force>2.6?'urto-enorme':force>1.25?'urto-forte':'urto-leggero';
/** Crossfade the end into the start, so that a compressed file loops cleanly. */
export function seamless(context,buffer,fade=.35){
 const rate=buffer.sampleRate,skip=Math.floor(rate*.06),f=Math.floor(rate*fade),n=buffer.length-skip*2-f;if(n<=f)return buffer;
 const out=context.createBuffer(buffer.numberOfChannels,n,rate);
 for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c),b=out.getChannelData(c);for(let i=0;i<n;i++)b[i]=a[skip+i];for(let i=0;i<f;i++){const k=i/f;b[i]=a[skip+i]*Math.sin(k*Math.PI/2)+a[skip+n+i]*Math.cos(k*Math.PI/2);}}
 return out;
}
/** Recorded layer above the synthetic motor. If a file cannot be read, the
 * synthesised sound of the previous versions simply stays in charge. */
export class RaceMix54{
 constructor(sound,{fetcher=(...a)=>fetch(...a)}={}){this.sound=sound;this.fetcher=fetcher;this.buffers={};this.music=.55;this.ready=false;this.rpm={};this.drive=0;this.shots=[];this.seen=new Map();this.duck=0;}
 load(){
  return this.request??=(async()=>{
   const c=this.sound.context;if(!c?.decodeAudioData)return false;
   const get=async name=>{const r=await this.fetcher(sampleURL(name));if(!r.ok)throw new Error(name);return c.decodeAudioData(await r.arrayBuffer());};
   const settle=async names=>{const all=await Promise.allSettled(names.map(async n=>{this.buffers[n]=await get(n);}));return all.every(r=>r.status==='fulfilled');};
   if(!await settle([...LOOPS,...SHOTS])||this.sound.disposed)return false;
   for(const n of LOOPS)this.buffers[n]=seamless(c,this.buffers[n]);
   this.build();this.ready=true;this.sound.synth=.30;void settle(MUSIC);return true;
  })().catch(()=>false);
 }
 build(){
  const c=this.sound.context;this.out=c.createGain();this.out.gain.value=.72;
  // A pile-up may stack a dozen recordings: the limiter keeps the race readable.
  this.limit=c.createDynamicsCompressor();this.limit.threshold.value=-16;this.limit.knee.value=8;this.limit.ratio.value=9;this.limit.attack.value=.004;this.limit.release.value=.18;this.out.connect(this.limit).connect(this.sound.effects);
  this.tune=c.createGain();this.tune.gain.value=0;this.tone=c.createBiquadFilter();this.tone.type='lowpass';this.tone.frequency.value=16000;this.tune.connect(this.tone).connect(this.sound.master);
  const loop=(name,offset=0)=>{const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();s.buffer=this.buffers[name];s.loop=true;g.gain.value=0;s.connect(g).connect(p).connect(this.out);s.start(0,offset%s.buffer.duration);return{s,g:g.gain,r:s.playbackRate,p:p.pan};};
  this.engine=['motore-basso','motore-medio','motore-alto'].map(n=>loop(n));this.skid=loop('stridio');this.roll=loop('rotolamento');this.crowd=loop('folla');
  this.others=Array.from({length:MIX54.rivals},(_,i)=>({engine:loop('motore-medio',i*1.7),skid:loop('stridio',i*1.3+.6)}));
 }
 /** The same target is not sent twice: thirty automations a frame cost a phone its battery. */
 set(param,value,tau=.05){
  const sent=this.sent??=new WeakMap(),old=sent.get(param);if(old!==undefined&&Math.abs(old-value)<=Math.max(1e-4,Math.abs(value)*.002))return;
  sent.set(param,value);param.setTargetAtTime(value,this.sound.context.currentTime,tau);
 }
 place(session,point){
  const hero=session.player,l=hero.crash??hero.pose;if(!l||!point)return{near:1,pan:0};
  const dx=point.x-l.x,dy=point.y-l.y,d=Math.hypot(dx,dy,(point.z??0)-(l.z??0)),h=l.angle??0;
  return{near:1/(1+(d/2.6)**1.7),pan:clamp((dy*Math.cos(h)-dx*Math.sin(h))/Math.max(.5,d)*.85,-1,1),d};
 }
 shot(name,volume=1,{pan=0,rate=1,delay=0}={}){
  const s=this.sound,c=s.context,buffer=this.buffers[name];if(!this.ready||!s.enabled||!buffer||volume<.02)return false;
  const now=c.currentTime+delay;this.shots=this.shots.filter(v=>v.until>c.currentTime);
  if(this.shots.length>=MIX54.shotVoices){const weak=this.shots.reduce((a,b)=>a.volume<b.volume?a:b);if(weak.volume>=volume)return false;try{weak.source.stop();}catch{}this.shots.splice(this.shots.indexOf(weak),1);}
  const source=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();source.buffer=buffer;source.playbackRate.value=rate;g.gain.value=volume;p.pan.value=pan;source.connect(g).connect(p).connect(this.out);source.start(now);
  source.onended=()=>{source.disconnect();g.disconnect();p.disconnect();};this.shots.push({source,volume,until:now+buffer.duration/rate});return true;
 }
 event(e,session){
  if(!this.ready||!session)return;const hero=session.player,mine=e.car===hero||e.other===hero,at=point=>this.place(session,point);
  const vary=()=>.92+Math.random()*.16;
  if(e.type==='launch'||e.type==='sling')this.shot('sgommata',.9,{rate:vary()});
  if(e.type==='contact'){const p=at(e.car.pose);this.shot(e.speed>1.4?'urto-forte':'urto-leggero',(mine?.9:.6)*p.near*(.35+.4*Math.min(1.5,e.speed)),{pan:p.pan,rate:vary()});}
  if(e.type==='obstacle-contact'||e.type==='chaos-hit'){const p=at(e.position??e.car.pose);this.shot('urto-forte',p.near,{pan:p.pan,rate:vary()});}
  if(e.type==='derail'){const p=at(e.car.crash??e.car.pose);if(mine){this.shot('sgommata',.8,{rate:.86});this.shot('ribaltamento',.75,{delay:.12});this.shot('folla-ooh',.55,{delay:.15});this.duck=1;}else this.shot('ribaltamento',.7*p.near,{pan:p.pan,rate:vary()});}
  if(e.type==='thud'){const p=at(e);this.shot('urto-leggero',.8*p.near,{pan:p.pan,rate:.7+Math.random()*.2});}
  if(e.type==='takedown'){this.shot('esplosione',.6);this.shot('folla-ooh',.75,{delay:.2});}
  if(e.type==='power'){const p=at(e.car.pose),own=e.car===hero;if(e.kind==='turbo')this.shot('turbo',own?.95:.5*p.near,{pan:p.pan});else this.shot('vento',own?.8:.4*p.near,{pan:p.pan,rate:e.kind==='onda'?.7:1.25});}
  if(e.type==='chaos'){if(e.phase==='warning')this.shot('vento',.8,{rate:.55});else if(e.phase==='start'){if(e.kind==='scossa')this.shot('turbo',.9,{rate:.8});if(e.kind==='blackout'||e.kind==='olio')this.shot('esplosione',.7,{rate:e.kind==='olio'?1.2:.6});if(e.kind==='biglia')this.shot('ribaltamento',.8,{rate:.6});}}
  if(e.type==='skill'&&e.kind==='pass')this.shot('vento',.6,{rate:vary()});
  if(e.type==='finish'){this.shot('folla-ooh',.9);}
 }
 play(name){
  const c=this.sound.context;if(this.current===name)return;if(name&&!this.buffers[name])return;
  if(this.track){const {source,gain}=this.track;gain.gain.setTargetAtTime(0,c.currentTime,.35);source.stop(c.currentTime+2);}
  this.current=name;this.track=null;if(!name)return;
  const source=c.createBufferSource(),gain=c.createGain();source.buffer=this.buffers[name];source.loop=true;gain.gain.value=0;source.connect(gain).connect(this.tune);source.start();gain.gain.setTargetAtTime(1,c.currentTime,.4);source.onended=()=>{source.disconnect();gain.disconnect();};this.track={source,gain};
 }
 update(session,active,dt=1/60){
  if(!this.ready||!this.sound.enabled)return;
  const hero=session.player,racing=['running','countdown','paused'].includes(session.status);
  this.play(racing?(session.boss?'musica-boss':'musica-gara'):'musica-menu');
  this.duck=Math.max(0,this.duck-dt*.55);const paused=session.status==='paused',last=session.status==='running'&&hero.laps>=2;
  this.set(this.tune.gain,this.film?0:this.music*(paused?.35:1)*(1-.6*this.duck)*(racing?.62:.5),.12);
  this.set(this.tone.frequency,this.duck>.35||paused?700:session.chaos?.dark>.5?1300:16000,.12);
  if(this.track)this.set(this.track.source.playbackRate,last?1.045:1,.6);
  const on=active&&hero.state==='slotted'&&hero.finishedAt==null,armed=session.status==='countdown',gas=armed?this.pedal??0:clamp(hero.throttle);
  gearbox(hero.speed,this.rpm);const wheelspin=hero.speed<1.6?gas*.34*(1-hero.speed/1.6):0;
  let target=on?clamp(this.rpm.rpm*(.80+.20*gas)+wheelspin+(hero.boost>0?.12:0)):armed?.12+.62*gas:0;
  this.drive+=(target-this.drive)*Math.min(1,dt*(target>this.drive?9:14));
  if(on&&this.gear!==undefined&&this.rpm.gear>this.gear&&gas>.5)this.shot('vento',.16,{rate:2.1});this.gear=on?this.rpm.gear:undefined;
  const r=this.drive,level=(on||armed)?.34+.42*gas:0,mix=[clamp(1-r/.42),clamp(1-Math.abs(r-.5)/.36),clamp((r-.55)/.35)];
  this.engine.forEach((v,i)=>{this.set(v.g,level*mix[i]*[.95,.80,.72][i],.03);this.set(v.r,[.72+1.25*r,.60+.86*r,.52+.62*r][i],.03);});
  const slide=on?clamp((Math.abs(hero.driftAngle||0)-.05)/.36):0;this.set(this.skid.g,slide**.8*.40,.045);this.set(this.skid.r,.86+.22*slide+hero.speed*.015,.06);
  this.set(this.roll.g,on?clamp(hero.speed/5)**1.3*.34:0,.08);this.set(this.roll.r,.65+hero.speed*.13,.1);
  this.set(this.crowd.g,racing&&!paused?.10+(last?.07:0):0,.5);
  const rivals=session.cars.filter(c=>c!==hero&&c.state==='slotted'&&c.finishedAt==null&&c.pose).map(car=>({car,...this.place(session,car.pose)})).sort((a,b)=>a.d-b.d);
  this.others.forEach((v,i)=>{const o=active?rivals[i]:null;if(!o){this.set(v.engine.g,0);this.set(v.skid.g,0);return;}
   const before=this.seen.get(i),radial=before?.car===o.car&&dt>0?clamp((o.d-before.d)/dt,-9,9):0;this.seen.set(i,o);
   this.set(v.engine.g,.40*o.near,.06);this.set(v.engine.r,(.58+.9*gearbox(o.car.speed).rpm)*(1-radial*.022)*(1+(i-1)*.035),.05);this.set(v.engine.p,o.pan,.05);
   this.set(v.skid.g,.40*o.near*clamp((Math.abs(o.car.driftAngle||0)-.08)/.4),.05);this.set(v.skid.r,.94+i*.05,.1);this.set(v.skid.p,o.pan,.05);});
  // Every new blow of a tumbling body has its own weight and place.
  for(const car of session.cars){const n=car.crash?.contacts??0,key=car.id,old=this.seen.get(key)??0;if(n>old){const hit=car.crash.lastContact,p=this.place(session,car.crash),force=hit?.speed??1;this.shot(crashSample(force),(car===hero?1:.85)*p.near*clamp(.25+force*.3),{pan:p.pan,rate:.9+Math.random()*.2});if(hit?.material==='rail'||hit?.material==='metal')this.shot('raschio',.55*p.near,{pan:p.pan});}this.seen.set(key,n);}
 }
}
