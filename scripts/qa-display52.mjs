import {writeFile} from 'node:fs/promises';
import {QualityGovernor,renderSize,measureDisplayRate} from '../src/render/quality.js';
import {FixedLoop} from '../src/core/loop.js';

const cases=[];
for(const hz of [30,60,90,120]){
 let time=0;
 const measured=await measureDisplayRate(callback=>{time+=1000/hz;callback(time);});
 const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(measured);
 const buffer=()=>renderSize({width:390,height:844,mobile:true,dpr:3,profile:'ultra',scale:q.scale});
 const initial={scale:q.scale,...buffer()},changes=[];
 for(let frame=1;frame<=hz*30;frame++)if(q.sample(1/hz,2))changes.push({seconds:frame/hz,scale:q.scale});
 const stable={scale:q.scale,...buffer()};
 let ticks=0,frames=0;const loop=new FixedLoop(()=>ticks++,()=>frames++);loop.setRenderRate(q.profile.fps);
 for(let i=0;i<=hz*3;i++)loop.frame(i*1000/hz);
 const overload=[];
 for(let frame=1;frame<=hz/2*6;frame++)if(q.sample(2/hz,2))overload.push({seconds:frame/(hz/2),scale:q.scale});
 cases.push({providedRafHz:hz,calibratedHz:measured,initial,stable,scaleChanges:changes,scheduler:{seconds:3,frames,physicsTicks:ticks},overload:{providedFps:hz/2,cpuMs:2,changes:overload,finalScale:q.scale,...buffer()}});
}
const report={method:'CPU-only deterministic requestAnimationFrame timestamps and QualityGovernor samples. These are control-system checks, not measured GPU or phone performance.',renderer:'Three.js r180; quality algorithm unchanged from release51',profile:'ultra mobile,390x844,DPR3',headroomInput:'30 seconds at calibrated cadence with2ms submitted CPU work/frame',overloadInput:'6seconds at half calibrated cadence with2ms CPU work/frame; models presentation misses despite cheap CPU submission',limits:'No claim of physical iPhone120fps or simultaneous4K120 rendering. Actual GPU, thermals and browser scheduling still determine attainable output.',cases};
const output=process.argv[2];if(output)await writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({cases:cases.map(c=>({hz:c.calibratedHz,initial:[c.initial.width,c.initial.height],stable:[c.stable.width,c.stable.height],secondsToFull:c.scaleChanges.find(s=>s.scale===1)?.seconds,overloadScale:c.overload.finalScale,scheduler:c.scheduler})),output},null,2));
