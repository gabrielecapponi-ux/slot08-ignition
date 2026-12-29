import {freshArcade,sanitizeArcade,raceScore,bossGate,isBossRace,worldPoints} from './arcade53.js';
import {CAPTAINS} from './story53.js';
import {POWERS,ownedPowers,activePowers} from './powers53.js';
import {SkillTrial52,TRIALS52,TRIAL_CREDITS52,sanitizeTrials52,trialOwns52} from './trials52.js';
import {allies62,ALLY_ENERGY62,purse62} from './story62.js';
import {categoryStage,PART_KEYS62} from './ladder62.js';
import {REWIND62} from './rewind62.js';
import {cleanMemory63} from './director63.js';
import {UPGRADE_STAGES51,upgradeStage51,nextUpgrade51,upgradePrice51} from './upgrade-stages51.js';
import {TYRES51} from './tyres51.js';
import {FACTORY_PAINTS} from './factory-colors.js';
import { campaignFinishBonus } from './campaign-development.js';
import {CHALLENGE_REWARD,isChallengeKey,sanitizeChallengeClaims} from './race-challenge.js';
import { MEETINGS } from './club.js';
import { FLEET,openWorld,legacyOpenWorld } from './tour.js';
import {FLEET as LEGACY_FLEET,openWorld as legacyLicensedWorld} from './legacy-tour49.js';
import { LEVELS } from '../track/catalog.js';
import { UPGRADE_LIMIT, UPGRADE_PRICES, PARTS, DEFAULT_APPEARANCE, sanitizeAppearance, partPrice } from './workshop.js';
const BACKUP='slot08.before-club14';
export const ARCADE_BACKUP53='slot08.before-arcade53';
export const FRESH_BACKUP51='slot08.before-restart51';
export const CAREER_BACKUP='slot08.before-career50';
const CAREER_CURRENT='slot08.career50-current-backup';
const cleanVehicle=()=>({upgrades:{motor:0,grip:0,brake:0,brush:0,gearing:0,diffuser:0},appearance:{...DEFAULT_APPEARANCE},owned:[],hardwareOwned:{},wins:0,tuning:'balanced'});
const KEY='slot08.profile.v2';
export class Profile {
 constructor(storage){this.storage=storage;this.data={restartRevision:53,arcade53:freshArcade(),careerRevision:50,progressionRevision:50,challengeClaims:{},trials52:{},results:Array(MEETINGS.length).fill(0),car:0,clubWins:0,unlocked:0,credits:0,upgrades:{motor:0,grip:0,brake:0,brush:0,gearing:0,diffuser:0},appearance:{...DEFAULT_APPEARANCE},owned:[],tutorial:false,medals:Array(LEVELS.length).fill(0),records:{},season:0,vehicles:{},rivalRating:Array(7).fill(0)};this.rewarded=new WeakSet();
  try{const d=JSON.parse(storage?.getItem(KEY)||'null');if(d){this.data.restartRevision=[51,53].includes(d.restartRevision)?d.restartRevision:0;this.data.careerRevision=d.careerRevision===50?50:0;this.data.progressionRevision=this.data.careerRevision===50?50:46;this.data.results=Array(this.data.careerRevision===50?MEETINGS.length:100).fill(0);this.previousCareerRaw=JSON.stringify(d);this.data.archive49=d.archive49&&typeof d.archive49==='object'?d.archive49:undefined;this.data.challengeClaims=sanitizeChallengeClaims(d.challengeClaims);this.data.trials52=sanitizeTrials52(d.trials52);this.data.season=d.season===14?14:0;const known=cleanMemory63(d.director63);if(known)this.data.director63=known;this.data.rivalRating=[0,1,2,3,4,5,6].map(i=>Math.max(-1,Math.min(2,Number(d.rivalRating?.[i])||0)));
    for(const [id,v] of Object.entries(d.vehicles||{})){if(!FLEET[id])continue;const clean=cleanVehicle();for(const k of Object.keys(clean.upgrades))clean.upgrades[k]=Math.max(0,Math.min(UPGRADE_LIMIT,Math.floor(Number(v.upgrades?.[k])||0)));for(const k of Object.keys(clean.upgrades))clean.hardwareOwned[k]=Math.max(clean.upgrades[k],Math.min(30,Math.floor(Number(v.hardwareOwned?.[k])||0)));clean.appearance=sanitizeAppearance(v.appearance);clean.owned=Array.isArray(v.owned)?v.owned.filter(x=>/^(wing|wheels|hood|aero|lights|exhaust|tyres):([1-9]|10)$/.test(x)):[];clean.wins=Math.max(0,Math.floor(Number(v.wins)||0));clean.tuning=['balanced','sprint','endurance'].includes(v.tuning)?v.tuning:'balanced';this.data.vehicles[id]=clean;}
    this.data.clubWins=Number.isInteger(d.clubWins)?Math.max(0,Math.min(this.data.results.length,d.clubWins)):0;if(Array.isArray(d.results)) this.data.results=this.data.results.map((_,i)=>Number.isInteger(d.results[i])?Math.max(0,Math.min(3,d.results[i])):0);
    else {const legacy=[0,1,6,11,25,49];for(let i=0;i<Math.min(6,this.data.clubWins);i++)this.data.results[legacy[i]]=Math.max(1,Math.min(3,Number(d.medals?.[[0,1,2,7,10,14][i]])||1));}
    this.data.clubWins=this.data.results.filter(Boolean).length;
    this.data.arcade53=sanitizeArcade(d.arcade53,d.arcade53||this.data.careerRevision!==50?0:openWorld(this.data.results));
    if((Number(d.progressionRevision)||0)<46){
      const earnedWorld=legacyOpenWorld(this.data.results);
      LEGACY_FLEET.forEach((car,id)=>{if(car.world<=earnedWorld&&!this.data.vehicles[id])this.data.vehicles[id]=cleanVehicle();});
      this.licenceMigrated=true;
    }
    if(FLEET[d.car] && ((this.data.careerRevision===50?FLEET:LEGACY_FLEET)[d.car].world<=(this.data.careerRevision===50?openWorld(this.data.results,this.data.arcade53):legacyLicensedWorld(this.data.results))||this.data.vehicles[d.car]))this.data.car=Number(d.car);
    this.data.unlocked=Math.max(0,Math.min(LEVELS.length-1,Math.floor(Number(d.unlocked)||0)));this.data.credits=Math.max(0,Math.min(999999,Number(d.credits)||0));for(const k of Object.keys(this.data.upgrades))this.data.upgrades[k]=Math.max(0,Math.min(UPGRADE_LIMIT,Math.floor(Number(d.upgrades?.[k])||0)));this.data.appearance=sanitizeAppearance(d.appearance);this.data.owned=Array.isArray(d.owned)?d.owned.filter(k=>/^(wing|wheels|hood|aero|lights|exhaust|tyres):([1-9]|10)$/.test(k)):[];this.data.tutorial=d.tutorial===true;this.data.medals=this.data.medals.map((_,i)=>Math.max(0,Math.min(3,Number(d.medals?.[i])||0)));for(const [k,v]of Object.entries(d.records||{}))if(Number.isFinite(v)&&v>0)this.data.records[k]=v;}}catch{}
  if(this.licenceMigrated)this.save();
 }
 claimTrial52(run){
  if(!(run instanceof SkillTrial52)||run.status!=='finished'||!run.result)return null;
  const {id,medal,value}=run.result;if(id!==run.id||!TRIALS52[id]||!Number.isInteger(medal)||medal<1||medal>3||!Number.isFinite(value)||value<0)return null;
  const previous=this.data.trials52[id]??{medal:0,best:Infinity};
  const gained=Math.max(0,medal-previous.medal),credits=TRIAL_CREDITS52.slice(previous.medal+1,medal+1).reduce((a,b)=>a+b,0);
  if(medal>previous.medal||value<previous.best){
   this.syncVehicle();const next={...this.data,trials52:{...this.data.trials52,[id]:{medal:Math.max(medal,previous.medal),best:Math.min(value,previous.best)}},credits:this.data.credits+credits};
   try{this.storage?.setItem(KEY,JSON.stringify(next));this.data=next;}catch{return {failed:true};}
  }
  return {credits,gained,unlocked:previous.medal===0,prize:TRIALS52[id].prize,best:this.data.trials52[id].best,medal:this.data.trials52[id].medal};
 }
 hasChallenge(key){return isChallengeKey(key)&&this.data.challengeClaims[key]===true;}
 get vehicle(){return this.data.vehicles[this.data.car]??=cleanVehicle();}
 syncVehicle(){Object.assign(this.vehicle,{upgrades:{...this.data.upgrades},appearance:{...this.data.appearance},owned:[...this.data.owned]});}
 canDrive(id){return !!FLEET[id] && (FLEET[id].world<=openWorld(this.data.results,this.data.arcade53)||!!this.data.vehicles[id]);}
 prepareCar(id){
    if(this.data.vehicles[id]||!this.canDrive(id))return;
    const car=cleanVehicle();
    // Parts belong to the team: a new car is born with everything already won.
    for(const k of PART_KEYS62)car.upgrades[k]=car.hardwareOwned[k]=this.hardwareLevel(k);
    car.appearance.paint=FACTORY_PAINTS[id]??DEFAULT_APPEARANCE.paint;
    this.data.vehicles[id]=car;
 }
 selectCar(id){if(!this.canDrive(id))return false;this.syncVehicle();this.prepareCar(id);this.data.car=id;const v=this.vehicle;for(const k of PART_KEYS62){const best=this.hardwareLevel(k);v.hardwareOwned??={};if(best>(v.hardwareOwned[k]||0)){if((v.upgrades[k]||0)>=(v.hardwareOwned[k]||0))v.upgrades[k]=best;v.hardwareOwned[k]=best;}}this.data.upgrades={...v.upgrades};this.data.appearance={...v.appearance};this.data.owned=[...v.owned];this.save();return true;}
 setTuning(value){if(this.data.upgrades.motor<20||!['balanced','sprint','endurance'].includes(value))return false;this.vehicle.tuning=value;this.save();return true;}
 beginFreshStart51(){
  if(this.data.restartRevision>=51)return false;
  const previous=this.previousCareerRaw??JSON.stringify(this.data),fresh=new Profile(null).data;
  fresh.season=14;fresh.restartRevision=51;
  try{
   if(this.storage){
    if(!this.storage.getItem(FRESH_BACKUP51))this.storage.setItem(FRESH_BACKUP51,previous);
    this.storage.setItem(KEY,JSON.stringify(fresh));
   }
   this.data=fresh;this.freshStart51=true;this.freshStartFailed51=false;return true;
  }catch{this.freshStartFailed51=true;return false;}
 }
 /** The story starts from the first world. The previous career is copied first,
  * and lap records, which are only times, come along. */
 beginArcade53(){
  if(this.data.restartRevision===53)return false;
  const previous=this.previousCareerRaw??JSON.stringify(this.data),fresh=new Profile(null).data;
  Object.assign(fresh,{season:14,records:{...this.data.records},tutorial:this.data.tutorial});
  try{
   if(this.storage){
    // A first-time player has nothing to put aside.
    if(this.storage.getItem(KEY)&&!this.storage.getItem(ARCADE_BACKUP53))this.storage.setItem(ARCADE_BACKUP53,previous);
    this.storage.setItem(KEY,JSON.stringify(fresh));
   }
   this.data=fresh;this.freshStart53=true;this.freshStartFailed53=false;return true;
  }catch{this.freshStartFailed53=true;return false;}
 }
 get hasOtherCareer53(){try{return !!this.storage?.getItem(ARCADE_BACKUP53);}catch{return false;}}
 /** Two saves, one in play: each call trades their places and loses neither. */
 swapCareer53(){
  try{
   const other=this.storage?.getItem(ARCADE_BACKUP53);if(!other)return false;
   this.syncVehicle();const current=JSON.stringify(this.data),parsed={...JSON.parse(other),restartRevision:53};
   const next=new Profile({getItem:key=>key===KEY?JSON.stringify(parsed):null,setItem(){}}).data;
   if(!this.data.arcade53.swapped)next.arcade53.swapped=true;
   this.storage.setItem(ARCADE_BACKUP53,current);
   try{this.storage.setItem(KEY,JSON.stringify(next));}catch(error){this.storage.setItem(ARCADE_BACKUP53,other);throw error;}
   this.data=next;return true;
  }catch{return false;}
 }
 get powers(){return ownedPowers(this.data.results,this.data.arcade53);}
 /** A beaten captain joins the team, or leaves the purse. Asked once. */
 chooseAlly62(id,world,join){const book=this.data.arcade53;if(typeof book.allies?.[id]==='boolean')return false;(book.allies??={})[id]=!!join;if(!join)this.data.credits+=purse62(world);this.save();return true;}
 get arcadeKit(){const owned=this.powers;return {power:owned.includes(this.data.arcade53.equipped)?this.data.arcade53.equipped:'turbo',passives:owned.filter(id=>!POWERS[id].active),head:allies62(this.data.arcade53).length*ALLY_ENERGY62};}
 equipPower(id){if(!activePowers(this.powers).includes(id))return false;this.data.arcade53.equipped=id;this.save();return true;}
 see(key){this.data.arcade53.seen[key]=true;this.save();}
 beginNewCareerOnce(){
  if(this.data.careerRevision===50)return false;
  this.syncVehicle();
  const previous=JSON.stringify(this.data),next=JSON.parse(previous),earned=legacyLicensedWorld(this.data.results);
  // Previously earned cars remain owned even if they had never been selected.
  LEGACY_FLEET.forEach((car,id)=>{if(car.world<=earned&&!next.vehicles[id])next.vehicles[id]=cleanVehicle();});
  Object.assign(next,{careerRevision:50,progressionRevision:50,season:14,results:Array(MEETINGS.length).fill(0),clubWins:0,rivalRating:Array(7).fill(0)});
  try{
   if(this.storage){if(!this.storage.getItem(CAREER_BACKUP))this.storage.setItem(CAREER_BACKUP,this.previousCareerRaw??previous);this.storage.setItem(KEY,JSON.stringify(next));}
   this.data=next;this.careerMigrated=true;this.careerMigrationFailed=false;return true;
  }catch{this.careerMigrationFailed=true;return false;}
 }
 get hasCareerBackup(){try{return !!(this.storage?.getItem(CAREER_BACKUP)||this.storage?.getItem(BACKUP));}catch{return false;}}
 get archivedCareer(){try{const raw=this.storage?.getItem(CAREER_BACKUP)||this.storage?.getItem(BACKUP);return raw?JSON.parse(raw):null;}catch{return null;}}
 // Restore the archived progress in its own namespace. New course IDs never
 // receive old stars; current purchases and the new career remain untouched.
 restoreCareerArchive(){
  const archived=this.archivedCareer;if(!archived)return false;
  try{const next={...this.data,archive49:archived};if(this.storage){this.storage.setItem(CAREER_CURRENT,JSON.stringify(this.data));this.storage.setItem(KEY,JSON.stringify(next));}this.data=next;return true;}catch{return false;}
 }
 beginNewArcadeOnce(){
  if(this.data.season===14)return false;
  const old=JSON.stringify(this.data),fresh=new Profile(null).data;fresh.season=14;
  try{if(this.storage){if(!this.storage.getItem(BACKUP))this.storage.setItem(BACKUP,old);this.storage.setItem(KEY,JSON.stringify(fresh));}this.data=fresh;return true;}catch{return false;}
 }
 get hasBackup(){try{return !!this.storage?.getItem(BACKUP);}catch{return false;}}
 restorePrevious(){try{const raw=this.storage?.getItem(BACKUP);if(!raw)return false;const restored=new Profile({getItem:()=>raw}).data;restored.season=14;this.storage.setItem('slot08.club14-current-backup',JSON.stringify(this.data));this.storage.setItem(KEY,JSON.stringify(restored));this.data=restored;return true;}catch{return false;}}
 save(){this.syncVehicle();try{this.storage?.setItem(KEY,JSON.stringify(this.data));}catch{}}
 /** The best part the team owns, whichever car it was won with. */
 hardwareLevel(key){return Math.max(this.data.upgrades[key]||0,...Object.values(this.data.vehicles).map(v=>Math.max(v.hardwareOwned?.[key]||0,v.upgrades?.[key]||0)));}
 get category(){return openWorld(this.data.results,this.data.arcade53);}
 /** The shop sells up to the category of the world you have reached. */
 partLimited(key){return upgradeStage51(this.hardwareLevel(key))>=categoryStage(this.category);}
 grantPart62(key,stage){
  const level=this.hardwareLevel(key),next=nextUpgrade51(level);
  if(level>=30||upgradeStage51(next)>stage)return null;
  this.vehicle.hardwareOwned??={};this.vehicle.hardwareOwned[key]=next;this.data.upgrades[key]=next;return {key,level:next};
 }
 price(key){return upgradePrice51(this.hardwareLevel(key));}
 mountUpgrade(key,level){if(!Object.hasOwn(this.data.upgrades,key)||!Number.isInteger(level)||level<0||level%5||level>this.hardwareLevel(key))return false;this.data.upgrades[key]=level;this.save();return true;}
 upgrade(key){if(!Object.hasOwn(this.data.upgrades,key)||this.partLimited(key)||this.data.credits<this.price(key))return false;this.data.credits-=this.price(key);const next=nextUpgrade51(this.hardwareLevel(key));this.vehicle.hardwareOwned??={};this.vehicle.hardwareOwned[key]=next;this.data.upgrades[key]=next;this.save();return true;}
 owns(key,v){return v===0||this.data.owned.includes(key+':'+v)||trialOwns52(this.data.trials52,key,v);}
 equip(key,value){if(['paint','decal','glass','seat'].includes(key)){const a=sanitizeAppearance({...this.data.appearance,[key]:value});if(a[key]!==value)return false;this.data.appearance=a;this.save();return true;}
  if(key==='tyres'){if(!Number.isInteger(value)||!TYRES51[value])return false;const price=this.owns(key,value)?0:TYRES51[value].price;if(price>this.data.credits)return false;this.data.credits-=price;if(!this.owns(key,value))this.data.owned.push(key+':'+value);this.data.appearance.tyres=value;this.save();return true;}
  if(!PARTS[key]||!Number.isInteger(value)||value<0||value>=PARTS[key].names.length)return false;
  if(!this.owns(key,value)){const price=partPrice(value);if(price>this.data.credits)return false;this.data.credits-=price;this.data.owned.push(key+':'+value);}
  this.data.appearance[key]=value;this.save();return true;
 }
 complete(session){if(session.status!=='finished'||!['race','grandprix','campaign','elimination','masone','riviera','playground'].includes(session.mode)||this.rewarded.has(session.cars))return null;this.rewarded.add(session.cars);const oldWorld=openWorld(this.data.results,this.data.arcade53),oldStars=this.data.results[session.clubRound]||0;const rank=session.placement??session.standings().indexOf(session.player)+1,boss=isBossRace(session.meeting),stars=boss?(rank===1?(session.player.crashes===0?3:2):0):session.meeting?(rank<=session.meeting.rank?1+Number(rank<=2)+Number(rank===1||session.player.crashes===0):0):rank===1?(session.player.crashes===0?3:2):1;let credits=Math.round(Math.max(30,80+(4-rank)*25+(session.player.crashes===0?25:0))*Math.min(2,Math.max(1,session.track.length/70)));if(session.meeting)credits+=campaignFinishBonus(session.meeting.world,rank);credits+=(session.player.cleanCredits??35*(session.player.cleanLaps||0));const surfaceBonus=session.meeting&&session.hazards&&session.track.conditions?.length&&rank<=3&&session.player.crashes===0?75:0;credits+=surfaceBonus;const skills=session.skillRun?.finish(session.player)??null;const skillBonus=Math.max(0,Math.min(60,skills?.credits??0));credits+=skillBonus;const qualified=!!session.meeting && rank<=(boss?1:session.meeting.rank);
    const objective=session.phase==='race'&&!session.tutorial?session.challenge?.finish(session.player):null;
    const challengeBonus=objective?.complete&&objective.credits===CHALLENGE_REWARD&&isChallengeKey(objective.key)&&!this.hasChallenge(objective.key)?CHALLENGE_REWARD:0;
    if(challengeBonus)this.data.challengeClaims[objective.key]=true;
    credits+=challengeBonus;
    const challenge=objective?.key?{...objective,credits:challengeBonus,claimed:this.hasChallenge(objective.key)}:null;
    const oldResults=[...this.data.results];
    if(qualified && session.meeting.world<=openWorld(this.data.results,this.data.arcade53)){
      const index=session.clubRound,previous=this.data.results[index];
      if(!previous){credits+=session.meeting.bonus;this.data.clubWins++;}
      credits+=40*Math.max(0,stars-previous);
      this.data.results[index]=Math.max(previous,stars);
    }
    let arcade=null;
    if(session.meeting){
      const book=this.data.arcade53,id=session.clubRound,world=session.meeting.world,wasOpen=bossGate(oldResults,book,world).open,wasBeaten=(oldResults[world*10+9]||0)>=2;
      const score=raceScore({rank,crashes:session.player.crashes,skillPoints:skills?.points??0,cells:session.player.cellsTaken??0,difficulty:session.difficulty}),best=book.scores[id]??0;
      book.scores[id]=Math.max(best,score.total);
      const captain=CAPTAINS[world],rival=session.cars.find(c=>c.ai&&c.name===captain.name),order=session.standings();
      if(rival){const memory=book.rivals[captain.id]??=[0,0];memory[order.indexOf(rival)>order.indexOf(session.player)?0:1]++;}
      const saved=session.rewind?.enabled&&rank<=3?session.rewind.left*REWIND62.unused:0;
      if(saved){book.scores[id]=Math.max(best,score.total+saved);}
      let prize=null;const stake=session.stake;
      if(stake){
       const holder=session.cars.find(c=>c.name===stake.rival),beaten=!!holder&&order.indexOf(session.player)<order.indexOf(holder)&&rank<=3;
       if(book.parts62?.[id])prize={...stake,state:'owned'};
       else if(!beaten)prize={...stake,state:'missed'};
       else{(book.parts62??={})[id]=true;const won=this.grantPart62(stake.key,stake.stage);prize={...stake,state:won?'won':'sold',level:won?.level};if(!won){prize.credits=150+world*60;credits+=prize.credits;}}
      }
      const gate=bossGate(this.data.results,book,world),bossWon=boss&&rank===1,firstWin=bossWon&&!wasBeaten;
      if(firstWin&&POWERS[captain.power].active)book.equipped=captain.power;
      arcade={score:saved?{...score,saved,total:score.total+saved}:score,best,improved:score.total+saved>best,prize,event:session.event62,world,...gate,bossOpened:gate.open&&!wasOpen,boss,bossWon,firstWin,captain:captain.id,power:firstWin?captain.power:null};
    }
    const newWorld=openWorld(this.data.results,this.data.arcade53);
    if(newWorld>oldWorld)FLEET.forEach((car,id)=>{if(car.world>oldWorld&&car.world<=newWorld)this.prepareCar(id);});
    if(rank===1)this.vehicle.wins++;if(session.meeting)this.data.rivalRating=this.data.rivalRating.map((v,i)=>Math.max(-1,Math.min(2,v+(rank===1?.22:rank>=3?-.12:0)*(1-i*.12))));this.data.credits+=credits;const learned=session.director63?.remember(this.data.director63);if(learned)this.data.director63=learned;const before=this.data.unlocked;if(session.mode!=='playground'){this.data.medals[session.level]=Math.max(stars,this.data.medals[session.level]);this.data.unlocked=Math.min(LEVELS.length-1,Math.max(before,session.level+1));}this.save();return{arcade,qualified,credits,surfaceBonus,skillBonus,skills,challengeBonus,challenge,stars,rank,unlocked:this.data.unlocked>before,newWorld:openWorld(this.data.results,this.data.arcade53)>oldWorld,gainedStars:Math.max(0,(this.data.results[session.clubRound]||0)-oldStars),unlockedCars:FLEET.filter(c=>c.world>oldWorld&&c.world<=openWorld(this.data.results,this.data.arcade53)).map(c=>c.name)};}
 record(key,time){if(Number.isFinite(time)&&time>0&&time<(this.data.records[key]??Infinity)){this.data.records[key]=time;this.save();return true;}return false;}
}
