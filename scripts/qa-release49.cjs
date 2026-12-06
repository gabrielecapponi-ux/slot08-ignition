// Run npm run dev first. Functional mobile audit, not a frame-rate benchmark.
// PLAYWRIGHT_MODULE=/path/to/playwright/index.js node scripts/qa-worlds48.cjs
// QA_PUBLIC=1 SLOT08_URL=https://... skips all private main.js instrumentation.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const publicMode=process.env.QA_PUBLIC==='1',url=process.env.SLOT08_URL||'http://127.0.0.1:4173',output=process.env.QA_OUTPUT||'/tmp';
const worlds=['playroom','garden','seaside','orbital','underwater','arcade','paddock','galleon'];fs.mkdirSync(output,{recursive:true});
const report={method:'Chrome host GPU, 390x844 DPR3 and one844x390 check. Real home cards/start/pause/menu/garage, CDP touch gas and lane. Functional snapshots; not an FPS benchmark.',publicMode,url,worlds:[],httpRequests:[],errors:[],badRequests:[],failedRequests:[],failure:null};
function intersection(a,b){return Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));}
(async()=>{let browser,page;try{
 browser=await chromium.launch({channel:'chrome',headless:true});page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
 browser.on('disconnected',()=>console.error('QA browser disconnected'));page.on('crash',()=>console.error('QA page crashed'));
 report.networkDisabled=url.startsWith('file:');if(report.networkDisabled)await page.context().setOffline(true);
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 page.on('request',r=>{if(/^https?:\/\//i.test(r.url()))report.httpRequests.push(r.url());});
 page.on('response',r=>{if(r.status()>=400)report.badRequests.push({status:r.status(),url:r.url()});});
 page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 if(!publicMode){const source=fs.readFileSync('src/main.js','utf8');assert.ok(source.includes('window.slot08=Object.freeze('),'debug injection anchor changed');await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace('window.slot08=Object.freeze(','window.__render=renderer;window.__session=session;window.slot08=Object.freeze(')}));}
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const observeLoading=()=>page.evaluate(()=>{
  window.__loadObserver48?.disconnect();window.__loading48=[];const bar=document.querySelector('[data-loading=progress]');
  window.__loadObserver48=new MutationObserver(records=>{for(const r of records){if(r.oldValue!==null)window.__loading48.push(Number(r.oldValue));}window.__loading48.push(Number(bar.getAttribute('aria-valuenow')));});
  window.__loadObserver48.observe(bar,{attributes:true,attributeFilter:['aria-valuenow'],attributeOldValue:true});
 });
 const loadingResult=()=>page.evaluate(()=>{window.__loadObserver48?.disconnect();const samples=window.__loading48??[],start=samples.indexOf(0),values=(start<0?samples:samples.slice(start)).filter((v,i,a)=>i===0||v!==a[i-1]);return{values,final:slot08.snapshot().loading};});
 const details=()=>page.evaluate(()=>{
  const result={snapshot:slot08.snapshot(),overflow:{body:document.body.scrollWidth,document:document.documentElement.scrollWidth,viewport:innerWidth,scrollX,scrollY}};
  const r=window.__render,s=window.__session;if(!r||!s)return result;
  const world=r.world?.root,groups=[];world?.traverse(o=>{if(o.isGroup&&o.name)groups.push({name:o.name,children:o.children.length});});
  const sky=r.sky?.image,bg=r.scene.background?.image,model=r.cars.get(s.player.id),center=model?.userData.bodyBounds?.getCenter(r.rig.subject.clone());
  if(center){model.localToWorld(center);center.project(r.camera);result.playerCenterNDC=center.toArray();}
  result.scene={theme:s.track.theme,worldId:s.track.playground?.id,worldRoot:{name:world?.name,children:world?.children.length,userData:world?.userData,groups},backdrop:{sky:[sky?.width,sky?.height],background:[bg?.width,bg?.height],environment:r.scene.environment?.image?[r.scene.environment.image.width,r.scene.environment.image.height]:null},memory:{...r.renderer.info.memory,programs:r.renderer.info.programs?.length,cars:r.cars.size,reflectionProxies:r.reflections?.proxies.size},camera:r.rig.mode};
  return result;
 });
 const controls=async()=>{
  const lane=await page.locator('#lane').boundingBox(),gas=await page.locator('#throttle').boundingBox(),pause=await page.locator('#pause').boundingBox(),v=page.viewportSize();
  assert.ok(lane&&gas&&pause,'driving controls must be visible');for(const box of [lane,gas,pause])assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,'control outside viewport');
  assert.ok(lane.y+lane.height<=gas.y+1,'lane control must remain above accelerator');assert.equal(intersection(lane,gas),0);assert.equal(intersection(gas,pause),0);
  return{lane,gas,pause,overlap:intersection(lane,gas)};
 };
 await page.goto(url,{waitUntil:'domcontentloaded'});await ready();assert.equal(await page.locator('#app').getAttribute('data-home'),'true');
 await page.setViewportSize({width:320,height:568});await page.waitForTimeout(150);report.home320=await page.evaluate(()=>({body:document.body.scrollWidth,document:document.documentElement.scrollWidth,width:innerWidth,cards:document.querySelectorAll('[data-playground]').length}));assert.ok(report.home320.body<=320&&report.home320.document<=320,'home overflows320px');assert.equal(report.home320.cards,8);await page.setViewportSize({width:390,height:844});


 await page.waitForFunction(()=>{const image=document.querySelector('.pit-cover img');return image.complete&&image.naturalWidth>0;});
 await page.waitForTimeout(300);await page.screenshot({path:path.join(output,'slot08-49-home-390.png')});
 await page.waitForFunction(()=>{const video=document.querySelector('#menu-film');return video.paused||video.ended;},{},{timeout:12000});report.film=await page.locator('#menu-film').evaluate(video=>({source:!!video.currentSrc,readyState:video.readyState,duration:video.duration,paused:video.paused,ended:video.ended,time:video.currentTime,error:video.error?.message??null}));
 await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(300);await page.screenshot({path:path.join(output,'slot08-49-home-1440.png')});await page.setViewportSize({width:390,height:844});

 await page.click('#tracks-open');await page.fill('#track-filter','ponte');const selected=page.locator('#track-picker-list button').first();const selectedId=Number(await selected.getAttribute('data-featured'));await selected.click();await page.screenshot({path:path.join(output,'slot08-49-track-picker.jpg')});
 const title=await page.locator('#featured-title').innerText();await page.click('#featured-race');assert.equal(await page.locator('#track-picker').evaluate(node=>node.open),false);assert.equal((await page.evaluate(()=>slot08.snapshot())).variant,selectedId);assert.equal(await page.locator('#chapter-title').innerText(),title);
 await page.screenshot({path:path.join(output,'slot08-49-selected-track.jpg')});await observeLoading();await page.click('#start');await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});report.catalogue={selectedId,title,progress:await loadingResult(),...await details()};
 await page.click('#pause');await page.locator('#pause-panel').waitFor({state:'visible'});await page.click('#back-menu');await page.click('#mode-home-button');
 const cdp=await page.context().newCDPSession(page);
 for(const id of worlds){
  const card=page.locator(`[data-playground="${id}"]`);await card.scrollIntoViewIfNeeded();const label=await card.innerText();await card.click();
  const weather=await page.locator('#weather-choice').evaluate(select=>({value:select.value,disabled:select.disabled,options:[...select.options].map(o=>({value:o.value,disabled:o.disabled}))}));
  if(['playroom','orbital','underwater','arcade'].includes(id)){assert.ok(weather.disabled||weather.options.filter(o=>!['auto','dry'].includes(o.value)).every(o=>o.disabled),'closed environment allows outdoor weather');assert.ok(['auto','dry'].includes(weather.value));}
  await observeLoading();await page.click('#start');
  await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  const progress=await loadingResult();assert.equal(progress.final.percent,100);assert.ok(progress.values.includes(0)&&progress.values.includes(100),'real loader must expose0 and100');assert.ok(progress.values.every((v,i,a)=>!i||v>=a[i-1]),'load progress regressed');
  assert.equal((await page.evaluate(()=>slot08.snapshot())).mode,'playground');assert.equal((await page.evaluate(()=>slot08.snapshot())).playground,id);
  await page.click('#pause');await page.selectOption('#pause-view','drone');await page.click('#resume');await page.waitForFunction(()=>slot08.snapshot().status==='running');
  const boxes=await controls(),before=await page.evaluate(()=>slot08.snapshot());
  const touch=(box,id)=>({x:box.x+box.width/2,y:box.y+box.height/2,id,radiusX:7,radiusY:7,force:1}),gas=touch(boxes.gas,1),lane=touch(boxes.lane,2);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gas]});await page.waitForTimeout(450);const accelerated=await page.evaluate(()=>slot08.snapshot());
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gas,lane]});await page.waitForTimeout(480);
  const during=await page.evaluate(()=>slot08.snapshot());await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(()=>!document.querySelector('#throttle').classList.contains('active')&&document.querySelector('#throttle').getAttribute('aria-pressed')==='false');
  assert.ok([accelerated,during].some(s=>s.cars[0].distance>before.cars[0].distance+.01&&s.cars[0].speed>0),'touch accelerator did not move the car');
  const state=await details();assert.ok(state.overflow.body<=state.overflow.viewport&&state.overflow.document<=state.overflow.viewport,'horizontal overflow during race');assert.equal(state.overflow.scrollX,0);
  if(!publicMode){assert.equal(state.scene.worldId,id);assert.ok(state.scene.worldRoot.children>0);assert.ok(state.scene.backdrop.sky.every(n=>n>0));assert.ok(state.scene.memory.reflectionProxies<=8,'stale reflection cars retained');}
  await page.screenshot({path:path.join(output,`slot08-49-world-${id}-drive.jpg`)});
  console.error('QA world complete: '+id);const entry={id,label,weather,progress,controls:boxes,touch:{before:before.cars[0],accelerated:accelerated.cars[0],during:during.cars[0],released:true},...state};report.worlds.push(entry);
  await page.click('#pause');await page.locator('#pause-panel').waitFor({state:'visible'});await page.selectOption('#pause-view','iso');await page.click('#resume');await page.waitForTimeout(1450);entry.overview=await details();await page.screenshot({path:path.join(output,`slot08-49-world-${id}.jpg`)});
  if(id==='orbital'){
   await page.setViewportSize({width:844,height:390});await page.waitForTimeout(500);entry.landscape={controls:await controls(),...await details()};assert.ok(entry.landscape.overflow.body<=844&&entry.landscape.overflow.document<=844);await page.screenshot({path:path.join(output,'slot08-49-world-orbital-landscape.jpg')});await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);
  }
  await page.click('#pause');await page.locator('#pause-panel').waitFor({state:'visible'});await page.click('#back-menu');await page.click('#mode-home-button');await page.waitForFunction(()=>document.querySelector('#app').dataset.home==='true');
 }
 report.afterEightWorlds=await details();
 await observeLoading();await page.click('#garage-open');await ready();await page.waitForSelector('#garage[open]');report.garage={progress:await loadingResult(),...await details()};assert.equal(report.garage.progress.final.percent,100);await page.screenshot({path:path.join(output,'slot08-49-world-garage.jpg')});

 report.garage.layouts=[];
 for(const width of [390,320]){
  await page.setViewportSize({width,height:width===320?568:844});
  for(const department of ['fleet','mechanics']){
   await page.click('[data-category="'+department+'"]');await page.waitForTimeout(320);
   if(department==='mechanics')await page.waitForFunction(()=>document.querySelector('#part-macro').dataset.rendered==='true');
   report.garage.layouts.push(await page.evaluate(department=>{const box=n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};return{department,viewport:[innerWidth,innerHeight],bay:box(document.querySelector(department==='mechanics'?'#part-bench':'#orbit-pad')),panel:box(document.querySelector('.garage-panel')),overflow:document.documentElement.scrollWidth};},department));
   await page.screenshot({path:path.join(output,'slot08-49-garage-'+department+'-'+width+'.png')});
  }
 }
 await page.setViewportSize({width:390,height:844});
 console.error('QA garage ready');await page.click('#garage-close');assert.equal(await page.locator('#garage').isVisible(),false);assert.equal(await page.locator('#app').getAttribute('data-home'),'true');
 await page.locator('[data-playground="playroom"]').click();await observeLoading();await page.click('#start');console.error('QA garage return started');await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});report.garageReturn={progress:await loadingResult(),...await details()};
 assert.equal(report.garageReturn.snapshot.mode,'playground');assert.equal(report.garageReturn.progress.final.percent,100);
 console.error('QA garage return ready');if(url.startsWith('file:'))assert.equal(report.httpRequests.length,0,'standalone must use embedded data/blob resources without HTTP requests');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.badRequests,[]);assert.deepEqual(report.failedRequests,[]);
} catch(error){report.failure=String(error.stack||error);if(page)await page.screenshot({path:path.join(output,'slot08-49-world-failure.jpg'),timeout:5000}).catch(()=>{});process.exitCode=1;
}finally{if(browser){let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(resolve=>{timer=setTimeout(resolve,5000)})]);}report.httpRequestCount=report.httpRequests.length;fs.writeFileSync(path.join(output,'slot08-49-worlds.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({worlds:report.worlds.map(w=>w.id),httpRequests:report.httpRequestCount,errors:report.errors,badRequests:report.badRequests,failure:report.failure,report:path.join(output,'slot08-49-worlds.json')},null,2));}
})();
