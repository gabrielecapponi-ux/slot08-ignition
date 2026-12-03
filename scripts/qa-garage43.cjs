// Real pixel/lifecycle QA. Isolated Chrome profile; requires PLAYWRIGHT_MODULE.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const results=[],errors=[];try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');localStorage.setItem('slot08.profile.v2',JSON.stringify({season:14,credits:2000,car:0,results:Array(100).fill(0)}));});
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const pixels=()=>page.evaluate(()=>{
  const read=c=>{const ctx=c.getContext('2d');if(!ctx)return 0;const data=ctx.getImageData(0,0,c.width,c.height).data;let count=0;for(let i=3;i<data.length;i+=4)if(data[i])count++;return count;};
  return {macro:read(document.querySelector('#part-macro')),hardware:[...document.querySelectorAll('#upgrades canvas')].map(read),automatic:document.querySelector('.automatic-thumb')?read(document.querySelector('.automatic-thumb')):null};
 });
 await page.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173/');await ready();await page.click('#garage-open');await ready();
 for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1440,900]]){
  await page.setViewportSize({width,height});
  for(const category of ['mechanics','wing','hood','wheels','aero','lights','exhaust']){
   await page.click('[data-category="'+category+'"]');await page.waitForTimeout(70);
   const check=await pixels();if(check.macro<200||category==='mechanics'&&check.hardware.some(n=>n<200)||category!=='mechanics'&&check.automatic<200)throw Error('Empty pixels '+JSON.stringify({width,category,check}));
   results.push({width,height,category,...check});
   if(category==='mechanics'||category==='wing')await page.screenshot({path:`/tmp/slot08-43-${category}-${width}.png`});
  }
 }
 await page.setViewportSize({width:390,height:844});await page.click('[data-category="fleet"]');
 for(let id=0;id<9;id++){
  await page.click('[data-car="'+id+'"]');await ready();
  const hidden=await page.locator('#orbit-pad .garage-preview-fallback').isHidden();if(!hidden)throw Error('Loaded car incorrectly unavailable '+id);
  await page.screenshot({path:`/tmp/slot08-43-car-${id}.png`});
 }
 await page.click('[data-category="mechanics"]');await page.click('[data-preview-upgrade="motor"]');await page.click('[data-upgrade="motor"]');
 await page.click('[data-category="wing"]');await page.click('[data-choice="3"]');await page.click('#part-buy');
 await page.click('#garage-close');await ready();
 await page.locator('#weather-choice').selectOption('rain',{force:true});await ready();await page.click('[data-play-mode="grandprix"]');await page.click('#start');await ready();
 await page.waitForFunction(()=>slot08.snapshot().status==='running');await page.waitForTimeout(700);
 // Return through the real pause/menu path; the workshop is disabled while racing.
 await page.click('#pause');await page.click('#back-menu');await page.click('#garage-open');await ready();await page.click('[data-category="wing"]');
 const after=await pixels();if(after.macro<200||after.automatic<200)throw Error('Race return blank');
 const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')));if(save.upgrades.motor!==1||save.appearance.wing!==3)throw Error('Purchased parts lost');
 results.push({raceReturn:after,purchasedMotor:save.upgrades.motor,purchasedWing:save.appearance.wing});
 // Deliberately deny the macro's 2D context, reproducing Safari allocation failure.
 await page.evaluate(()=>{window.originalContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){if(this.id==='part-macro')return null;return window.originalContext.apply(this,args);};});
 await page.click('[data-category="mechanics"]');
 await page.waitForFunction(()=>!document.querySelector('#part-bench .garage-preview-fallback').hidden);
 const ref=await page.locator('#part-bench .garage-reference-image').evaluate(e=>({url:e.querySelector('image').getAttribute('href'),label:e.getAttribute('aria-label')}));
 if(!ref.url.includes('/garage43/motor.webp')||!ref.label.includes('Lv. 1'))throw Error('Wrong exact fallback '+JSON.stringify(ref));
 await page.waitForTimeout(250);await page.screenshot({path:'/tmp/slot08-43-context-fallback.png'});
 await page.evaluate(()=>{HTMLCanvasElement.prototype.getContext=window.originalContext;});
 await page.click('#part-bench .garage-preview-fallback button');await page.waitForFunction(()=>document.querySelector('#part-bench .garage-preview-fallback').hidden);
 if((await pixels()).macro<200)throw Error('Canvas retry failed');results.push({contextFailureRecovered:true,reference:ref});
 await page.close();
 // A failed exact model must not masquerade as car0, and retry must really fetch it.
 const failPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});let fail=true,attempts=0;
 failPage.on('pageerror',e=>errors.push(String(e)));
 await failPage.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 await failPage.route(/\/assets\/(?:mobile-fleet\/)?fleet-7\.glb/,route=>{attempts++;return fail?route.fulfill({status:503,body:'QA transient failure'}):route.continue();});
 await failPage.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173/');
 const failReady=()=>failPage.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});await failReady();await failPage.click('#garage-open');await failReady();await failPage.click('[data-car="7"]');await failReady();
 await failPage.waitForFunction(()=>!document.querySelector('#orbit-pad .garage-preview-fallback').hidden);
 const label=await failPage.locator('#orbit-pad .garage-reference-image').getAttribute('aria-label');if(label!=='Auto 8')throw Error('Wrong failed car reference '+label);
 await failPage.screenshot({path:'/tmp/slot08-43-model-fallback.png'});const before=attempts;fail=false;
 await failPage.click('#orbit-pad .garage-preview-fallback button');await failPage.waitForFunction(()=>document.querySelector('#orbit-pad .garage-preview-fallback').hidden);
 if(attempts<=before)throw Error('Retry did not fetch');results.push({modelFailureRecovered:true,attempts,label});await failPage.close();
 if(errors.length)throw Error(errors.join('\n'));
 await fs.writeFile('/tmp/slot08-43-garage-checks.json',JSON.stringify({errors,results},null,2));console.log(JSON.stringify({errors,pixelChecks:results.length,retries:results.slice(-2)},null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
