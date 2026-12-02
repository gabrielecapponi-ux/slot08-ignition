// Run the dev server first. Optional: PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.js
// SLOT08_URL defaults to http://127.0.0.1:4173/. No dependency is installed by this script.
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const moduleName=process.env.PLAYWRIGHT_MODULE||'playwright';
const playwright=(await import(moduleName.startsWith('/')?pathToFileURL(moduleName).href:moduleName)).default;
import {readFileSync,writeFileSync} from 'node:fs';
const tag=process.argv[2]||'current';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Use a simple alphanumeric output label.');
const root=fileURLToPath(new URL('../',import.meta.url));
const url=new URL('?gara=hyper&grafica=photo',process.env.SLOT08_URL||'http://127.0.0.1:4173/').href;
const browser=await playwright.chromium.launch({headless:true,channel:'chrome'}),context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}),page=await context.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.addInitScript(()=>{
 localStorage.setItem('slot08.audio','on');window.__audioRows=[];window.__renderFrames=[];window.__longTasks=[];
 document.addEventListener('keydown',()=>{window.__keyAt??=performance.now();},{capture:true});
 new PerformanceObserver(list=>{for(const t of list.getEntries())window.__longTasks.push({start:t.startTime,duration:t.duration});}).observe({type:'longtask',buffered:true});
 const Native=window.AudioContext;window.AudioContext=class extends Native{
  constructor(...args){const at=performance.now();super(...args);window.__audioRows.push({kind:'AudioContext.constructor',at,ms:performance.now()-at,state:this.state});}
  resume(){const at=performance.now(),p=super.resume();window.__audioRows.push({kind:'AudioContext.resume.sync',at,ms:performance.now()-at});p.then(()=>window.__audioRows.push({kind:'AudioContext.resume.resolved',at,ms:performance.now()-at,state:this.state}));return p;}
 };
});
await page.route('**/src/audio/sound.js*',r=>r.fulfill({contentType:'application/javascript',body:readFileSync(root+'/src/audio/sound.js','utf8')+`\nfor(const method of ['init','voice','update','toggle']){const fn=SoundEngine.prototype[method];SoundEngine.prototype[method]=function(...args){const fresh=method!=='voice'||!this.voices.has(args[0]),at=performance.now(),count=this.voices.size;const result=fn.apply(this,args);if(fresh)window.__audioRows.push({kind:'SoundEngine.'+method,at,ms:performance.now()-at,voicesBefore:count,voicesAfter:this.voices.size,id:method==='voice'?args[0]:undefined});if(method==='toggle')result.then(()=>window.__audioRows.push({kind:'SoundEngine.toggle.resolved',at,ms:performance.now()-at,enabled:this.enabled}));return result;};}\n`}));
await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:readFileSync(root+'/src/main.js','utf8').replace('graphics3D=true;','graphics3D=true;window.__render=renderer;const originalRender=renderer.render.bind(renderer);renderer.render=(...args)=>{const at=performance.now();originalRender(...args);window.__renderFrames.push({at,ms:performance.now()-at});};').replace('window.slot08=Object.freeze(','window.__sound=sound;window.slot08=Object.freeze(')}));
try{
 await page.goto(url);await page.waitForFunction(()=>window.slot08?.snapshot().status==='running'&&!slot08.snapshot().loading.active);
 const preActivation=await page.evaluate(()=>({enabled:__sound.enabled,state:__sound.context?.state,voices:__sound.voices.size,resumeCalls:__audioRows.filter(r=>r.kind==='AudioContext.resume.sync').length}));await page.keyboard.down('Space');await page.waitForTimeout(6000);await page.keyboard.up('Space');
 const data=await page.evaluate(()=>({keyAt:window.__keyAt,audioRows:window.__audioRows,frames:window.__renderFrames.filter(f=>f.at>window.__keyAt-100),longTasks:window.__longTasks.filter(t=>t.start>window.__keyAt-100),snapshot:slot08.snapshot(),audio:{state:__sound.context?.state,enabled:__sound.enabled,voices:__sound.voices.size}}));data.errors=errors;data.preActivation=preActivation;if(process.env.QA_RAW_OUTPUT)writeFileSync(resolve(process.env.QA_RAW_OUTPUT),JSON.stringify(data,null,2)+'\n');
 const important=data.audioRows.filter(r=>r.kind!=='SoundEngine.update'||r.voicesAfter!==r.voicesBefore||r.ms>5);const updates=data.audioRows.filter(r=>r.kind==='SoundEngine.update'&&r.at>=data.keyAt);const gaps=data.frames.slice(1).map((f,i)=>f.at-data.frames[i].at);const summary={environment:{browser:'Chrome headless',viewportCSS:[390,844],deviceScaleFactor:3,physicalPhone:false,audioPreference:'on',input:'first Space keydown',requestedHoldMs:6000},preActivation,keyAt:data.keyAt,important,firstFrames:data.frames.filter(f=>f.at>=data.keyAt).slice(0,8),longTasks:data.longTasks,update:{max:Math.max(...updates.map(v=>v.ms)),mean:updates.reduce((a,b)=>a+b.ms,0)/updates.length},maxFrameGap:Math.max(...gaps),render:data.snapshot.render,audio:data.audio,errors};writeFileSync(resolve(root,'docs','audio39-'+tag+'.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
}finally{await context.close();await browser.close();}process.exit(0);
