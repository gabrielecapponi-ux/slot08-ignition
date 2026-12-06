import { RacingScore, raceSection } from './score.js';
import { SLOT_LAYERS, drivetrainTargets, slotWaves, seededNoise, slotTransients, conditionSound, waterContact } from './slot-voice.js';
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const targets=new WeakMap();
function smooth(param,value,time,tau=.055){
 if(targets.get(param)===value)return;
 targets.set(param,value);param.setTargetAtTime(value,time,tau);
}
/** Opt-in local synthesis. Separate motor, tyre and coast layers are driven by
 * actual physics. The score ducks under skids; music and effects have own buses. */
export class SoundEngine {
  constructor(){this.enabled=false;this.context=null;this.voices=new Map();this.section='groove';this.musicVolume=.45;this.effectsVolume=.75;this.lastCue=-10;this.active=false;this.disposed=false;this.preparation=null;this.frame=0;this.singleCar=[];this.voiceOutputs=new WeakMap();this.transientPool=[];}
  init(){
    if(this.disposed)return false;
    const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return false;
    const c=this.context=new Context({latencyHint:'interactive'});this.master=c.createGain();this.master.gain.value=.75;
    const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=6;limiter.attack.value=.004;limiter.release.value=.15;
    this.master.connect(limiter).connect(c.destination);
    this.effects=c.createGain();this.effects.gain.value=this.effectsVolume;this.effects.connect(this.master);
    this.music=c.createGain();this.music.gain.value=0;this.music.connect(this.master);
    this.noise=seededNoise(c);this.waves=slotWaves(c);this.transients=slotTransients(c);
    // Shared, short PCM buffers are built once behind the loader. Only a native
    // single-use BufferSource is needed per collision; wet/dry buses persist.
    for(let i=0;i<4;i++){
      const pan=c.createStereoPanner(),gain=c.createGain();gain.gain.value=0;
      gain.connect(pan).connect(this.effects);this.transientPool.push({pan,gain,source:null,until:0,weight:0});
    }
    this.rain={o:c.createBufferSource(),f:c.createBiquadFilter(),g:c.createGain()};
    this.rain.o.buffer=this.noise;this.rain.o.loop=true;this.rain.f.type='lowpass';this.rain.f.frequency.value=6200;this.rain.f.Q.value=.5;this.rain.g.gain.value=0;
    this.rain.o.connect(this.rain.f).connect(this.rain.g).connect(this.effects);this.rain.o.start(0,.71);
    this.score=new RacingScore(c,this.music,this.noise);return true;
  }
  prepare(session){
    if(this.preparation)return this.preparation;
    const task=(async()=>{
      try{
        if(this.disposed)return false;
        if(!this.context){
          if(!this.init())return false;
          // Device initialization can block even before creating any voices.
          // Pay that cost behind the loader; only toggle() may resume playback.
          if(this.context.state!=='suspended')await this.context.suspend();
        }
        if(this.disposed||this.context.state==='closed')return false;
        const cars=session.cars??[session];
        // Retire old race identities only while preparing, never in the frame loop.
        for(const [id,voice] of this.voices)if(!cars.some(car=>car.id===id)){this.disposeVoice(voice);this.voices.delete(id);}
        for(const car of cars){const v=this.voice(car.id,0);v.crashRef=car.crash;v.contacts=car.crash?.contacts||0;v.eventTime=null;}
        return true;
      }catch{return false;}
    })();
    this.preparation=task;
    void task.then(()=>{if(this.preparation===task)this.preparation=null;});
    return task;
  }
  async toggle(){
    try{
      if(this.preparation)await this.preparation;if(!this.context&&!this.init())return false;
      if(this.enabled){
        const now=this.context.currentTime;
        // Suspending freezes source playheads. Consume one-shots now so old
        // collisions and brush releases cannot resume on the next gesture.
        for(const slot of this.transientPool){
          if(slot.source){try{slot.source.stop(now);}catch{}slot.source.disconnect();slot.source=null;}
          slot.until=now;slot.weight=0;slot.gain.gain.cancelScheduledValues(now);slot.gain.gain.setValueAtTime(0,now);
        }
        for(const voice of this.voices.values()){
          voice.release.g.gain.cancelScheduledValues(now);voice.release.g.gain.setValueAtTime(0,now);voice.releaseArmed=false;
        }
        this.active=false;this.enabled=false;await this.context.suspend();
      }else{await this.context.resume();this.enabled=this.context.state==='running';}
    }catch{this.enabled=false;}return this.enabled;
  }
  setVolumes({music=this.musicVolume,effects=this.effectsVolume}={}){this.musicVolume=clamp(music);this.effectsVolume=clamp(effects);}
  voice(id,pan){
    if(this.voices.has(id))return this.voices.get(id);
    const c=this.context,out=c.createStereoPanner(),air=c.createBiquadFilter(),nodes=[out,air];
    out.pan.value=pan;out.connect(this.effects);air.type='lowpass';air.frequency.value=8300;air.Q.value=.5;air.connect(out);
    const reflection=c.createDelay(.1),tone=c.createBiquadFilter(),tunnel=c.createGain();
    reflection.delayTime.value=.036;tone.type='lowpass';tone.frequency.value=2300;tone.Q.value=.5;tunnel.gain.value=0;
    out.connect(reflection).connect(tone).connect(tunnel).connect(this.effects);nodes.push(reflection,tone,tunnel);
    const oscillator=(type,filterType,frequency)=>{
      const o=c.createOscillator(),f=filterType?c.createBiquadFilter():null,g=c.createGain();
      if(type==='winding'||type==='mesh')o.setPeriodicWave(this.waves[type]);else o.type=type;
      g.gain.value=0;
      if(f){f.type=filterType;f.frequency.value=frequency;f.Q.value=.65;o.connect(f).connect(g);nodes.push(f);}else o.connect(g);
      g.connect(air);o.start();nodes.push(o,g);return{o,f,g};
    };
    const offset=(this.voices.size*.173)%2,contact=c.createBufferSource();
    contact.buffer=this.noise;contact.loop=true;contact.start(0,offset);nodes.push(contact);
    // One decorrelated noise transport per vehicle feeds its filtered contacts.
    const noise=(frequency,q)=>{
      const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=frequency;f.Q.value=q;g.gain.value=0;
      contact.connect(f).connect(g).connect(air);nodes.push(f,g);return{o:contact,f,g};
    };
    const v={engine:oscillator('winding','lowpass',3600),sub:oscillator('sine',null,900),gear:oscillator('mesh','bandpass',1900),rail:noise(1400,.65),tyre:oscillator('sine',null,1900),rubber:noise(2600,.55),coast:noise(1500,1.3),brush:noise(3300,.7),pan:out,air,tunnel,nodes,drive:{},seen:0,releaseArmed:false,previousSpeed:0,previousDistance:0,updatedAt:null,eventTime:null,crashRef:null,contacts:0,wasState:'slotted'};
    // Use the already running contact-noise source for throttle release.
    v.release={f:c.createBiquadFilter(),g:c.createGain()};v.release.f.type='bandpass';v.release.f.Q.value=1.6;v.release.g.gain.value=0;
    v.coast.o.connect(v.release.f).connect(v.release.g).connect(air);nodes.push(v.release.f,v.release.g);
    this.voices.set(id,v);this.voiceOutputs.set(out,v);return v;
  }
  disposeVoice(voice){
    for(const node of voice.nodes){if(typeof node.stop==='function')try{node.stop();}catch{}node.disconnect();}
    this.voiceOutputs.delete(voice.pan);
  }
  silenceRelease(voice,now){
    voice.release.g.gain.cancelScheduledValues(now);voice.release.g.gain.setTargetAtTime(0,now,.008);
    voice.releaseArmed=false;
  }
  update(session,active){
    if(!this.context||!this.enabled)return;
    this.singleCar[0]=session;const cars=session.cars??this.singleCar,player=session.player??session,now=this.context.currentTime;
    let focus=player,humanCount=0,found=false;
    for(let i=0;i<cars.length;i++)if(!cars[i].ai){humanCount++;if(!found&&cars[i].finishedAt===null){focus=cars[i];found=true;}}
    this.section=active?raceSection(session,focus,this.section):'groove';
    const coachWarning=session.guidanceEnabled&&player.coach?.action==='brake';
    const duck=coachWarning?.48:focus.skid>.3?.65:1;
    smooth(this.effects.gain,this.effectsVolume,now);
    smooth(this.music.gain,active?this.musicVolume*.38*duck:0,now,.1);
    smooth(this.rain.g.gain,active&&session.track?.weather==='rain' ? (focus.pose?.tunnel ? .0022 : .007) : 0,now,.15);
    smooth(this.rain.f.frequency,focus.pose?.tunnel?1200:6200,now,.15);
    this.score.update(active&&this.musicVolume>0,clamp(focus.speed/3.8),this.section);
    const stamp=++this.frame;
    for(let index=0;index<cars.length;index++){
      const car=cars[index],v=this.voice(car.id,0);v.seen=stamp;
      const listener=focus.crash??focus.pose,source=car.crash??car.pose;
      const dx=(source?.x??0)-(listener?.x??0),dy=(source?.y??0)-(listener?.y??0);
      const distance=Math.hypot(dx,dy,(source?.z??0)-(listener?.z??0));
      const presence=1/(1+(distance/2.1)**1.8),heading=listener?.angle??0;
      const pan=(dy*Math.cos(heading)-dx*Math.sin(heading))/Math.max(.35,distance)*.88;
      smooth(v.pan.pan,pan,now);
      const running=active&&car.state==='slotted'&&car.finishedAt===null;
      smooth(v.tunnel.gain,running&&car.pose?.tunnel ? .23 : 0,now,.035);
      const speed=Math.max(0,Number(car.speed)||0),load=clamp(car.throttle),gap=now-v.updatedAt;
      const continuous=this.active&&v.wasState==='slotted'&&v.updatedAt!==null&&gap>0&&gap<.25;
      const radial=continuous?(distance-v.previousDistance)/gap:0;
      // Small real-scale Doppler, rather than a full-size racing-car pitch dive.
      const doppler=343/(343+Math.max(-20,Math.min(20,radial)));
      const d=drivetrainTargets(car,index,presence,doppler,v.drive,this.context.sampleRate);
      const weight=presence*(car.ai?.42:humanCount>1?.66:1);
      const surface=conditionSound(session.track,car),isWet=surface==='water'||surface==='damp';
      const wet=session.track?.rainWater?waterContact(session.track,car):(isWet?1:0),grit=surface==='grit'||surface==='leaves'||surface==='dust';
      smooth(v.air.frequency,d.airCutoff,now,.075);
      smooth(v.engine.o.frequency,d.shaftHz,now,.045);smooth(v.engine.f.frequency,d.motorCutoff,now);
      smooth(v.engine.g.gain,running?d.motorGain*weight:0,now);
      smooth(v.sub.o.frequency,d.shaftHz,now);smooth(v.sub.g.gain,running?d.rotorGain*weight:0,now);
      smooth(v.gear.o.frequency,d.meshHz,now,.03);smooth(v.gear.f.frequency,d.meshHz,now,.03);
      smooth(v.gear.g.gain,running?d.gearGain*weight:0,now);
      smooth(v.rail.f.frequency,Math.min(this.context.sampleRate*.35,650+speed*350+wet*700),now);
      smooth(v.rail.g.gain,running?d.motion*(.018+wet*.014+(grit?.008:0))*weight:0,now);
      smooth(v.brush.f.frequency,Math.min(this.context.sampleRate*.36,2100+d.shaftHz*4),now);
      smooth(v.brush.g.gain,running?d.brushGain*weight:0,now);
      smooth(v.tyre.o.frequency,d.tyreHz,now,.025);smooth(v.tyre.g.gain,running?d.tyreGain*weight:0,now,.025);
      smooth(v.rubber.g.gain,running?d.rubberGain*weight:0,now,.025);
      const braking=running&&load<.15&&speed>.12;
      const deceleration=continuous?clamp((v.previousSpeed-speed)/gap/4):0;
      smooth(v.coast.f.frequency,Math.min(this.context.sampleRate*.35,500+d.shaftHz*5),now,.035);
      smooth(v.coast.g.gain,braking?d.motion*(.012+.022*deceleration)*weight:0,now,.055);
      if(!continuous)v.releaseArmed=false;
      if(running&&load>.3)v.releaseArmed=true;
      if(continuous&&braking&&v.releaseArmed){v.releaseArmed=false;this.brushRelease(v.pan,Math.min(1800,d.meshHz),.012*d.motion*weight);}
      if(!running)this.silenceRelease(v,now);
      const crash=car.crash,serial=crash?.contacts||0,physical=crash?.lastContact;
      const eventGap=now-v.eventTime,continuousEvents=active&&this.active&&v.eventTime!==null&&eventGap>=0&&eventGap<.25;
      const newContact=crash===v.crashRef?serial>v.contacts:serial>0&&v.wasState==='slotted';
      if(continuousEvents&&newContact&&physical?.serial===serial){
        const strength=clamp((Math.max(0,Number(physical.speed)||0)-.20)/3);
        this.impact(weight*(.12+.88*strength),{pan,material:physical.material,part:physical.part});
      }else if(continuousEvents&&car.state==='derailed'&&v.wasState!=='derailed'&&!serial){
        this.transient('switch',.18*weight,pan); // Guide release only; the car is still airborne.
      }
      v.crashRef=crash;v.contacts=serial;v.eventTime=now;
      v.previousSpeed=speed;v.previousDistance=distance;v.updatedAt=running?now:null;v.wasState=car.state;
    }
    for(const voice of this.voices.values()){
      if(voice.seen===stamp)continue;
      for(const part of SLOT_LAYERS)smooth(voice[part].g.gain,0,now);
      smooth(voice.tunnel.gain,0,now);this.silenceRelease(voice,now);voice.updatedAt=null;voice.eventTime=null;
    }
    if(!active&&this.active)for(const slot of this.transientPool){slot.gain.gain.cancelScheduledValues(now);slot.gain.gain.setTargetAtTime(0,now,.012);}
    if(active&&session.guidanceEnabled&&player.coach?.action==='brake'&&player.throttle>.1&&now-this.lastCue>2.2){this.chirp(620,440,.12,.035);this.lastCue=now;}
    this.active=active;
  }
  brushRelease(output,pitch,volume){
    const v=this.voiceOutputs.get(output);if(!v)return;
    const now=this.context.currentTime,f=v.release.f.frequency,g=v.release.g.gain;
    f.cancelScheduledValues(now);f.setValueAtTime(Math.max(90,pitch),now);f.exponentialRampToValueAtTime(Math.max(90,pitch*.68),now+.09);
    g.cancelScheduledValues(now);g.setValueAtTime(.00001,now);g.exponentialRampToValueAtTime(Math.max(.00001,volume),now+.004);g.exponentialRampToValueAtTime(.00001,now+.11);g.setTargetAtTime(0,now+.11,.006);
  }
  transient(kind,weight=1,pan=0){
    if(!this.context||!this.enabled)return;
    const c=this.context,now=c.currentTime,buffer=this.transients[kind]??this.transients.plastic;
    let slot=null;
    for(const candidate of this.transientPool)if(candidate.until<=now){slot=candidate;break;}
    if(!slot){
      slot=this.transientPool[0];for(const candidate of this.transientPool)if(candidate.weight<slot.weight||candidate.weight===slot.weight&&candidate.until<slot.until)slot=candidate;
      if(clamp(weight)<slot.weight)return; // A distant rival cannot steal the player's collision.
    }
    if(slot.source&&slot.until>now){try{slot.source.stop(now);}catch{}slot.source.disconnect();}
    const source=c.createBufferSource();source.buffer=buffer;
    const rate=.94+clamp(weight)*.11;source.playbackRate.value=rate;
    slot.pan.pan.setValueAtTime(Math.max(-1,Math.min(1,pan)),now);
    slot.gain.gain.cancelScheduledValues(now);slot.gain.gain.setValueAtTime((kind==='switch'?.075:kind==='earth'?.16:kind==='rubber'?.17:.24)*clamp(weight),now);
    source.connect(slot.gain);source.start(now);source.stop(now+buffer.duration/rate+.002);
    slot.source=source;slot.until=now+buffer.duration/rate;slot.weight=clamp(weight);
    source.onended=()=>{source.disconnect();if(slot.source===source)slot.source=null;};
  }
  impact(weight=1,{pan=0,material='plastic',part='body'}={}){
    const kind=material==='rail'||material==='metal'?'rail':part==='rubber'?'rubber':material==='earth'?'earth':'plastic';
    this.transient(kind,weight,pan);
  }
  snapshot(){return{enabled:this.enabled,active:this.active,voices:this.voices.size,transientVoices:this.transientPool.filter(slot=>slot.until>(this.context?.currentTime??0)).length,context:this.context?.state??'uninitialized',layers:SLOT_LAYERS.length};}
  chirp(from,to,duration=.16,volume=.045,delay=0){
    if(!this.context||!this.enabled)return;const c=this.context,now=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+duration);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(volume,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g).connect(this.effects);o.start(now);o.stop(now+duration+.02);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  beep(go=false){this.chirp(go?1047:698,go?1047:698,go?.24:.14,.08);}
  event(type){if(type==='switch')this.transient('switch',.8);if(type==='lap'){this.chirp(784,784,.13,.06);this.chirp(1047,1047,.19,.06,.13);}if(type==='finish')for(let i=0;i<4;i++)this.chirp([523,659,784,1047][i],[523,659,784,1047][i],.28,.07,i*.13);}
  destroy(){if(this.disposed)return;this.disposed=true;this.enabled=false;this.active=false;for(const voice of this.voices.values())this.disposeVoice(voice);this.context?.close();this.voices.clear();this.transientPool.length=0;}
}
