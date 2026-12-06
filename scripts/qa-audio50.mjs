// Isolate the actual v49 throb before changing it: unlike QA41, include the
// default music bus and idle. OfflineAudioContext only, never WebGL or speakers.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const moduleName=process.env.PLAYWRIGHT_MODULE||'playwright';
const {chromium}=await import(moduleName.startsWith('/')?pathToFileURL(moduleName).href:moduleName);
const label=process.argv[2]||'current';if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('Use an alphanumeric label');
const output=process.env.AUDIO50_OUTPUT||'/tmp/slot08-audio50';await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-webgl']});
try{
 const page=await browser.newPage();
 await page.route('http://audio.slot08.test/**',async route=>{
  const file=decodeURIComponent(new URL(route.request().url()).pathname);
  if(file==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Offline sound isolation</title>'});
  if(!file.startsWith('/src/'))return route.abort();
  await route.fulfill({contentType:'text/javascript',body:await readFile(path.join(root,file),'utf8')});
 });
 await page.goto('http://audio.slot08.test/');
 for(const scenario of ['default','effects','music','idle','grid','events']){
  const result=await page.evaluate(async({scenario})=>{
   const {SoundEngine}=await import('/src/audio/sound.js');
   const rate=48000,duration=14,context=new OfflineAudioContext(2,rate*duration,rate);
   let time=0,nodeCount=0;const api=new Proxy(context,{get(target,key){
    if(key==='currentTime')return time;if(key==='state')return 'running';
    if(['close','suspend','resume'].includes(key))return ()=>Promise.resolve();
    const value=Reflect.get(target,key,target);
    if(typeof value==='function')return(...args)=>{if(String(key).startsWith('create'))nodeCount++;return value.apply(target,args);};return value;
   }});
   window.AudioContext=function(){return api;};
   const sound=new SoundEngine();sound.init();sound.enabled=true;
   if(scenario==='effects'||scenario==='events'||scenario==='grid')sound.setVolumes({music:0});
   if(scenario==='music')sound.setVolumes({effects:0});
   const cars=Array.from({length:scenario==='grid'?8:1},(_,i)=>({id:i?'ai-'+i:'player',ai:i>0,chassis:i,upgrades:{},speed:0,throttle:0,skid:0,state:'slotted',finishedAt:null,distance:0,pose:{x:i*.45,y:(i%4)*.29,z:0,angle:0,tunnel:null}}));
   const session={cars,player:cars[0],track:{length:40,weather:'dry',conditions:[]},mode:'race',guidanceEnabled:false,elapsed:0};
   await sound.prepare(session);const prepared=nodeCount;let hits=0,clicks=0;
   const impact=sound.impact.bind(sound);sound.impact=(...args)=>{hits++;return impact(...args);};
   const transient=sound.transient.bind(sound);sound.transient=(kind,...args)=>{if(kind==='switch')clicks++;return transient(kind,...args);};
   for(let frame=0;frame<duration*60;frame++){
    time=frame/60;session.elapsed=time;
    const still=scenario==='idle'||scenario==='events';
    for(let i=0;i<cars.length;i++){
     const car=cars[i];car.speed=still||time<1?0:4;car.throttle=still||time<1?0:.72;car.distance+=car.speed/60;
    }
    if(scenario==='events'){
     const car=cars[0];
     if(frame===120){car.state='derailed';car.crash={contacts:1,lastContact:{serial:1,speed:2.5,material:'road',part:'body'}};}
     if(frame===180){car.crash.contacts=2;car.crash.lastContact={serial:2,speed:1,material:'road',part:'rubber'};}
     if(frame===240){car.state='slotted';car.crash=null;}
     if(frame===360)sound.event('switch');
    }
    sound.update(session,time<12);
   }
   const start=performance.now(),rendered=await context.startRendering();
   const interleaved=new Float32Array(rendered.length*2),channels=[rendered.getChannelData(0),rendered.getChannelData(1)];
   for(let i=0;i<rendered.length;i++){interleaved[2*i]=channels[0][i];interleaved[2*i+1]=channels[1][i];}
   const bytes=new Uint8Array(interleaved.buffer);let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
   return{rate,duration,channels:2,nodeCount,prepared,newNodes:nodeCount-prepared,hits,clicks,musicVolume:sound.musicVolume,renderMs:performance.now()-start,pcm:btoa(binary)};
  },{scenario});
  const pcm=Buffer.from(result.pcm,'base64');delete result.pcm;
  const header=Buffer.alloc(44);header.write('RIFF',0);header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(3,20);header.writeUInt16LE(2,22);header.writeUInt32LE(result.rate,24);header.writeUInt32LE(result.rate*8,28);header.writeUInt16LE(8,32);header.writeUInt16LE(32,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
  await writeFile(path.join(output,label+'-'+scenario+'.wav'),Buffer.concat([header,pcm]));
  await writeFile(path.join(output,label+'-'+scenario+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({scenario,label,...result}));
 }
}finally{await browser.close();}
