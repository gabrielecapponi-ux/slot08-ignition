// CPU-only Web Audio rendering. No physical device, WebGL, GPU or npm install.
// PLAYWRIGHT_MODULE=/absolute/path/playwright/index.js node scripts/qa-audio41.mjs label
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const moduleName=process.env.PLAYWRIGHT_MODULE||'playwright';
const {chromium}=await import(moduleName.startsWith('/')?pathToFileURL(moduleName).href:moduleName);
const label=process.argv[2]||'current';if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('Use an alphanumeric label');
const output=process.env.AUDIO41_OUTPUT||'/tmp/slot08-audio41';await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
const cases=['solo','grid','events'];
try{
 const page=await browser.newPage();
 await page.route('http://audio.slot08.test/**',async route=>{
  const file=decodeURIComponent(new URL(route.request().url()).pathname);
  if(file==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Offline slot audio probe</title>'});
  if(!file.startsWith('/src/'))return route.abort();
  await route.fulfill({contentType:'text/javascript',body:await readFile(path.join(root,file),'utf8')});
 });
 await page.goto('http://audio.slot08.test/');
 for(const scenario of cases){
  const result=await page.evaluate(async({scenario})=>{
   const {SoundEngine}=await import('/src/audio/sound.js');
   const rate=48000,duration=12,context=new OfflineAudioContext(2,rate*duration,rate);
   let time=0,nodeCount=0,nodeDuringDrive=0;const api=new Proxy(context,{get(target,key){
    if(key==='currentTime')return time;
    if(key==='state')return 'running';
    if(key==='close'||key==='suspend'||key==='resume')return ()=>Promise.resolve();
    const value=Reflect.get(target,key,target);
    if(typeof value==='function')return(...args)=>{if(String(key).startsWith('create'))nodeCount++;return value.apply(target,args);};
    return value;
   }});
   window.AudioContext=function(){return api;};
   const sound=new SoundEngine();sound.init();sound.enabled=true;sound.setVolumes({music:0,effects:.75});
   const cars=Array.from({length:scenario==='grid'?8:1},(_,i)=>({id:i?'ai-'+i:'player',ai:i>0,chassis:i,upgrades:{motor:0,grip:0,gearing:0,brush:0},speed:0,throttle:0,skid:0,state:'slotted',finishedAt:null,distance:0,pose:{x:0,y:0,z:0,angle:0,tunnel:null}}));
   const session={cars,player:cars[0],track:{length:40,weather:'dry',conditions:[]},mode:'time',guidanceEnabled:false,elapsed:0};
   await sound.prepare(session);const prepared=nodeCount;const controls=[];
   for(let frame=0;frame<duration*60;frame++){
    time=frame/60;session.elapsed=time;let active=time<10.7;
    let speed=time<1?0:time<3?(time-1)*2:time<4.5?4:time<6?4-(time-4.5)*1.6:time<6.7?1.6+(time-6)*2:time<7.7?0:Math.min(4.4,(time-7.7)*2.1);
    const throttle=time<1||time>=4.5&&time<6||time>=6.7&&time<7.7?0:time<3?1:.72;
    for(let i=0;i<cars.length;i++){
      const car=cars[i];car.speed=speed*(i?1.02+i*.012:1);car.throttle=throttle;car.skid=time>6.1&&time<6.7?.65:0;car.state=time>=6.7&&time<7.7?'derailed':'slotted';car.distance+=car.speed/60;
      car.pose={x:i?12-(time*2.7)+i*.55:0,y:i?((i%3)-1)*.25:0,z:0,angle:0,tunnel:time>9.2&&time<10.6?{id:0}:null};
      if(car.state==='derailed'){
       car.crash??={...car.pose,contacts:0,lastContact:null};
       if(time>=7){car.crash.contacts=1;car.crash.lastContact={serial:1,speed:2.8,material:i%2?'earth':'road',part:'body'};}
      }else car.crash=null;
    }
    if(scenario==='events'){active=true;for(const car of cars){car.speed=0;car.throttle=0;car.skid=0;car.state='slotted';car.crash=null;}if(frame===60||frame===240||frame===420)sound.impact(frame===60?.35:frame===240?.7:1);if(frame===180||frame===360||frame===540)sound.event('switch');}
    const before=nodeCount;sound.update(session,active);nodeDuringDrive+=nodeCount-before;
    if(frame%30===0)controls.push({time,speed,throttle,engine:sound.voices.get('player')?.drive?.shaftHz??sound.voices.get('player')?.engine.o.frequency.value,gear:sound.voices.get('player')?.drive?.meshHz??sound.voices.get('player')?.gear.o.frequency.value});
   }
   const started=performance.now(),rendered=await context.startRendering();
   const interleaved=new Float32Array(rendered.length*2),channels=[rendered.getChannelData(0),rendered.getChannelData(1)];
   for(let i=0;i<rendered.length;i++){interleaved[2*i]=channels[0][i];interleaved[2*i+1]=channels[1][i];}
   const bytes=new Uint8Array(interleaved.buffer);let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
   return {rate,duration,channels:2,nodeCount,prepared,nodeDuringDrive,renderMs:performance.now()-started,pcm:btoa(binary),controls};
  },{scenario});
  const pcm=Buffer.from(result.pcm,'base64');delete result.pcm;
  // IEEE float WAV preserves the measured signal before any playback conversion.
  const header=Buffer.alloc(44);header.write('RIFF',0);header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(3,20);header.writeUInt16LE(2,22);header.writeUInt32LE(result.rate,24);header.writeUInt32LE(result.rate*8,28);header.writeUInt16LE(8,32);header.writeUInt16LE(32,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
  await writeFile(path.join(output,label+'-'+scenario+'.wav'),Buffer.concat([header,pcm]));
  await writeFile(path.join(output,label+'-'+scenario+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({scenario,label,...result,controls:undefined}));
 }
}finally{await browser.close();}
