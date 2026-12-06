// Real UI transactions and forced 2D fallback. Diagnostic pass event is explicit.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=process.env.QA_OUTPUT||'/tmp',base=process.env.SLOT08_URL||'http://127.0.0.1:4173/';
fs.mkdirSync(output,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const report={errors:[],checks:[]};try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.on('pageerror',e=>report.errors.push(String(e)));
 await page.addInitScript(()=>{window.__filmPlays=0;document.addEventListener('play',event=>{if(event.target.id==='menu-film')window.__filmPlays++;},true);if(!localStorage.getItem('slot08.profile.v2'))localStorage.setItem('slot08.profile.v2',JSON.stringify({season:14,progressionRevision:46,credits:5000,car:0,results:Array(100).fill(0)}));localStorage.setItem('slot08.audio','off');});
 const source=fs.readFileSync('src/main.js','utf8').replace('window.slot08=Object.freeze(','window.__session=session;window.__render=renderer;window.slot08=Object.freeze(');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source}));
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
 await page.goto(base);await ready();await page.waitForFunction(()=>{const video=document.querySelector('#menu-film');return video.readyState>=2&&video.currentTime>0;});report.checks.push({film:await page.locator('#menu-film').evaluate(video=>({readyState:video.readyState,duration:video.duration,plays:window.__filmPlays,time:video.currentTime,muted:video.muted}))});await page.click('#garage-open');await ready();assert.ok(await page.locator('#menu-film').evaluate(video=>video.paused&&!video.classList.contains('is-playing')));await page.click('[data-garage-page="mechanics"]');
 const balance=()=>page.locator('.setup-balance').textContent();
 assert.match(await balance(),/Il tuo assetto/);
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')));
 await page.click('[data-preview-upgrade="motor"]');assert.match(await balance(),/Assetto in prova/);assert.match(await balance(),/\+6%/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).credits),before.credits);
 await page.click('[data-upgrade="motor"]');assert.match(await balance(),/Il tuo assetto/);assert.match(await balance(),/\+6%/);
 await page.click('[data-preview-upgrade="brake"]');assert.match(await balance(),/\+8%/);await page.click('[data-reset-preview]');assert.doesNotMatch(await balance(),/\+8%/);
 const layout=await page.locator('.setup-balance').evaluate(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,viewport:innerWidth}));
 assert.ok(layout.scrollWidth<=layout.width&&layout.left>=0&&layout.right<=layout.viewport);report.checks.push({balance:await balance(),layout,previewFree:true});
 // Every row must acquire a real preview when scrolled into view.
 for(const key of ['motor','grip','brake','brush','gearing','diffuser']){
  const card=page.locator('[data-preview-upgrade="'+key+'"]').locator('..');await card.scrollIntoViewIfNeeded();
  await page.waitForFunction(key=>{const canvases=[...document.querySelectorAll('canvas[data-hardware="'+key+'"]')];return canvases.length===2&&canvases.every(c=>c.dataset.rendered==='true');},key);
 }
 await page.locator('[data-preview-upgrade="motor"]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'slot08-50-upgrade-comparison.png')});
 report.checks.push({allTwelveVisibleThumbnailsRendered:true});
 await page.click('[data-garage-page=paint]');await page.click('[data-category=wing]');await page.click('[data-choice="3"]');const wingBefore=await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).credits);await page.click('#part-buy');assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).appearance.wing===3));assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).credits)<wingBefore);report.checks.push({manualWingInstalled:true});await page.screenshot({path:path.join(output,'slot08-50-integration-purchase.png')});await page.click('#garage-close');assert.equal(await page.evaluate(()=>window.__filmPlays),1);assert.ok(await page.locator('#menu-film').evaluate(video=>video.paused));report.checks.push({filmStoppedInGarageAndOnce:true});await page.reload();await ready();await page.click('#garage-open');await ready();await page.click('[data-garage-page="mechanics"]');assert.match(await balance(),/\+6%/);assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).appearance.wing===3));report.checks.push({purchaseSurvivesReload:true});await page.click('#garage-close');
 await page.goto(new URL('?mondo=garden',base).href);await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
 // Render-side integration of a confirmed event; scoring validity has separate physical-observer tests.
 await page.evaluate(()=>{__session.skillRun.last={type:'skill',kind:'pass',time:__session.elapsed};});
 await page.waitForFunction(()=>document.querySelector('.race-pass-accent').getAnimations().length>0);
 await page.click('#pause');await page.waitForFunction(()=>document.querySelector('.race-pass-accent').getAnimations().every(a=>a.playState!=='running'));
 const anim=await page.locator('.race-pass-accent').evaluate(e=>({animations:e.getAnimations().map(a=>a.playState),pointerEvents:getComputedStyle(e).pointerEvents,top:e.getBoundingClientRect().top}));
 assert.ok(anim.animations.every(s=>s==='paused'||s==='finished'));assert.equal(anim.pointerEvents,'none');report.checks.push({diagnosticPass:anim});
 await page.goto(new URL('?mondo=garden&renderer=2d',base).href);await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const start=await page.evaluate(()=>slot08.snapshot().cars[0].distance);await page.keyboard.down('Space');await page.waitForTimeout(1400);await page.keyboard.up('Space');
 const fallback=await page.evaluate(()=>slot08.snapshot());assert.equal(fallback.render.type,'2d');assert.ok(fallback.cars[0].distance>start+.2);report.checks.push({fallback});
 await page.screenshot({path:path.join(output,'slot08-50-integration-fallback.png')});await page.click('#pause');await page.click('#back-menu');await page.click('#garage-open');await ready();await page.click('[data-garage-page=mechanics]');const pixels=await page.locator('#part-macro').getAttribute('data-rendered');assert.equal(pixels,'true');await page.screenshot({path:path.join(output,'slot08-50-integration-fallback-garage.png')});report.checks.push({fallbackGaragePixels:true});assert.deepEqual(report.errors,[]);
}finally{let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(resolve=>{timer=setTimeout(resolve,5000)})]);fs.writeFileSync(path.join(output,'slot08-50-integration-checks.json'),JSON.stringify(report,null,2)+'\n');}console.log(JSON.stringify({errors:report.errors,checks:report.checks.length}));})().catch(e=>{console.error(e);process.exitCode=1;});
