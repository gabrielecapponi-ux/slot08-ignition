// Real UI transactions and forced 2D fallback. Diagnostic pass event is explicit.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const report={errors:[],checks:[]};try{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
 page.on('pageerror',e=>report.errors.push(String(e)));
 await page.addInitScript(()=>{if(!localStorage.getItem('slot08.profile.v2'))localStorage.setItem('slot08.profile.v2',JSON.stringify({season:14,progressionRevision:46,credits:5000,car:0,results:Array(100).fill(0)}));localStorage.setItem('slot08.audio','off');});
 const source=fs.readFileSync('src/main.js','utf8').replace('window.slot08=Object.freeze(','window.__session=session;window.__render=renderer;window.slot08=Object.freeze(');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source}));
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
 await page.goto('http://127.0.0.1:4173/');await ready();await page.click('#garage-open');await ready();await page.click('[data-category="mechanics"]');
 const balance=()=>page.locator('.setup-balance').innerText();
 assert.match(await balance(),/Bilanciamento installato/);
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')));
 await page.click('[data-preview-upgrade="motor"]');assert.match(await balance(),/Anteprima del prossimo ricambio/);assert.match(await balance(),/\+6%/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')).credits),before.credits);
 await page.click('[data-upgrade="motor"]');assert.match(await balance(),/Bilanciamento installato/);assert.match(await balance(),/\+6%/);
 await page.click('[data-preview-upgrade="brake"]');assert.match(await balance(),/\+8%/);await page.click('[data-reset-preview]');assert.doesNotMatch(await balance(),/\+8%/);
 const layout=await page.locator('.setup-balance').evaluate(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,viewport:innerWidth}));
 assert.ok(layout.scrollWidth<=layout.width&&layout.left>=0&&layout.right<=layout.viewport);report.checks.push({balance:await balance(),layout,previewFree:true});
 await page.click('#garage-close');await page.reload();await ready();await page.click('#garage-open');await ready();await page.click('[data-category="mechanics"]');assert.match(await balance(),/\+6%/);report.checks.push({purchaseSurvivesReload:true});await page.click('#garage-close');
 await page.goto('http://127.0.0.1:4173/?mondo=garden');await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
 // Render-side integration of a confirmed event; scoring validity has separate physical-observer tests.
 await page.evaluate(()=>{__session.skillRun.last={type:'skill',kind:'pass',time:__session.elapsed};});
 await page.waitForFunction(()=>document.querySelector('.race-pass-accent').getAnimations().length>0);
 await page.click('#pause');await page.waitForFunction(()=>document.querySelector('.race-pass-accent').getAnimations().every(a=>a.playState!=='running'));
 const anim=await page.locator('.race-pass-accent').evaluate(e=>({animations:e.getAnimations().map(a=>a.playState),pointerEvents:getComputedStyle(e).pointerEvents,top:e.getBoundingClientRect().top}));
 assert.ok(anim.animations.every(s=>s==='paused'||s==='finished'));assert.equal(anim.pointerEvents,'none');report.checks.push({diagnosticPass:anim});
 await page.goto('http://127.0.0.1:4173/?mondo=garden&renderer=2d');await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const start=await page.evaluate(()=>slot08.snapshot().cars[0].distance);await page.keyboard.down('Space');await page.waitForTimeout(1400);await page.keyboard.up('Space');
 const fallback=await page.evaluate(()=>slot08.snapshot());assert.equal(fallback.render.type,'2d');assert.ok(fallback.cars[0].distance>start+.2);report.checks.push({fallback});
 await page.screenshot({path:'docs/integration46-fallback.png'});assert.deepEqual(report.errors,[]);
}finally{await browser.close();fs.writeFileSync('docs/integration46-checks.json',JSON.stringify(report,null,2)+'\n');}console.log(JSON.stringify({errors:report.errors,checks:report.checks.length}));})().catch(e=>{console.error(e);process.exitCode=1;});
