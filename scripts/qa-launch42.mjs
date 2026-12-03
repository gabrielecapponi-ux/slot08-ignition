// Run against the dev server; no production hooks or browser dependency added.
// PLAYWRIGHT_MODULE=/path/to/playwright/index.js node scripts/qa-launch42.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const moduleName=process.env.PLAYWRIGHT_MODULE;
const playwright=await import(moduleName?pathToFileURL(path.resolve(moduleName)).href:'playwright');
const {chromium}=playwright.default??playwright;
const url=process.env.SLOT08_URL??'http://127.0.0.1:4173';
const output=process.env.QA_OUTPUT??'docs';await fs.mkdir(output,{recursive:true});
const source=await fs.readFile('src/main.js','utf8');
const hook=`window.__launch42={session,renderer,loop,input,samples:[]};
const render42=renderer.render.bind(renderer);renderer.render=(...args)=>{const start=performance.now();const result=render42(...args);const end=performance.now();if(['countdown','running'].includes(session.status)&&__launch42.samples.length<600){const c=renderer.camera,p=renderer.rig.renderSubject.clone().project(c);__launch42.samples.push({at:end,cpu:end-start,status:session.status,countdown:session.countdown,tour:renderer.launchActive(),eye:c.position.toArray(),fov:c.fov,car:[p.x,p.y,p.z],programs:renderer.renderer.info.programs.length,scale:renderer.quality.scale});}return result;};
window.slot08=Object.freeze(`;
const main=source.replace('window.slot08=Object.freeze(',hook);
assert.notEqual(main,source);
const browser=await chromium.launch({channel:'chrome',headless:true}),results=[];
try{
 for(const [name,viewport] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){
  const page=await browser.newPage({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true}),errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'application/javascript',body:main}));
  await page.goto(url+'/?gara=hyper',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#loading-screen[data-track="true"]')&&!document.querySelector('#loading-screen').hidden,{},{timeout:90000});
  if(name==='portrait')await page.screenshot({path:path.join(output,'launch42-loading.png')});
  await page.waitForFunction(()=>window.__launch42&&__launch42.session.status==='countdown'&&__launch42.renderer.launchActive(),{},{timeout:90000});
  if(name==='portrait')await page.screenshot({path:path.join(output,'launch42-aerial.png')});
  await page.waitForFunction(()=>__launch42.session.status==='running',{},{timeout:30000});
  await page.waitForTimeout(300);
  await page.screenshot({path:path.join(output,'launch42-'+(name==='portrait'?'grid':'landscape')+'.png')});
  const data=await page.evaluate(()=>({samples:__launch42.samples,snapshot:slot08.snapshot(),skipHidden:document.querySelector('.launch-skip').hidden,trackPath:document.querySelector('[data-loading="track-route"]').getAttribute('d')}));
  const tour=data.samples.filter(s=>s.tour),running=data.samples.filter(s=>s.status==='running');
  assert.ok(tour.length>30);assert.ok(tour.every(s=>Math.abs(s.car[0])<.95&&Math.abs(s.car[1])<.95),'the player remains visible throughout the actual 3D tour');assert.ok(running.length>0);assert.equal(running[0].tour,false);
  assert.ok(Math.abs(running[0].car[0])<1e-5&&Math.abs(running[0].car[1])<1e-5);
  assert.equal(data.skipHidden,true);assert.deepEqual(errors,[]);
  results.push({name,viewport,errors,profile:data.snapshot.render.profile,resolution:[data.snapshot.render.width,data.snapshot.render.height],tourFrames:tour.length,wallCountdownMs:running[0].at-tour[0].at,lastTour:tour.at(-1),firstRunning:running[0],maxCpuMs:Math.max(...data.samples.map(s=>s.cpu)),programRange:[Math.min(...data.samples.map(s=>s.programs)),Math.max(...data.samples.map(s=>s.programs))],samples:data.samples.filter((_,i)=>i%15===0)});
  // Re-run the normal preparation with the same actual track, then exercise the
  // accessible control. This is diagnostic staging, without altering race time.
  await page.evaluate(async()=>{__launch42.loop.stop();__launch42.session.reset('grandprix');await __launch42.renderer.prepareRace(__launch42.session);__launch42.session.start();__launch42.loop.resetClock();__launch42.loop.start();});
  await page.waitForFunction(()=>!document.querySelector('.launch-skip').hidden);
  const before=await page.evaluate(()=>__launch42.session.countdown);
  await page.focus('.launch-skip');await page.keyboard.press('Space');
  const skipped=await page.evaluate(()=>({active:__launch42.renderer.launchActive(),countdown:__launch42.session.countdown,status:__launch42.session.status,throttle:__launch42.input.read().throttle}));
  assert.equal(skipped.active,false);assert.equal(skipped.throttle,0);assert.equal(skipped.status,'countdown');assert.ok(skipped.countdown>before-.5);
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.evaluate(()=>{__launch42.loop.stop();__launch42.session.status='ready';return __launch42.renderer.rig.startLaunch(__launch42.session);});
  assert.equal(reduced,false);assert.deepEqual(errors,[]);results.at(-1).skip=skipped;results.at(-1).reducedMotion=reduced;
  await page.close();
 }
}finally{await browser.close();}
const report={method:'Chrome desktop with mobile viewport/DPR2; audio off; screenshots during countdown affect timing, not a physical phone or clean FPS benchmark.',results};
await fs.writeFile(path.join(output,'launch42-checks.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(results.map(({samples,...summary})=>summary),null,2));
