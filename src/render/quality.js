export const MOBILE_DISPLAY='(pointer: coarse), (max-width: 650px)';
/** Sample only while no game frames are submitted, for example behind the loader. */
export async function measureDisplayRate(nextFrame=globalThis.requestAnimationFrame){
 if(typeof nextFrame!=='function')return 60;
 const stamps=[];
 await new Promise(resolve=>{
  const next=time=>{stamps.push(time);if(stamps.length<16)nextFrame(next);else resolve();};nextFrame(next);
 });
 // Require a steady cadence: isolated missed frames must not lower the target.
 const intervals=stamps.slice(1).map((time,i)=>time-stamps[i]).filter(dt=>dt>0).sort((a,b)=>a-b);
 if(!intervals.length)return 60;
 const step=intervals[Math.floor(intervals.length*.20)];
 return step<9.15?120:step<10.55?100:step<13?90:step<23?60:30;
}
// Keep the full WebGL renderer on accelerated mobile GPUs. A software GPU
// can accept WebGL2 yet take seconds to paint a single grid frame.
export function mobileRaceContext(canvas,{smooth=false}={}){
 // The filmed picture arrives on the canvas already smooth. A multisampled
 // canvas would only store every pixel four times: 250 MB on a phone.
 const context=canvas.getContext('webgl2',{alpha:false,antialias:smooth,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
 if(!context)return null;
 const info=context.getExtension('WEBGL_debug_renderer_info');
 const driver=info?context.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
 if(/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver/i.test(driver)){
  context.getExtension('WEBGL_lose_context')?.loseContext();
  return null;
 }
 return context;
}
export const GRAPHICS_PROFILES=Object.freeze({
 photo:{name:'Fotografica',fps:60,adaptive:true,pixels:4_200_000,mobilePixels:1_300_000,dpr:2,shadow:2048,mobileShadow:1024,probe:256,anisotropy:16},
 race60:{name:'Gara fluida',fps:120,adaptive:true,pixels:1600000,mobilePixels:1050000,dpr:1.5,shadow:512,mobileShadow:512,probe:128,anisotropy:4},
 mobile60:{name:'Mobile QHD',fps:60,adaptive:true,pixels:3686400,mobilePixels:3686400,dpr:4,shadow:1024,mobileShadow:768,probe:128,anisotropy:8},
 auto:{name:'Adattiva',fps:120,adaptive:true,pixels:8_294_400,mobilePixels:3_200_000,dpr:3,shadow:1536,mobileShadow:1024,probe:256,anisotropy:16},
 performance:{name:'Fluidità',fps:120,adaptive:true,pixels:2_600_000,mobilePixels:1_800_000,dpr:2,shadow:1024,mobileShadow:512,probe:128,anisotropy:4},
 quality:{name:'Dettaglio',fps:60,adaptive:true,pixels:8_294_400,mobilePixels:4_200_000,dpr:3,shadow:2048,mobileShadow:1536,probe:256,anisotropy:16},
 ultra:{name:'4K / 120 adattivo',fps:120,adaptive:true,pixels:8_294_400,mobilePixels:8_294_400,dpr:4,minScale:.40,shadow:2048,mobileShadow:1536,probe:512,anisotropy:16}
});
const mobileProfiles=new Map();
export function profileFor(id,{mobile=false}={}){
 const base=GRAPHICS_PROFILES[id]??GRAPHICS_PROFILES.auto;
 if(!mobile)return base;
 if(!mobileProfiles.has(base))mobileProfiles.set(base,id==='ultra'
  // Above .58 the scene already has nine tenths of the glass: the rest only warms the phone.
  ?{...base,fps:60,floor:50,initialScale:.40,minScale:.28,topScale:.58,rest:60,mobileShadow:1024,probe:256,anisotropy:16}
  :{...base,adaptive:true,dpr:Math.min(2,base.dpr),mobilePixels:Math.min(base.mobilePixels,['race60','performance'].includes(id)?800000:1050000),mobileShadow:512,anisotropy:Math.min(8,base.anisotropy)});
 return mobileProfiles.get(base);
}
export function renderSize({width,height,dpr=1,mobile=false,profile='auto',scale=1,maxSize=8192}){
 const p=profileFor(profile,{mobile}),budget=mobile?p.mobilePixels:p.pixels;
 if(!(width>0&&height>0))return {width:1,height:1,ratio:1};
 const native=profile==='mobile60'&&!mobile?2560/Math.max(width,height):profile==='ultra'?3840/Math.max(width,height):Math.min(dpr,p.dpr);
 const maximum=Math.min(native,Math.sqrt(budget/(width*height)),maxSize/Math.max(width,height));
 const ratio=maximum*Math.max(p.minScale??.55,Math.min(1,scale));
 return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),ratio};
}
/** The picture leaves with exactly the pixels of the phone's glass: more would be
 * thrown away by the screen, after paying for them in heat. The 3D scene behind
 * it is drawn at the governor's own size and rebuilt sharp. Only when even the
 * smallest scene misses 50 fps does the output come down, in two steps. */
export function outputSize({width,height,dpr=1,relief=0,maxSize=8192}){
 const long=Math.max(width,height),full=Math.min(3840/long,Math.sqrt(8_294_400/(width*height)),maxSize/long);
 const ratio=Math.min(full,relief<1?Math.max(1,dpr):relief<2?Math.max(1,dpr*.8):1680/long);
 return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),ratio};
}
export class QualityGovernor{
 constructor(profile='auto',{mobile=false}={}){this.mobile=mobile;this.setProfile(profile);}
 setProfile(profile){this.id=GRAPHICS_PROFILES[profile]?profile:'auto';this.profile=profileFor(this.id,{mobile:this.mobile});this.scale=this.profile.initialScale??1;this.relief=0;this.ceiling=this.profile.topScale??1;this.calm=0;this.floorMisses=0;this.steady=0;this.trial=0;this.patience=6;this.cut=this.sharp=null;this.reset();}
 setDisplayRate(hz){this.displayHz=Math.max(30,Math.min(120,hz));this.reset();}
 reset(){this.seconds=0;this.frames=0;this.cost=0;this.goodWindows=0;this.cadence=[];this.samples=0;this.observedHz=this.displayHz??60;this.longFrames=0;}
 sample(dt,costMs){
  if(!(dt>0&&Number.isFinite(dt)))return false;
  // A single long gap can be a tab switch or asset upload. Repeated gaps
  // on a saturated GPU must still drive the adaptive resolution down.
  if(dt>=.5){
    this.longFrames++;
    if(this.longFrames===1)return false;
    dt=Math.min(dt,1);
  }else this.longFrames=0;
  this.cadence.push(dt);if(this.cadence.length>180)this.cadence.shift();
  if(this.cadence.length>=30&&++this.samples%30===0){const sorted=[...this.cadence].sort((a,b)=>a-b),fast=sorted[Math.floor(sorted.length*.10)];this.observedHz=this.displayHz??(fast<.00915?120:fast<.01055?100:fast<.014?90:60);}
  this.seconds+=dt;this.frames++;this.cost+=costMs;
  // React to sustained misses in the mobile 60 fps preset before spending seconds at full resolution.
  const slowMobile=(this.mobile||this.id==='mobile60')&&this.frames>=8&&this.seconds/this.frames>1/(Math.min(this.profile.fps,this.displayHz??60)*.75);
  const racePriority=this.id==='race60';
  const windowSeconds=racePriority?.5:slowMobile?.75:this.mobile?1.5:this.id==='auto'?1:3;
  if(this.seconds<windowSeconds)return false;
  this.fps=this.frames/this.seconds;this.renderMs=this.cost/this.frames;
  const target=Math.min(this.profile.fps,this.observedHz),budget=1000/target,old=this.scale;
  if(this.profile.floor&&this.profile.adaptive)return this.hold(target,budget);
  if(this.profile.adaptive){
   if(this.fps<target*(racePriority?.94:.82)||this.renderMs>budget*.88){this.scale=Math.max(this.profile.minScale??.55,this.scale-.12);this.goodWindows=0;}
   else if(this.fps>target*.95&&this.renderMs<budget*.55){
    // Keep the conservative first frame, then recover car detail promptly on
    // a device that has measured headroom. High resolutions retain hysteresis;
    // missed presentation frames still use the faster downward path above.
    const mobileUltra=this.mobile&&this.id==='ultra',windows=mobileUltra&&this.scale<.76?1:racePriority?12:this.id==='ultra'?2:3;
    if(++this.goodWindows>=windows){this.scale=Math.min(1,this.scale+(mobileUltra?.12:this.id==='ultra'?.08:.04));this.goodWindows=0;}
   }
   else this.goodWindows=0;
  }
  this.seconds=0;this.frames=0;this.cost=0;return Math.abs(old-this.scale)>.001;
 }
 /** Phones: never settle under the floor. A miss is answered in one step sized
  * to the miss; a size that failed is not tried again for eight seconds. */
 hold(target,budget){
  // A busy processor is not helped by a blurrier picture: stop earlier there.
  const old=this.scale,relief=this.relief,floor=Math.min(this.profile.floor+4,target*.9),min=this.renderMs>budget*.8?Math.max(this.profile.minScale,Math.min(this.scale,.45)):this.profile.minScale;
  // The 4K picture returns by itself once the phone has kept pace for a while.
  // A return that fails doubles the wait, so the picture never flickers.
  this.trial=Math.max(0,this.trial-this.seconds);
  this.steady=this.relief&&this.fps>target*.95&&this.renderMs<budget*.75?this.steady+this.seconds:0;
  if(this.steady>=this.patience){this.relief--;this.steady=0;this.trial=10;}
  this.calm+=this.seconds;if(this.calm>(this.profile.rest??8)){this.ceiling=this.profile.topScale??1;this.calm=0;}
  if(this.fps<floor||this.renderMs>budget*.88){
   this.goodWindows=0;
   // Two cuts in a row that bought no speed: the pixels were not the problem.
   // Give the detail back and leave it alone for a while. Below 40 fps speed
   // always comes first.
   if(this.cut&&this.fps>=40&&this.fps<this.cut.fps*1.07){if(++this.cut.tries>=2){this.scale=this.cut.scale;this.sharp={scale:this.cut.scale,left:20};this.cut=null;}}
   else this.cut=null;
   if(this.sharp&&(this.sharp.left-=this.seconds)<=0)this.sharp=null;
   if(this.scale>Math.max(min,this.sharp?.scale??0)+.001){if(!this.cut)this.cut={scale:this.scale,fps:this.fps,tries:0};if(this.scale>.55)this.ceiling=this.scale-.06;this.calm=0;this.scale=Math.max(min,Math.min(this.scale-.12,this.scale*Math.sqrt(Math.max(.25,this.fps/target))));}
   else if(this.fps<floor&&++this.floorMisses>=2&&this.relief<2){this.relief++;this.floorMisses=0;this.patience=this.trial>0?Math.min(96,this.patience*2):6;this.trial=0;}
  }else{
   this.floorMisses=0;
   if(this.fps>target*.95&&this.renderMs<budget*.70&&this.scale<this.ceiling){if(++this.goodWindows>=(this.scale<.76?1:2)){this.scale=Math.min(1,this.ceiling,this.scale+.12);this.goodWindows=0;}}
   else this.goodWindows=0;
  }
  this.seconds=0;this.frames=0;this.cost=0;return Math.abs(old-this.scale)>.001||relief!==this.relief;
 }
}
