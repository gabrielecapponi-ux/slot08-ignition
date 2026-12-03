// Run against the published release. Requires Playwright and installed Chrome.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  const errors=[],bad=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)bad.push([r.status(),r.url()]);});
  const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
  await page.goto(process.env.SLOT08_URL||'https://gabrielecapponi-ux.github.io/slot08-ignition/?v=43',{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await page.locator('script[src]').last().getAttribute('src'),'src/boot.js?v=43.0.0');
  assert.equal(await page.locator('#app').getAttribute('data-home'),'true');
  assert.equal(await page.locator('#graphics-profile').inputValue(),'ultra');
  assert.equal(await page.locator('[data-technical-course]').count(),10);
  await page.click('#garage-open');await ready();
  await page.click('[data-category="mechanics"]');
  await page.click('[data-preview-upgrade="motor"]');
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-hardware]')].every(e=>e.dataset.rendered==='true'));
  assert.equal(await page.locator('#part-bench').isVisible(),true);
  const garage=await page.locator('#part-macro').evaluate(e=>({width:e.width,height:e.height,caption:document.querySelector('#bench-caption').textContent}));
  assert.ok(garage.width>=390);assert.match(garage.caption,/Lv\. 1/);
  await page.screenshot({path:'/tmp/slot08-43-public-garage.png'});
  await page.click('#garage-close');
  await page.click('.technical-courses summary');await page.click('[data-technical-course="52"]');await page.click('#featured-race');await page.click('#start');
  await page.waitForSelector('.launch-skip:visible',{timeout:120000});
  await page.screenshot({path:'/tmp/slot08-43-public-aerial.png'});
  await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  await page.keyboard.down('Space');await page.waitForTimeout(1400);await page.keyboard.up('Space');
  const snapshot=await page.evaluate(()=>slot08.snapshot());
  assert.equal(snapshot.variant,52);assert.ok(snapshot.cars[0].distance>0);assert.equal(snapshot.render.profile,'ultra');assert.equal(snapshot.render.targetFps,120);
  assert.equal(snapshot.loading.percent,100);
  const lane=await page.locator('#lane').boundingBox(),gas=await page.locator('#throttle').boundingBox();assert.ok(lane.y<gas.y);
  assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  await page.screenshot({path:'/tmp/slot08-43-public-race.png'});
  console.log(JSON.stringify({url:page.url(),garage,snapshot,controls:{lane,gas},errors,bad},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
