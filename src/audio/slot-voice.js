// Original small electric drivetrain model. Rotor/commutator/gear orders are
// derived from wheel speed, not an internal-combustion idle or exhaust sample.
export const SLOT_LAYERS=Object.freeze(['engine','sub','gear','rail','tyre','rubber','coast','brush']);
const clamp=(value,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number(value)||0));

export function drivetrainTargets(car,index=0,presence=1,doppler=1,out={},sampleRate=48000){
 const speed=Math.max(0,Number(car.speed)||0),load=clamp(car.throttle),skid=clamp(car.skid);
 const motor=clamp(car.upgrades?.motor,0,30),gearing=clamp(car.upgrades?.gearing,0,30);
 const chassis=Math.max(0,Number(car.chassis)||0),brushless=motor>=26;
 const diameter=.020+(chassis%3)*.00035,ratio=3-gearing*.006;
 const wheel=speed/(Math.PI*diameter),maximumRPM=23000+motor*310;
 // A small residual excitation under load is audible during launch. At rest,
 // gain is zero with no throttle; there is deliberately no idle engine sound.
 const shaft=Math.min(maximumRPM/60,Math.max(14,wheel*ratio+load*9));
 const detune=1+((index%5)-2)*.0018;
 out.rpm=shaft*60;out.wheelHz=wheel;out.shaftHz=Math.min(sampleRate*.042,shaft*doppler*detune);
 out.meshHz=Math.min(sampleRate*.23,out.shaftHz*(9+(chassis%2)));
 out.motion=clamp(speed/.45);out.load=load;out.skid=skid;out.brushless=brushless;
 out.motorCutoff=Math.min(sampleRate*.38,1400+presence*(1300+speed*410+load*850));
 out.airCutoff=Math.min(sampleRate*.40,1100+presence*7200);
 out.motorGain=(.012*out.motion+.042*load)*(brushless?.83:1);
 out.rotorGain=(.0035*out.motion+.004*load);
 out.gearGain=out.motion*(.018+.020*load);
 out.brushGain=out.motion*(.004+.013*load)*(brushless?.16:1);
 out.tyreHz=Math.min(sampleRate*.33,1080+skid*690+speed*45);
 out.tyreGain=skid*.004;out.rubberGain=skid*.050;
 return out;
}

export function slotWaves(context){
 const real=new Float32Array(13),winding=new Float32Array(13),mesh=new Float32Array(5);
 winding[1]=.055;winding[2]=.025;winding[3]=.82;winding[6]=.31;winding[9]=.12;winding[12]=.035;
 mesh[1]=1;mesh[2]=.24;mesh[3]=.075;mesh[4]=.025;
 return {winding:context.createPeriodicWave(real,winding),mesh:context.createPeriodicWave(new Float32Array(5),mesh)};
}

export function seededNoise(context,seconds=2.013,seed=808){
 const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*seconds),context.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;data[i]=seed/2147483648-1;}
 return buffer;
}

// Original modal miniatures: light plastic shell, guide/rail and switch clicks.
// These are synthesized during preparation; no external recording is copied.
export function slotTransients(context){
 const result={};
 for(const kind of ['plastic','rail','switch','earth','rubber']){
  const soft=kind==='earth'||kind==='rubber';
  const duration=kind==='plastic'?.24:kind==='rail'?.13:soft?.11:.075;
  const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate),data=buffer.getChannelData(0);
  const modes=kind==='plastic'?[670,1433,2579]:kind==='rail'?[1260,2831,4690]:kind==='earth'?[380,781,1317]:kind==='rubber'?[260,619,1041]:[870,1943,3217];
  let seed=kind==='plastic'?308:kind==='rail'?908:1308,previous=0,peak=0,mean=0;
  for(let i=0;i<data.length;i++){
   const time=i/context.sampleRate;seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const white=seed/2147483648-1,high=white-previous*.75;previous=white;
   const attack=Math.min(1,time/.0008),decay=kind==='plastic'?.036:kind==='rail'?.020:.012;
   let value=(soft?.12:.43)*high*Math.exp(-time/(kind==='plastic'?.008:.004));
   for(let j=0;j<modes.length;j++)value+=Math.sin(Math.PI*2*Math.min(context.sampleRate*.40,modes[j])*time)*(.26/(j+1))*Math.exp(-time/(decay/(1+j*.35)));
   if(kind==='plastic')for(const [at,gain] of [[.038,.14],[.079,.062],[.121,.025]])if(time>=at)value+=gain*high*Math.exp(-(time-at)/.009);
   value*=attack;data[i]=value;mean+=value;peak=Math.max(peak,Math.abs(value));
  }
  mean/=data.length;
  for(let i=0;i<data.length;i++)data[i]=(data[i]-mean)/Math.max(.001,peak)*.80*Math.min(1,(data.length-i)/64);
  result[kind]=buffer;
 }
 return result;
}

export function waterContact(track,car){
 if(!track||car.pose?.tunnel)return 0;
 if(track.rainWater){
  const lane=car.change==null?car.lane:null;
  return clamp(track.rainWater.wetnessAt(car.distance,lane)*.65+clamp(track.rainWater.depthAt(car.distance,lane)/3)*.35);
 }
 return track.weather==='rain'?1:0;
}

export function conditionSound(track,car){
 if(!track)return '';
 for(const zone of track.conditions??[]){
  if(car.change==null&&zone.lane!==car.lane)continue;
  const length=track.length;if(!(length>0))continue;
  const distance=((car.distance-zone.start)%length+length)%length;
  if(distance<=zone.length)return zone.type;
 }
 const wet=waterContact(track,car);return wet>.5?'water':wet>.01?'damp':'';
}
