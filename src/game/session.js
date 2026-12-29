import {careerCourse} from '../track/career50.js';
import {Obstacles51} from './obstacles51.js';
import {playgroundSpec} from '../track/playgrounds.js';
import {stuntZones} from '../track/stunt-zones53.js';
import {updateSlipstream} from '../physics/slipstream53.js';
import {Energy53,absorbHit} from './powers53.js';
import {Chaos54} from './chaos54.js';
import {Smash61,SMASH61} from './smash61.js';
import {CAPTAINS} from './story53.js';
import {isBossRace} from './arcade53.js';
import {TURBO,Launch53,giveTurbo,fadeTurbo} from '../physics/turbo53.js';
import {rivalForm,HAZARD_RHYTHM} from './rivals53.js';
import {PitStops49,pitTraffic} from './pit-stop49.js';
import {SkillRun} from './skill-run.js';
import {RaceChallenge} from './race-challenge.js';
import {RainWater} from '../track/rain-water.js';
import {applyParts,functionalPartKey} from './part-effects.js';
import {rollRaceSurface} from '../track/conditions.js';
import {setWeather} from '../track/weather.js';
import {courseRevision} from '../track/championship.js';
import { hitsWreck, resolveContacts } from '../physics/contacts.js';
import { MEETINGS, positionClubSwitches, passingLaneClear, trafficAhead } from './club.js';
import { FLEET } from './tour.js';
import { SectorClock } from './sector-clock.js';
import { brakingAdvice } from './braking-guide.js';
import { createTrack } from '../track/catalog.js';
import { carSetup, DIFFICULTIES } from './setup.js';
import { PhysicsEngine } from '../physics/engine.js';
import { createCar } from '../physics/car.js';
import { AIDriver } from '../ai/driver.js';
import { RACE, COLORS } from '../core/config.js';
import {eventKind62,setGrid62,eliminate62,placement62} from './events62.js';
import {Rewind62} from './rewind62.js';
import {Detours63,PRIZE63} from './detour63.js';
import {Director63} from './director63.js';
import {careerLevels62,playerStages62,rivalStages62,classSpec62,strength62,stake62} from './ladder62.js';
import { campaignKit, campaignDriving } from './campaign-development.js';

export class RaceSession {
  constructor({ onEvent = () => {}, seed = 808, hazards = false, chance = seed, surfaceRandom = Math.random } = {}) {
    this.chance=chance;this.careerIndex=0;this.archiveMode=false;this.phase='race';this.rivalRating=Array(7).fill(0);this.tuning='balanced';this.hazards=hazards;this.surfaceRandom=surfaceRandom;this.carIndex=0;this.clubRound=0;this.appearance={};this.guidance='auto';this.seed = seed; this.raceNumber = 0; this.level = 0; this.difficulty = 'club'; this.assisted = false; this.upgrades = {}; this.track = createTrack(0); this.physics = new PhysicsEngine(this.track);
    this.onEvent = onEvent; this.mode = 'race'; this.reset();
  }
  reset(mode = this.mode) {
    if(mode==='playground'){this.playgroundId=playgroundSpec(this.playgroundId)?.id??'playroom';this.level=0;}
    this.phase='race';this.grid=null;this.qualifying=null;this.eliminationOrder=[];this.nextElimination=45;this.tutorial = null; this.reward = null; this.raceNumber++;
    this.meeting = mode === 'campaign' ? MEETINGS[this.clubRound] : null;
    if(this.meeting){this.level=this.meeting.level;}
    const explicitArchive=Number.isInteger(this.mixCourse)&&this.mixCourse>=0;
    const selectedCareer=this.meeting?.career??(!this.archiveMode&&!explicitArchive&&!['playground','masone','riviera'].includes(mode)?(careerCourse(this.mixCareer)?.id??careerCourse(this.careerIndex)?.id??0):null);
    if(selectedCareer!==null)this.careerIndex=selectedCareer;
    this.track = createTrack(this.level,{stunt:mode,playground:mode==='playground'?(this.playgroundId??'playroom'):null,career:selectedCareer,service:['race','campaign','grandprix','masone','riviera','playground','local2','local3'].includes(mode),lanes:['campaign','grandprix','elimination','race','masone','riviera','playground'].includes(mode)?4:2,variant:!this.meeting&&mode==='grandprix'&&Number.isInteger(this.mixCourse)&&!Number.isInteger(this.mixCareer)?this.mixCourse:-1});
    this.stunts=stuntZones(this.track);
    this.nextSurface=2+this.surfaceRandom()*3;
    if(!this.hazards)this.track.conditions=[];
    if(this.meeting){this.track.meeting=this.meeting;positionClubSwitches(this.track);}
    setWeather(this.track,this.weatherChoice??'auto');
    this.track.rainWater=this.track.weather==='rain'?new RainWater(this.track):null;
    this.physics = new PhysicsEngine(this.track);
    this.assistant = new AIDriver(this.track, .82);
    this.sectors = mode === 'time' ? new SectorClock(RACE.startDistance, this.track.length) : null;
    this.mode = mode; this.status = 'ready'; this.previousStatus = 'running';
    this.launches=null;this.celebration=0;this.elapsed = 0; this.countdown = RACE.countdown; this.notice = ''; this.noticeTTL = 0;
    this.cars = [createCar({ color: COLORS.mint, setup: carSetup(this.difficulty, this.upgrades) })];
    this.drivers = new Map();this.boss=null;this.event62=eventKind62(this.meeting);this.cut62=0;this.stake=stake62(this.meeting);
    if (mode === 'masone' || mode === 'riviera' || mode === 'race' || mode === 'grandprix' || mode==='playground' || mode==='elimination' || this.meeting) {
      const grid=this.track.laneCount===4?(this.meeting||mode==='grandprix'?[1,2,0,3,1,2,0,3]:[0,1,2,3,0,1,2,3]):[0,1,0,1,0,1];
      this.cars[0].lane=grid[0];
      const rivals=[['Apex',COLORS.orange],['Volt',COLORS.blue],['Nitro',COLORS.pink],['Nyx','#bf82ff'],['Sol','#ffd453'],['Vega','#89eee4'],['Kiro','#df5747']];
      this.boss=isBossRace(this.meeting)?CAPTAINS[this.meeting.world]:null;
      if(this.boss)rivals.splice(0,rivals.length,[this.boss.name,this.boss.color]);
      else if(this.meeting){const own=rivals.findIndex(([name])=>name===CAPTAINS[this.meeting.world].name);if(own>0)rivals.unshift(...rivals.splice(own,1));}
      if(this.event62==='caccia'){const prey=rivals.find(([name])=>name===(this.stake?.rival??CAPTAINS[this.meeting.world].name));rivals.splice(0,rivals.length,prey);}
      rivals.forEach(([name,color],i)=>{
        const row=Math.floor((i+1)/this.track.laneCount);
        this.cars.push(createCar({id:'ai-'+(i+1),name,color,lane:grid[i+1],ai:true,
          start:RACE.startDistance-row*.65,setup:carSetup(this.difficulty,this.upgrades)}));
      });
      if(this.meeting){
        const me=this.cars[0];me.stages=playerStages62(this.upgrades,this.meeting.world);
        me.setup=carSetup(this.difficulty,careerLevels62(me.stages,this.meeting.world,this.meeting.round));me.maxGrip=me.setup.gripForce;
      }
      if(this.meeting)for(const [i,bot] of this.cars.slice(1).entries()){
        bot.gridKit=campaignKit(this.meeting,i,this.rivalRating[i],this.difficulty);
        bot.rivalLevel=bot.gridKit.motor;bot.stages=rivalStages62(this.meeting,i,this.rivalRating[i],this.difficulty);
        bot.setup=carSetup(this.difficulty,careerLevels62(bot.stages,this.meeting.world,this.meeting.round));bot.maxGrip=bot.setup.gripForce;
      }
      if(this.difficulty==='hyper'&&!this.meeting){
        // Set the grid specification before the lights. Pace never depends on race position.
        for(const [index,bot] of this.cars.slice(1).entries()){
          const kit={}, factory=(bot.rivalLevel??0)+4+(index%2);
          for(const key of ['motor','grip','gearing','brake','brush','diffuser']){
            kit[key]=Math.min(30,Math.max(factory,(this.upgrades[key]??0)+3));
          }
          bot.gridKit=kit;
          bot.setup=carSetup('hyper',kit);bot.maxGrip=bot.setup.gripForce;
        }
      }
      const standard=DIFFICULTIES[this.difficulty];
      const competitive=!this.assisted && this.difficulty!=='rookie';
      const driving=competitive?{...standard,pace:standard.pace+.032,reaction:standard.reaction*.78,errorRate:standard.errorRate*.55}:standard;
      const d=this.meeting?campaignDriving(this.meeting,driving,this.difficulty):driving;
      const racecraft=this.difficulty==='rookie'?0:d.racecraft??({club:.65,pro:.85,hyper:1}[this.difficulty]??.65);
      const rivalDriver=(pace,options)=>new AIDriver(this.track,pace*(this.track.playground?.rivalPace??1),{...options,racecraft});
      const form=i=>rivalForm(this.cars[i].name,this.seed+this.raceNumber*6151);
      if(this.event62==='caccia')d.pace-=.012;
      this.drivers.set('ai-1', rivalDriver(d.pace+form(1).pace, {nerve:form(1).nerve,reaction:d.reaction,errorRate:d.errorRate,seed:this.seed + this.raceNumber * 7919,tactical:true}));
      if(this.cars.length>3)this.drivers.set('ai-3',rivalDriver(d.pace-.01+form(3).pace,{nerve:form(3).nerve,reaction:d.reaction*1.05,errorRate:d.errorRate,seed:this.seed+this.raceNumber*2357,tactical:true}));
      if(this.cars.length>2)this.drivers.set('ai-2', rivalDriver(d.pace-.025+form(2).pace, {nerve:form(2).nerve,reaction:d.reaction*1.15,errorRate:d.errorRate*1.1,seed:this.seed + this.raceNumber * 3571 + 17,tactical:true}));
      if(this.boss){const driver=this.drivers.get('ai-1');this.bossPace=driver.pace+this.boss.ease;driver.pace=this.bossPace+this.boss.rage[0];}
      for(const i of [4,5,6,7])if(this.cars[i])this.drivers.set('ai-'+i,rivalDriver(d.pace-((i-4)%2)*.016+form(i).pace,{nerve:form(i).nerve,
        reaction:d.reaction*(i===4?.85:.94),errorRate:d.errorRate*.65,seed:this.seed+this.raceNumber*179+i,tactical:true}));
    }
    if (mode === 'local2' || mode === 'local3') {
      this.cars[0].name='Pilota 1';
      this.cars.push(createCar({id:'p2',name:'Pilota 2',color:COLORS.orange,lane:1,setup:carSetup(this.difficulty,this.upgrades)}));
      if(mode==='local3')this.cars.push(createCar({id:'p3',name:'Pilota 3',color:COLORS.blue,lane:0,start:RACE.startDistance-.40,setup:carSetup(this.difficulty,this.upgrades)}));
    }
    setGrid62(this);this.localFinishAt=null;this.coachTick=0;
    const available=FLEET.map((spec,id)=>({spec,id})).filter(({spec,id})=>spec.world<=(this.meeting?.world??0)||this.meeting?.world===0&&[1,3].includes(id));
    this.cars.forEach((car,index)=>{
      // Local and quick races use equal running gear. Club rivals bring their own cars.
      car.chassis=this.carIndex;
      if(car.ai && this.meeting){
        const opponents=available.filter(({id})=>id!==this.carIndex);
        car.chassis=opponents.length?opponents[(this.clubRound+index-1)%opponents.length].id:available[0].id;
        if(this.boss?.id==='zero')car.chassis=0;
      }
      // The first Club series allows different shells with the same homologated
      // GT running gear. Buying a faster chassis still gives its normal setup.
      car.clubHomologated=!!(car.ai&&this.meeting?.world===0);
      const spec=FLEET[car.clubHomologated?0:car.chassis===0&&this.boss?.id==='zero'&&car.ai?7:car.chassis];
      const rule=this.meeting?classSpec62(spec):spec;
      car.setup.maxSpeed*=rule.speed;car.setup.motorForce*=rule.drive;car.maxGrip*=rule.grip;
      if(this.meeting)car.strength=strength62(car.stages,this.meeting.world,this.meeting.round,spec.speed);
      const rivalSetup=car.ai && this.meeting;
      car.upgrades=car.gridKit??(rivalSetup?{motor:car.rivalLevel,grip:car.rivalLevel,brake:car.rivalLevel}:{...this.upgrades});
      car.appearance=rivalSetup?{}:{...this.appearance};
      applyParts(car);
      if(this.meeting)car.maxGrip*=this.difficulty==='rookie'?.97:this.difficulty==='pro'?.90:.94;
      if(!car.ai&&this.upgrades.motor>=20){if(this.tuning==='sprint'){car.setup.motorForce*=1.045;car.maxGrip*=.985;}if(this.tuning==='endurance'){car.setup.maxSpeed*=.98;car.setup.engineBrake*=1.06;}}
      if(index===0 && this.appearance.paint)car.color=this.appearance.paint;
      car.pose=this.track.pose(car.distance,car.lane);
    });
    this.rewind=new Rewind62({enabled:!!this.meeting||mode==='playground',difficulty:this.difficulty,onEvent:event=>this.onEvent(event)});
    this.skillRun=new SkillRun(this.track,{enabled:['campaign','grandprix','race','masone','riviera','playground'].includes(mode),onEvent:event=>{this.energy?.reward(event,this.player);this.onEvent(event);}});
    this.energy=new Energy53(this.track,{enabled:!!this.meeting||mode==='playground',seed:this.seed+this.raceNumber*433,onEvent:event=>this.onEvent(event)});
    for(const car of this.cars)this.energy.equip(car,car.ai?{plays:this.boss?.plays}:this.arcadeKit);
    this.challenge=new RaceChallenge(this.track,{mode});
    this.pits=new PitStops49(this.track,{mode,onEvent:event=>this.onEvent(event)});
    for(const car of this.cars)this.pits.reset(car);
    this.obstacles=new Obstacles51(this.track,{rhythm:HAZARD_RHYTHM[this.difficulty],seed:this.seed+this.raceNumber*829,onEvent:event=>{if(event.phase==='warning')this.toast(event.label+' · FRENA O CAMBIA CORSIA');this.onEvent(event);}});
    this.chaos=new Chaos54(this.track,{enabled:this.hazards&&(!!this.meeting||['race','grandprix','playground'].includes(mode)),difficulty:this.difficulty,gentle:this.meeting?.world===0&&this.meeting.round<3,storm:this.event62==='tempesta',night:this.event62==='notte',seed:this.chance+this.raceNumber*577,onEvent:event=>this.onEvent(event)});
    // The first race teaches the road; from the second on, walls ask for a choice.
    this.smash=new Smash61(this.track,{enabled:this.chaos.enabled&&!(this.meeting?.world===0&&this.meeting.round===0),seed:this.seed+this.raceNumber*691,onEvent:event=>{
      if(event.car===this.player){this.toast(event.pushed?'MURO SFONDATO! +ENERGIA':'MURO · col turbo non perdi velocità');if(event.pushed)this.skillRun.award('smash','MURO SFONDATO',SMASH61.points,this.elapsed);}
      this.onEvent(event);}});
    this.detour63=new Detours63(this.track,{onEvent:event=>this.route63(event)});
    this.director63=new Director63(this);
    this.onEvent({ type: 'reset' });
  }
  configure({ hazards=this.hazards, level=this.level, difficulty=this.difficulty, assisted=this.assisted, upgrades=this.upgrades, appearance=this.appearance }={}) {
    this.hazards=hazards;this.appearance={...appearance};this.level=level; this.difficulty=difficulty; this.assisted=assisted; this.upgrades={...upgrades}; this.reset();
  }
  get recordKey() {
    const variant=this.track.variant;
    // A course that gained a branch or a single guide is a new road: its old times stay with the old one.
    const course=this.track.career?`career50-${this.track.career.id}${this.track.reshaped63?'-road63':''}`:this.track.playground?`world45-${this.track.playground.id}`:this.meeting?this.clubRound:variant>=0?`course${variant}r${courseRevision(variant)}`:'free';
    const activeTuning=this.upgrades.motor>=20&&['sprint','endurance'].includes(this.tuning)?this.tuning:'balanced';
    return ['physics51',this.track.career?'career58':this.meeting?'club'+courseRevision(this.clubRound):'club14','rules53',this.phase,...(this.track.weather==='dry'?[]:[this.track.weather]),this.hazards?'conditions52':['snow','sand'].includes(this.track.weather)?'weather45':'clean41',course,this.carIndex,this.level,this.mode,this.difficulty,this.assisted?'assist':'manual','parts47',functionalPartKey(this.appearance),activeTuning,...Object.values(this.upgrades)].join(':');
  }
  beginTutorial() { this.archiveMode=false;this.mixCourse=null;this.mixCareer=null;this.careerIndex=0;this.level=0; this.reset('time'); this.tutorial={step:0,initialLane:0}; this.status='running'; }
  get isLocal() { return this.mode==='local2'||this.mode==='local3'; }
  get players() { return this.cars.filter(c=>!c.ai); }
  get guidanceEnabled() { return this.guidance==='on'||this.guidance==='auto'&&((this.track.career?.id??this.level)<4||!!this.tutorial); }
  get player() { return this.cars[0]; }
  /** The rival who came prepared, for the grid; null when nobody remembers anything. */
  get rivalNote63(){return this.phase==='race'?this.director63?.note??null:null;}
  signAhead63(car=this.player){return this.detour63?.ahead(car)??null;}
  /** Points, branches and single guide: what the player is told, and what he earns. */
  route63(event){
    const {car}=event,me=car===this.player;
    if(event.type==='detour'){
      if(event.perfect)this.energy.gain(car,PRIZE63.perfect);
      if(me){
        this.toast(event.perfect?'PASSAGGIO PERFETTO! LINEA CORTA':event.short?'LINEA CORTA':'LINEA LUNGA · +'+event.metres+' M'+(event.limit?' · ARRIVA PIÙ PIANO':''));
        if(event.perfect&&this.phase==='race'&&!this.tutorial)this.skillRun?.award('detour','SCAMBIO PERFETTO',PRIZE63.points,this.elapsed);
      }
    }else if(event.phase==='in'&&event.first){this.energy.gain(car,PRIZE63.funnel);if(me)this.toast('PRIMO NEL MONOBINARIO · TIENILI DIETRO');}
    else if(event.phase==='sling'&&me)this.toast('FIONDA DALLA SCIA!');
    this.onEvent(event);
  }
  start() { if (this.status === 'ready') { this.status = 'countdown';if(this.phase==='race'){this.director63.prepare();const note=this.rivalNote63;if(note)this.toast(note.text);} this.onEvent({ type: 'start' }); } }
  beginQualifying(){
    if(this.status!=='ready'||!['campaign','grandprix'].includes(this.mode))return false;
    this.phase='qualifying';this.qualifying={laps:2,playerDoneAt:null};this.sectors=new SectorClock(RACE.startDistance,this.track.length);
    for(const car of this.cars){car.start=RACE.startDistance;car.distance=car.start;car.pose=this.track.pose(car.distance,car.lane);}
    this.start();return true;
  }
  finishQualifying(){
    this.grid=[...this.cars].sort((a,b)=>a.bestLap-b.bestLap||a.id.localeCompare(b.id)).map((c,i)=>({id:c.id,name:c.name,time:c.bestLap,position:i+1}));
    this.status='qualified';this.onEvent({type:'qualified'});
  }
  startGrid(){
    if(this.status!=='qualified')return false;
    const grid=this.grid;this.reset();this.grid=grid;
    // Staggered rows on the same start straight; the timing line is shared.
    for(const car of this.cars){const rank=grid.findIndex(p=>p.id===car.id);car.gridPosition=rank+1;car.lane=[1,2,0,3,1,2,0,3][rank];car.distance=RACE.startDistance-.34*rank;car.start=car.distance;car.pose=this.track.pose(car.distance,car.lane);}
    this.start();return true;
  }
  pause() {
    if (this.status === 'running' || this.status === 'countdown') {
      this.previousStatus = this.status; this.status = 'paused'; this.onEvent({ type: 'pause' });
    }
  }
  resume() { if (this.status === 'paused') { this.status = this.previousStatus; this.onEvent({ type: 'resume' }); } }
  toast(text) { this.notice = text; this.noticeTTL = 2; }
  update(dt, playerInput) {
    if(this.status==='running'||this.status==='countdown')this.track.rainWater?.update(dt,true);
    if (this.status === 'countdown') {
      const previous = Math.ceil(this.countdown);
      this.countdown = Math.max(0, this.countdown - dt);
      if (Math.ceil(this.countdown) !== previous) this.onEvent({ type: 'beep', go: this.countdown === 0 });
      this.launches??=this.players.map(()=>new Launch53());
      const pedals=Array.isArray(playerInput)?playerInput:[playerInput];
      this.launches.forEach((launch,i)=>launch.wait(pedals[i]?.throttle??0,this.countdown));
      if (this.countdown === 0) { this.status = 'running'; this.toast(this.goNotice||'VIA! Trova il ritmo.'); }
      return;
    }
    if(this.status==='finished'){this.celebration=Math.min(8,this.celebration+dt);return;}
    if (this.status !== 'running') return;
    this.elapsed += dt;
    if(this.rewind.update(dt,this.cars,this)){this.noticeTTL=Math.max(0,this.noticeTTL-dt);return;}
    this.rewind.record(dt,this.cars,this);
    if((Array.isArray(playerInput)?playerInput[0]:playerInput)?.useRewind&&this.player.state==='derailed'&&this.rewind.use())return;
    if(this.hazards&&!this.tutorial&&this.phase==='race'&&this.elapsed>=this.nextSurface){
      const previous=this.track.activeSurface;
      const occupied=previous&&this.cars.some(c=>c.pose.s>=previous.start&&c.pose.s<=previous.start+previous.length);
      if(occupied){this.nextSurface=this.elapsed+.6;}
      else{
        this.track.conditions=this.track.conditions.filter(z=>!z.temporary);
        const patch=rollRaceSurface(this.track,this.cars,this.player,this.surfaceRandom);
        this.track.activeSurface=patch;
        if(patch)this.track.conditions.push(patch);
        const interval=(3+this.surfaceRandom()*5)*(HAZARD_RHYTHM[this.difficulty]??HAZARD_RHYTHM.club).surface;
        this.nextSurface=this.elapsed+(patch?interval:1);
      }
    }
    this.noticeTTL = Math.max(0, this.noticeTTL - dt);
    const inputs=Array.isArray(playerInput)?playerInput:[playerInput];
    const rawThrottle=inputs[0]?.throttle??0;
    this.coachTick-=dt;const updateCoach=this.coachTick<=0;if(updateCoach)this.coachTick=.08;
    let playerFinished = false;
    for (const car of this.cars) {
      car.contactPreviousPose=car.pose;
      if (car.finishedAt !== null||car.eliminatedAt!=null) continue;
      const pitEnabled=this.phase==='race'&&!this.tutorial;
      this.pits.observe(car,this.elapsed,pitEnabled);
      if(pitEnabled&&this.pits.advance(car,dt,this.elapsed,this.cars)){
        if(car.finishedAt!==null&&!car.ai){playerFinished=true;if(this.isLocal&&this.localFinishAt===null)this.localFinishAt=car.finishedAt;}
        continue;
      }
      let input = car.ai ? this.drivers.get(car.id).input(car, dt, this.phase==='qualifying'?[]:this.cars) : (inputs[this.players.indexOf(car)]??{throttle:0,switchLane:false});
      if(pitEnabled)input=this.pits.input(car,input,this.cars);
      if (input.switchLane && car.state==='slotted' && !car.change) {
        const queued=car.switchQueued;car.switchQueued=input.bookOnly?true:!queued;
        if(!car.ai&&car.switchQueued!==queued)this.toast(car.switchQueued?'SCAMBIO PRENOTATO · alla prossima X':'Scambio annullato');
      }
      if(car.pit.phase!=='requested'&&car.switchQueued && (!car.ai || passingLaneClear(this.track,car,this.cars)) && this.physics.changeLane(car)){
        car.switchQueued=false;
        if(!car.ai){
          this.onEvent({type:'switch',car});
          if((car.draft??0)>=TURBO.draft&&!this.tutorial){giveTurbo(car,TURBO.sling);this.toast('FIONDA! Sfrutta la spinta.');this.onEvent({type:'sling',car});}
        }
      }
      if(!car.ai && (this.assisted||this.tutorial)){
        const guide=this.assistant.input(car,dt);
        car.assistanceActive=input.throttle>guide.throttle+.05;
        input={...input,throttle:Math.min(input.throttle,guide.throttle)};
      }else car.assistanceActive=false;

      if(!car.ai&&updateCoach)car.coach=this.guidanceEnabled?brakingAdvice(this.track,car):null;
      const beforeDistance = car.distance;
      updateSlipstream(this.track,car,this.cars,dt);
      input=this.energy.drive(car,input,dt,this.cars,this.elapsed);
      if(!car.ai&&this.launches&&!this.tutorial){
        const grade=this.launches[this.players.indexOf(car)]?.go(input.throttle,this.elapsed);
        if(grade){giveTurbo(car,TURBO[grade]);this.toast(grade==='perfect'?'PARTENZA PERFETTA!':'Buona partenza!');const launch={type:'launch',car,grade};this.energy.reward(launch,car);this.onEvent(launch);}
      }
      fadeTurbo(car,dt);
      const flying=!!car.airborne;
      const event = this.physics.step(car, input.throttle, dt);
      if(!car.ai&&flying&&!car.airborne&&car.state==='slotted')this.onEvent({type:'landing',car});
      if(pitEnabled)this.pits.constrain(car,beforeDistance);
      this.energy.collect(car,beforeDistance,this.elapsed);
      if(pitEnabled&&!event)this.smash.cross(car,beforeDistance,this.elapsed,this.energy);
      this.detour63.cross(car,beforeDistance,this.cars);
      if(event==='respawn')car.rejoinUntil=this.elapsed+1.1;
      if (event) this.onEvent({ type: event, car });
      if(pitEnabled)this.pits.capture(car,beforeDistance,dt,this.elapsed,this.cars);
      if(car===this.player&&!event&&this.stunts.length){
        const before=this.track.sample(beforeDistance).s;
        if(this.stunts.some(stunt=>before<stunt.start&&car.pose.s>=stunt.start))this.onEvent({type:'stunt',car});
        // A stunt counts when the same clean run goes in one end and out the other.
        for(const zone of this.stunts){
          const out=zone.end??zone.start+zone.length+(zone.landingLength??0);
          if(before<zone.start&&car.pose.s>=zone.start)this.stuntRun={zone,crashes:car.crashes};
          else if(this.stuntRun?.zone===zone&&before<out&&car.pose.s>=out){
            if(car.crashes===this.stuntRun.crashes&&car.state==='slotted'&&this.phase==='race'&&!this.tutorial)this.skillRun?.clearStunt(zone,this.elapsed);
            this.stuntRun=null;
          }
        }
      }
      if(this.tutorial && !car.ai){
        const t=this.tutorial;
        if(t.step===0 && car.speed>.8){t.step=1;this.onEvent({type:'tutorial-step'});}
        else if(t.step===1 && !rawThrottle && car.speed<.25){t.step=2;this.onEvent({type:'tutorial-step'});}
        else if(t.step===2 && car.lane!==t.initialLane && !car.change){t.step=3;this.status='tutorial-complete';this.onEvent({type:'tutorial-complete'});}
        continue;
      }
      if (this.sectors && car === this.player && car.state === 'slotted') {
        this.sectors.advance(beforeDistance, car.distance, this.elapsed, dt);
      }
      const finishLine = RACE.startDistance + (car.laps + 1) * this.track.length;
      if (car.pendingFinishAt==null&&car.distance >= finishLine && car.state === 'slotted') {
        // Interpolate crossing within this fixed step for lap-time precision.
        const fraction = Math.min(1, (car.distance - finishLine) / Math.max(1e-9, car.distance - beforeDistance));
        const crossedAt = this.elapsed - fraction * dt;
        const lap = crossedAt - car.lapStartedAt;
        car.lastLap = lap; car.bestLap = Math.min(car.bestLap, lap);
        car.lapTimes.push(lap); car.lapStartedAt = crossedAt; car.laps++;
        const eligible=!car.ai && this.phase==='race' && (this.cars.length===8||!!this.boss||this.event62==='caccia');
        const clean=eligible && car.crashes===(car.lastLapCrashes||0);
        let lapBonus=0;
        if(eligible){
          car.cleanStreak=clean?(car.cleanStreak||0)+1:0;
          lapBonus=clean?35+15*Math.min(2,car.cleanStreak-1):0;
          car.cleanCredits=(car.cleanCredits||0)+lapBonus;
          if(clean)car.cleanLaps=(car.cleanLaps||0)+1;
          car.lastLapCrashes=car.crashes;
        }
        this.onEvent({ type: 'lap', car, lap, clean, lapBonus });
        if(this.boss&&car.ai&&car.laps<RACE.laps){this.drivers.get(car.id).pace=this.bossPace+this.boss.rage[car.laps];this.energy.gain(car,.35);this.onEvent({type:'boss-phase',car,phase:car.laps});}
        if (this.mode !== 'time' && this.mode!=='elimination' && car.laps >= (this.phase==='qualifying'?2:RACE.laps)) {
          // A last-lap accident cannot erase a mandatory stop. The three laps
          // are complete, but the result is timed only after the actual service
          // and safe pit exit. The transit never counts as a fourth lap.
          if(pitEnabled&&car.pit.damage>=3)car.pendingFinishAt=crossedAt;
          else{
            car.finishedAt = crossedAt; car.speed = 0;
            if (!car.ai) {playerFinished = true;if(this.isLocal&&this.localFinishAt===null)this.localFinishAt=crossedAt;}
          }
        }
      }
    }
    if(this.cars.length>1&&this.phase!=='qualifying'){
      resolveContacts(this.track,this.cars,this.physics,event=>{if(event.type==='contact')this.chaos.contact(event);if(event.type==='derail')this.takedown(event.car);this.onEvent(event);},this.elapsed);
      for(const wreck of this.cars){if(!wreck.crash||!(wreck.recoverIn>0))continue;
        for(const rival of this.cars){
          if(!pitTraffic(rival)||rival.finishedAt!==null||rival.rejoinUntil>this.elapsed)continue;
          const a=wreck.crash,b=rival.pose;
          if(a.puntedBy===rival.id && wreck.recoverIn>2.4)continue;
          if(Math.hypot(b.tx*rival.speed-a.vx,b.ty*rival.speed-a.vy,a.vz)<.22)continue;
          if(hitsWreck(a,rival,dt)){
            if(a.spent63||a.puntedBy===rival.id){this.sweep63(wreck,rival);continue;}
            a.hit=true;
            if(absorbHit(rival)){rival.rejoinUntil=this.elapsed+.6;continue;}
            this.physics.derail(rival,b);
            const impact=rival.crash;
            impact.vx=impact.vx*.75+a.vx*.25;
            impact.vy=impact.vy*.75+a.vy*.25;
            rival.contactCrashes=(rival.contactCrashes||0)+1;
            impact.vz+=.18;impact.hit=true;impact.other=wreck.id;a.other=rival.id;a.spent63=true;impact.chain63=(a.chain63??0)+1;impact.spent63=impact.chain63>1;
            a.vx*=.78;a.vy*=.78;
            this.onEvent({type:'derail',car:rival});
          }
        }
      }
    }
    this.energy.update(this.elapsed);
    this.director63.update(dt);
    this.smash.hold(this.elapsed,this.cars);
    this.chaos.update(dt,this.elapsed,this.cars,this.player,this.physics,this.phase==='race'&&!this.tutorial);
    this.obstacles.update(dt,this.cars,this.player,this.physics,this.elapsed,this.hazards&&this.phase==='race'&&!this.tutorial&&['race','campaign','grandprix','playground','local2','local3'].includes(this.mode));
    for(const car of this.cars)this.pits.observe(car,this.elapsed,this.phase==='race'&&!this.tutorial);
    this.skillRun?.update(dt,{player:this.player,cars:this.cars,elapsed:this.elapsed,active:this.phase==='race'&&!this.tutorial});
    if(this.challenge?.update(this.skillRun,this.phase==='race'&&!this.tutorial))this.onEvent({type:'challenge',challenge:{...this.challenge}});
    if(this.phase==='qualifying'){
      if(playerFinished)this.qualifying.playerDoneAt=this.elapsed;
      if(this.cars.every(c=>c.finishedAt!==null)||this.qualifying.playerDoneAt!==null&&this.elapsed-this.qualifying.playerDoneAt>35)this.finishQualifying();
      return;
    }
    if(eliminate62(this)){this.status='finished';this.onEvent({type:'finish'});return;}
    if(this.mode==='elimination'&&this.elapsed>=this.nextElimination){
      const active=this.standings().filter(c=>c.eliminatedAt==null),last=active.at(-1);
      last.eliminatedAt=this.elapsed;last.speed=0;last.state='eliminated';this.eliminationOrder.push(last.id);this.nextElimination+=35;
      this.toast(last.name.toUpperCase()+' ELIMINATO');this.onEvent({type:'elimination',car:last});
      if(last===this.player||active.length===2){active[0].finishedAt=this.elapsed;this.status='finished';this.onEvent({type:'finish'});return;}
    }
    const localDone=this.isLocal&&(this.players.every(c=>c.finishedAt!==null)||this.localFinishAt!==null&&this.elapsed-this.localFinishAt>=30);
    if (this.isLocal?localDone:playerFinished) { this.status = 'finished'; this.onEvent({ type: 'finish' }); }
  }
  /** A pileup takes three cars at most, not the whole queue: every wreck catches one,
   * the third in the chain catches nobody. Who pushed the wreck there, and whoever
   * comes later, shoves it off the slot and pays in speed. */
  sweep63(wreck,rival){
    const a=wreck.crash,p=rival.pose;a.swept63??=[];if(a.swept63.includes(rival.id))return;a.swept63.push(rival.id);
    const side=Math.sign((a.x-p.x)*p.nx+(a.y-p.y)*p.ny)||1,v=rival.speed;
    a.vx+=p.tx*v*.45+p.nx*side*1.5;a.vy+=p.ty*v*.45+p.ny*side*1.5;a.vz+=.7;a.hit=true;rival.speed=v*.62;
    this.onEvent({type:'contact',car:rival,other:wreck,speed:v*.38});
  }
  /** Pushing a rival off is a move, not an accident: it charges the power. */
  takedown(victim){
    const me=this.player;if(!this.chaos.enabled||victim===me||me.state!=='slotted')return;
    if(victim.crash?.puntedBy!==me.id&&victim.crash?.other!==me.id)return;
    me.takedowns=(me.takedowns??0)+1;this.energy.gain(me,.3);this.toast(victim.name.toUpperCase()+' MESSO FUORI!');this.onEvent({type:'takedown',car:me,other:victim});
  }
  get placement(){return placement62(this);}
  standings() {
    return [...this.cars].sort((a, b) => {
      if(a.eliminatedAt!=null||b.eliminatedAt!=null){if(a.eliminatedAt==null)return -1;if(b.eliminatedAt==null)return 1;return b.eliminatedAt-a.eliminatedAt;}
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.distance - a.distance;
    });
  }
}
