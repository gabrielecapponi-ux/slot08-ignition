// Trusted Chrome touch input smoke test; native Safari callouts need an iPhone.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[],bad=[],network=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)bad.push([r.status(),r.url()]);});
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.addInitScript(()=>{
   window.touchChecks=[];
   document.addEventListener('touchstart',e=>window.touchChecks.push({id:e.target.closest('[id]')?.id,prevented:e.defaultPrevented,cancelable:e.cancelable,trusted:e.isTrusted}),{passive:true});
  });
  const url=process.env.SLOT08_URL||'http://127.0.0.1:4173/?gara=hyper&v=44';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  const styles=await page.locator('#throttle').evaluate(e=>[e,...e.querySelectorAll('*')].map(node=>({tag:node.tagName,selection:getComputedStyle(node).userSelect,touch:getComputedStyle(node).touchAction})));
  for(const style of styles){assert.equal(style.selection,'none');assert.equal(style.touch,'none');}
  // Chrome can mark touches noncancelable once touch-action:none removes the
  // default gesture. Also exercise the cancelable Safari-style event path.
  for(const selector of ['#throttle > span','#lane > span'])assert.equal(await page.locator(selector).evaluate(node=>node.dispatchEvent(new Event('touchstart',{bubbles:true,cancelable:true}))),false);
  if(!url.startsWith('file:'))assert.equal(await page.locator('script[src]').last().getAttribute('src'),'src/boot.js?v=44.0.0');
  const cdp=await page.context().newCDPSession(page);
  const point=async(selector,id)=>{const b=await page.locator(selector).boundingBox();assert.ok(b);return{x:b.x+b.width/2,y:b.y+b.height/2,id};};
  const touch=async(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const held=expected=>page.waitForFunction(value=>document.querySelector('#throttle').classList.contains('active')===value,expected);
  const start=await page.evaluate(()=>slot08.snapshot().cars[0].distance);
  // Press the actual text label, where iOS was starting selection/Translate.
  const gas=await point('#throttle > span',1);
  await touch('touchStart',[gas]);await held(true);await page.waitForTimeout(1700);
  assert.equal(await page.evaluate(()=>getSelection().toString()),'');
  const distance=await page.evaluate(()=>slot08.snapshot().cars[0].distance);assert.ok(distance>start);
  const lane=await point('#lane > span',2);
  await touch('touchStart',[gas,lane]);await held(true);await page.waitForTimeout(80);
  // Captured pointer must keep driving when the thumb slips outside the pedal.
  const outside={...gas,x:Math.max(3,gas.x-160),y:gas.y-100};
  await touch('touchMove',[outside,lane]);await held(true);
  await touch('touchEnd',[]);await held(false);
  await touch('touchStart',[gas]);await held(true);
  await touch('touchCancel',[]);await held(false);
  assert.equal(await page.evaluate(()=>getSelection().toString()),'');
  await page.locator('#pause').tap();await page.waitForSelector('#pause-panel:visible');
  assert.equal(await page.evaluate(()=>slot08.snapshot().status),'paused');
  await page.locator('#resume').tap();await page.waitForFunction(()=>slot08.snapshot().status==='running');
  await page.locator('#pause').tap();await page.locator('#back-menu').tap();
  await page.waitForSelector('#lobby:visible');
  assert.equal(await page.evaluate(()=>slot08.snapshot().status),'ready');
  await page.locator('#mode-home-button').tap();
  assert.equal(await page.locator('#app').getAttribute('data-home'),'true');
  const events=await page.evaluate(()=>window.touchChecks);
  assert.ok(events.some(e=>['throttle','touch-gas-hint','plunger'].includes(e.id)&&(!e.cancelable||e.prevented)&&e.trusted),JSON.stringify(events));
  assert.ok(events.some(e=>e.id==='lane-cue'&&(!e.cancelable||e.prevented)&&e.trusted));
  assert.ok(events.some(e=>e.id==='resume'&&!e.prevented&&e.trusted));
  assert.ok(events.some(e=>e.id==='back-menu'&&!e.prevented&&e.trusted));
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  if(url.startsWith('file:'))assert.deepEqual(network,[]);
  const result={url,viewport:{width:390,height:844},engine:'Chrome touch emulation (not native iPhone Safari)',styles,distanceTravelled:distance-start,checks:{longHold:true,multitouchLane:true,capturedOutside:true,release:true,cancel:true,pauseResume:true,menu:true,selectionEmpty:true},events,errors,bad,httpRequests:network.length};
  if(process.env.SLOT08_REPORT)fs.writeFileSync(process.env.SLOT08_REPORT,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
