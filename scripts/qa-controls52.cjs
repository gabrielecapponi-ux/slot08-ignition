// Functional Chrome check. Reserve the host GPU; this is not a phone FPS benchmark.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUTPUT||'/tmp/slot08-52-controls',url=new URL(process.env.SLOT08_URL||'http://127.0.0.1:4173/');
url.searchParams.set('gara','hyper');url.searchParams.set('renderer',process.env.QA_RENDERER||'2d');fs.mkdirSync(out,{recursive:true});
const report={method:'Host Chrome mobile emulation, real keyboard/touch UI and Fullscreen API where available. Compatibility renderer while world52 assets are in production. No physical iPhone or GPU performance claim.',checks:[],layouts:[],errors:[],bad:[]};
(async()=>{let browser;try{
 browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>report.errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)report.bad.push([r.status(),r.url()]);});
 await p.route('**/src/main.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text())+'\nwindow.__controls52={session,input,renderer,loop};'});});
 await p.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 await p.goto(url.href);await p.waitForFunction(()=>window.__controls52&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const state=()=>p.evaluate(()=>({status:__controls52.session.status,elapsed:__controls52.session.elapsed,inputs:__controls52.input.readAll()}));
 const frozen=async()=>{const before=await state();await p.waitForTimeout(150);const after=await state();assert.equal(after.status,'paused');assert.equal(after.elapsed,before.elapsed);assert.ok(after.inputs.every(v=>v.throttle===0&&!v.switchLane));};
 await p.keyboard.down('Space');await p.waitForTimeout(150);await p.click('#pause');await p.keyboard.up('Space');await frozen();
 await p.focus('#pause');for(let i=0;i<3;i++)await p.keyboard.press('Space');await frozen();report.checks.push('Focused Pause + native Space cannot resume');
 const cdp=await p.context().newCDPSession(p),gas=await p.locator('#throttle').boundingBox();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.evaluate(()=>document.getElementById('throttle').click());await frozen();report.checks.push('Paused touch and accessible accelerator activation stay inert');
 await p.focus('#resume');await p.keyboard.press('Space');await p.waitForFunction(()=>__controls52.session.status==='running');assert.equal((await state()).inputs[0].throttle,0);report.checks.push('Explicit keyboard Resume starts with released pedals');
 await p.keyboard.press('KeyP');await frozen();await p.keyboard.press('KeyP');assert.equal((await state()).status,'running');
 await p.click('#race-details-open');await frozen();await p.keyboard.press('KeyP');await frozen();await p.click('#race-details-close');await p.waitForFunction(()=>__controls52.session.status==='running');report.checks.push('Telemetry blocks P; intentional close resumes its own pause');
 // Declared preference fixture: exercise the same change event as the menu switch.
 await p.evaluate(()=>{const n=document.getElementById('toggle-throttle');n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));});
 await p.locator('#throttle').tap();assert.equal((await state()).inputs[0].throttle,1);await p.click('#pause');await frozen();await p.click('#resume');assert.equal((await state()).inputs[0].throttle,0);report.checks.push('Toggle preference clears on pause and does not restore stale gas');
 await p.click('#pause');await p.click('#pause-settings-open');
 const capability=await p.evaluate(()=>{const root=document.documentElement,request=root.requestFullscreen;if(request)root.requestFullscreen=function(...args){window.__fs52={activation:navigator.userActivation?.isActive};return Promise.resolve(request.apply(this,args)).catch(error=>{__fs52.error=String(error);throw error;});};return{supported:Boolean(request&&document.fullscreenEnabled),appMode:matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone===true};});
 await p.click('#fullscreen');await p.waitForTimeout(300);
 report.fullscreen=await p.evaluate(capability=>({...capability,entered:Boolean(document.fullscreenElement),help:document.getElementById('screen-help').open,request:window.__fs52??null}),capability);
 if(report.fullscreen.entered){await p.evaluate(()=>document.exitFullscreen());await p.waitForFunction(()=>!document.fullscreenElement);await frozen();report.checks.push('Native fullscreen enters; exit retains pause');}
 else if(report.fullscreen.help){await p.click('#screen-help-close');await frozen();report.checks.push('Native fullscreen denial explains the available app alternative and retains pause');}
 else assert.ok(report.fullscreen.appMode,'fullscreen request must enter, explain a denial, or already be in app display mode');
 await p.click('#resume');
 for(const [width,height]of [[390,844],[390,690],[844,390],[320,568]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(100);
  const v=await p.evaluate(()=>{const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};return{width:innerWidth,height:innerHeight,visible:visualViewport.height,appHeight:document.documentElement.style.getPropertyValue('--app-viewport-height'),canvas:rect('game'),gas:rect('throttle'),lane:rect('lane'),overflow:document.documentElement.scrollWidth>innerWidth};});
  assert.equal(v.overflow,false);assert.equal(v.canvas.y,0);assert.ok(Math.abs(v.canvas.height-v.visible)<1);assert.ok(v.gas.y+v.gas.height<=v.visible+1);assert.ok(v.lane.y+v.lane.height<=v.gas.y);report.layouts.push(v);
  if(width===390&&height===844||width===844)await p.screenshot({path:path.join(out,'viewport-'+width+'x'+height+'.png')});
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.bad,[]);
}catch(error){report.failure=String(error.stack||error);process.exitCode=1;}
finally{if(browser){let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(r=>timer=setTimeout(r,5000))]);}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({checks:report.checks.length,layouts:report.layouts.length,errors:report.errors,bad:report.bad,failure:report.failure,out}));}})();
