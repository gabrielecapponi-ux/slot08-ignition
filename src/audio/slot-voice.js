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
 out.motorCutoff=Math.min(sampleRate*.38,900+presence*(650+speed*120+load*280));
 out.airCutoff=Math.min(sampleRate*.40,950+presence*2850);
 // A stalled/parked model has no atmospheric idle. At launch the motion gate
 // opens continuously, without the former low-frequency excitation at rest.
 const rotating=clamp(speed/.12);
 out.motorGain=(.010*out.motion+.031*load)*rotating*(brushless?.83:1);
 out.rotorGain=(.0045*out.motion+.005*load)*rotating;
 out.gearGain=out.motion*(.004+.005*load);
 out.brushGain=out.motion*(.002+.006*load)*(brushless?.16:1);
 out.tyreHz=Math.min(sampleRate*.33,1080+skid*690+speed*45);
 out.tyreGain=skid*.0012*rotating;out.rubberGain=skid*.037*rotating;
 return out;
}

export function slotWaves(context){
 const real=new Float32Array(13),winding=new Float32Array(13),mesh=new Float32Array(5);
 // The rotor body stays audible; the commutator and tooth orders add texture
 // without a dominant sustained whistle. Frequencies still follow real speed.
 winding[1]=.55;winding[2]=.18;winding[3]=.28;winding[6]=.045;winding[9]=.012;winding[12]=.004;
 mesh[1]=1;mesh[2]=.12;mesh[3]=.025;mesh[4]=.008;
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
  let seed=kind==='plastic'?308:kind==='rail'?908:1308,previous=0,peak=0,mean=0,low=0,low2=0;
  const pole=1-Math.exp(-2*Math.PI*3400/context.sampleRate);
  for(let i=0;i<data.length;i++){
   const time=i/context.sampleRate;seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const white=seed/2147483648-1,high=white-previous*.75;previous=white;
   const attack=Math.min(1,time/.0018),decay=kind==='plastic'?.030:kind==='rail'?.015:.012;
   let value=(soft?.10:.20)*high*Math.exp(-time/(kind==='plastic'?.007:.003));
   for(let j=0;j<modes.length;j++)value+=Math.sin(Math.PI*2*Math.min(context.sampleRate*.40,modes[j])*time)*(.26/(j+1))*Math.exp(-time/(decay/(1+j*.35)));
   if(kind==='plastic')for(const [at,gain] of [[.038,.14],[.079,.062],[.121,.025]])if(time>=at)value+=gain*high*Math.exp(-(time-at)/.009);
   value*=attack;low+=pole*(value-low);low2+=pole*(low-low2);value=low2;
   data[i]=value;mean+=value;peak=Math.max(peak,Math.abs(value));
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
