export const MOBILE_DISPLAY='(pointer: coarse), (max-width: 650px)';
/** Sample only while no game frames are submitted, for example behind the loader. */
export async function measureDisplayRate(nextFrame=globalThis.requestAnimationFrame){
 if(typeof nextFrame!=='function')return 60;
 const stamps=[];
 await new Promise(resolve=>{
  const next=time=>{stamps.push(time);if(stamps.length<8)nextFrame(next);else resolve();};nextFrame(next);
 });
 // Require a steady cadence: isolated missed frames must not lower the target.
 return stamps.slice(1).every((time,i)=>time-stamps[i]>28&&time-stamps[i]<38)?30:60;
}
// Keep the full WebGL renderer on accelerated mobile GPUs. A software GPU
// can accept WebGL2 yet take seconds to paint a single grid frame.
export function mobileRaceContext(canvas){
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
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
 ultra:{name:'4K / 120',fps:120,adaptive:false,pixels:8_294_400,mobilePixels:8_294_400,dpr:4,shadow:2048,mobileShadow:1536,probe:512,anisotropy:16}
});
const mobileProfiles=new Map();
export function profileFor(id,{mobile=false}={}){
 const base=GRAPHICS_PROFILES[id]??GRAPHICS_PROFILES.auto;
 if(!mobile)return base;
 if(!mobileProfiles.has(base))mobileProfiles.set(base,{...base,fps:60,adaptive:true,dpr:Math.min(2,base.dpr),mobilePixels:Math.min(base.mobilePixels,['race60','performance'].includes(id)?800000:1050000),mobileShadow:512,anisotropy:Math.min(8,base.anisotropy)});
 return mobileProfiles.get(base);
}
export function renderSize({width,height,dpr=1,mobile=false,profile='auto',scale=1,maxSize=8192}){
 const p=profileFor(profile,{mobile}),budget=mobile?p.mobilePixels:p.pixels;
 if(!(width>0&&height>0))return {width:1,height:1,ratio:1};
 const native=profile==='mobile60'&&!mobile?2560/Math.max(width,height):p===GRAPHICS_PROFILES.ultra?3840/Math.max(width,height):Math.min(dpr,p.dpr);
 const maximum=Math.min(native,Math.sqrt(budget/(width*height)),maxSize/Math.max(width,height));
 const ratio=maximum*Math.max(.55,Math.min(1,scale));
 return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),ratio};
}
export class QualityGovernor{
 constructor(profile='auto',{mobile=false}={}){this.mobile=mobile;this.setProfile(profile);}
 setProfile(profile){this.id=GRAPHICS_PROFILES[profile]?profile:'auto';this.profile=profileFor(this.id,{mobile:this.mobile});this.scale=1;this.reset();}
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
  if(this.cadence.length>=30&&++this.samples%30===0){const sorted=[...this.cadence].sort((a,b)=>a-b),fast=sorted[Math.floor(sorted.length*.10)];this.observedHz=Math.min(this.displayHz??120,fast<.00915?120:fast<.01055?100:fast<.014?90:60);}
  this.seconds+=dt;this.frames++;this.cost+=costMs;
  // React to sustained misses in the mobile 60 fps preset before spending seconds at full resolution.
  const slowMobile=(this.mobile||this.id==='mobile60')&&this.frames>=8&&this.seconds/this.frames>1/45;
  const racePriority=this.id==='race60';
  const windowSeconds=racePriority?.5:slowMobile?.75:this.mobile?1.5:this.id==='auto'?1:3;
  if(this.seconds<windowSeconds)return false;
  this.fps=this.frames/this.seconds;this.renderMs=this.cost/this.frames;
  const target=Math.min(this.profile.fps,this.observedHz),budget=1000/target,old=this.scale;
  if(this.profile.adaptive){
   if(this.fps<target*(racePriority?.94:.82)||this.renderMs>budget*.88){this.scale=Math.max(.55,this.scale-.12);this.goodWindows=0;}
   else if(this.fps>target*.95&&this.renderMs<budget*.55){if(++this.goodWindows>=(racePriority?12:3)){this.scale=Math.min(1,this.scale+.04);this.goodWindows=0;}}
   else this.goodWindows=0;
  }
  this.seconds=0;this.frames=0;this.cost=0;return Math.abs(old-this.scale)>.001;
 }
}
