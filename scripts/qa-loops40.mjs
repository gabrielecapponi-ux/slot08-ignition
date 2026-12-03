// Start the dev server first. Optional: PLAYWRIGHT_MODULE=/path/to/playwright/index.js
// SLOT08_URL defaults to http://127.0.0.1:4173/. QA_BASE_REF routes an older main/rig
// for the control/camera comparison; other modules still come from the current server.
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)),tag=process.argv[2]||'current';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw new Error('Use an alphanumeric output label.');
const base=process.env.QA_BASE_REF||null;
const source=file=>base?execFileSync('git',['show',`${base}:${file}`],{cwd:root,encoding:'utf8'}):readFileSync(resolve(root,file),'utf8');
const moduleName=process.env.PLAYWRIGHT_MODULE||'playwright';
const playwright=(await import(moduleName.startsWith('/')?pathToFileURL(moduleName).href:moduleName)).default;
const url=new URL('?gara=hyper&grafica=photo',process.env.SLOT08_URL||'http://127.0.0.1:4173/').href;
const browser=await playwright.chromium.launch({headless:true,channel:'chrome'}),raw={};
const screenshotDir=process.env.QA_SCREENSHOTS?resolve(process.env.QA_SCREENSHOTS):null;
if(screenshotDir)mkdirSync(screenshotDir,{recursive:true});
try{
 for(const mode of ['masone','riviera']){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  try{
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');localStorage.setItem('slot08.hazards','off');});
   let main=source('src/main.js');
   main=main.replaceAll("session.reset('grandprix');",`session.configure({difficulty:'club',upgrades:{}});session.reset('${mode}');`);
   main=main.replace('graphics3D=true;',`graphics3D=true;window.__render=renderer;window.__frames=[];const originalRender=renderer.render.bind(renderer);renderer.render=(...args)=>{const at=performance.now();originalRender(...args);const m=renderer.cars.get(session.player.id);const center=m?m.localToWorld(m.userData.bodyBounds.getCenter(new renderer.camera.position.constructor())):null;const dist=center?renderer.camera.position.distanceTo(center):null;const projected=center?.project(renderer.camera);window.__frames.push({at,cost:performance.now()-at,simulationTime:session.elapsed,status:session.status,state:session.player.state,distance:session.player.distance,speed:session.player.speed,loop:!!session.player.pose.loopMetric,slowMotion:session.slowMotionActive,cameraDistance:dist,screen:projected?{x:projected.x,y:projected.y}:null,calls:renderer.renderer.info.render.calls,triangles:renderer.renderer.info.render.triangles});};`);
   main=main.replace('window.slot08=Object.freeze(','window.__session=session;window.__loop=loop;window.slot08=Object.freeze(');
   if(!main.includes('window.__loop=loop'))throw new Error('Instrumentation anchor changed; update this probe.');
   await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:main}));
   if(base)await page.route('**/src/camera/rig.js*',r=>r.fulfill({contentType:'application/javascript',body:source('src/camera/rig.js')}));
   await page.goto(url);await page.waitForFunction(()=>window.slot08?.snapshot().status==='running'&&!slot08.snapshot().loading.active);
   await page.evaluate(()=>window.__frames=[]);await page.keyboard.down('Space');
   await page.waitForFunction(()=>__session.player.distance>=__session.track.base.loopZone.end+.9||__session.player.crashes>0);
   await page.keyboard.up('Space');
   raw[mode]=await page.evaluate(()=>({frames:__frames,zone:__session.track.base.loopZone,snapshot:slot08.snapshot()}));raw[mode].errors=errors;
   if(screenshotDir){
    await page.screenshot({path:resolve(screenshotDir,`${tag}-${mode}-exit.png`)});
    // Staged crown poses inspect occlusion/orientation, not timing. The live run above is unchanged.
    await page.evaluate(()=>{__loop.stop();const car=__session.player,z=__session.track.base.loopZone;car.distance=z.start+z.span*.5;car.pose=__session.track.pose(car.distance,car.lane);car.previousDistance=car.distance;car.previousPose=car.pose;car.speed=3;__render.rig.initial=true;const draw=()=>{__render.render(__session,1);window.__posePreviewRAF=requestAnimationFrame(draw);};draw();});
    await page.screenshot({path:resolve(screenshotDir,`${tag}-${mode}-crown-portrait.png`)});
    await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{__render.resize();__render.rig.initial=true;const draw=()=>{__render.render(__session,1);window.__posePreviewRAF=requestAnimationFrame(draw);};draw();});
    await page.screenshot({path:resolve(screenshotDir,`${tag}-${mode}-crown-landscape.png`)});
   }
  }finally{await context.close();}
 }
}finally{await browser.close();}
export function summarize(data){
 const frames=data.frames.filter(f=>f.status==='running'),loop=frames.filter(f=>f.loop),gaps=frames.slice(1).map((f,i)=>f.at-frames[i].at);
 const start=frames[0].at,indices=new Set([0,frames.length-1]);
 for(let i=0;i<frames.length;i++)if(i%30===0||frames[i].slowMotion!==frames[i-1]?.slowMotion||frames[i].loop!==frames[i-1]?.loop)indices.add(i);
 return {frames:frames.length,fps:1000*(frames.length-1)/(frames.at(-1).at-start),loopFrames:loop.length,
  loopWallSeconds:(loop.at(-1).at-loop[0].at)/1000,loopSimulationSeconds:loop.at(-1).simulationTime-loop[0].simulationTime,
  loopMinSpeed:Math.min(...loop.map(f=>f.speed)),loopCameraMax:Math.max(...loop.map(f=>f.cameraDistance)),
  renderCpuMaxMs:Math.max(...frames.map(f=>f.cost)),frameGapMaxMs:Math.max(...gaps),slowMotionFrames:frames.filter(f=>f.slowMotion).length,
  centerMaxNDC:Math.max(...frames.flatMap(f=>f.screen?[Math.abs(f.screen.x),Math.abs(f.screen.y)]:[])),
  crashes:data.snapshot.cars[0].crashes,errors:data.errors,zone:data.zone,render:data.snapshot.render,
  sampledFrames:[...indices].sort((a,b)=>a-b).map(i=>({...frames[i],at:frames[i].at-start}))};
}
const result={environment:{browser:'Chrome headless, real host GPU',viewportCSS:[390,844],deviceScaleFactor:3,physicalPhone:false,
 audioPreference:'off',hazardsPreference:'off',throttle:1,difficulty:'club',upgrades:{},sourceRef:base||'working tree',
 note:'Control/camera comparison, not an isolated rendering A/B. Other server modules may change. CPU time includes the small instrumentation cost; FPS is not a physical-phone measurement.'},
 circuits:Object.fromEntries(Object.entries(raw).map(([name,data])=>[name,summarize(data)]))};
if(process.env.QA_RAW_OUTPUT)writeFileSync(resolve(process.env.QA_RAW_OUTPUT),JSON.stringify(raw,null,2)+'\n');
writeFileSync(resolve(root,'docs',`loops40-${tag}.json`),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,circuits:Object.fromEntries(Object.entries(result.circuits).map(([k,{sampledFrames,...v}])=>[k,v]))},null,2));
