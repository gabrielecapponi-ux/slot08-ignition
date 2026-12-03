// Start npm run dev first. Optional PLAYWRIGHT_MODULE and SLOT08_URL.
// The portal poses and deliberately triggered fall are diagnostic staging, after the live driving sample.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[],warnings=[],bad=[],result={};
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning')warnings.push(m.text())});page.on('response',r=>{if(r.status()>=400)bad.push([r.status(),r.url()])});
 await page.addInitScript(()=>{localStorage.setItem('slot08.audio','on');localStorage.setItem('slot08.camera','chase');});
 const main=fs.readFileSync('src/main.js','utf8').replaceAll("session.reset('grandprix');","session.weatherChoice='rain';session.assisted=true;session.reset('grandprix');").replace('window.slot08=Object.freeze(','window.__session=session;window.__render=renderer;window.__loop=loop;window.__sound=sound;window.slot08=Object.freeze(');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:main}));
 await page.goto(new URL('?gara=hyper&grafica=photo',process.env.SLOT08_URL||'http://127.0.0.1:4173/').href);
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});await ready();await page.waitForFunction(()=>slot08.snapshot().status==='running');
 const state=()=>page.evaluate(()=>{const s=__session,r=__render,w=s.track.rainWater;return{...slot08.snapshot(),audio:__sound.snapshot(),water:{version:w.version,elapsed:w.elapsed,wetness:w.meanWetness,maxDepth:Math.max(...w.depthMM),minDepth:Math.min(...w.depthMM)},programs:r.renderer.info.programs.length,roof:r.world.roofs.visible,sky:document.querySelector('#weather-fx').dataset.sky,cssRain:getComputedStyle(document.querySelector('#weather-fx'),'::before').content,precipitation:r.precip?.visible}});
 result.start=await state();
 await page.keyboard.down('Space');await page.waitForFunction(()=>__sound.context?.state==='running'&&__sound.active);await page.waitForFunction(()=>__session.elapsed>=20,{},{timeout:60000});
 result.timing=await page.evaluate(async()=>{const r=__render,original=r.render.bind(r),cpu=[],times=[],programs=new Set();r.render=(...args)=>{const t=performance.now();original(...args);cpu.push(performance.now()-t);programs.add(r.renderer.info.programs.length)};
 await new Promise(resolve=>{let start;function sample(t){start??=t;times.push(t);if(t-start>=10000)resolve();else requestAnimationFrame(sample)}requestAnimationFrame(sample)});r.render=original;
 const gaps=times.slice(1).map((t,i)=>t-times[i]),sorted=[...gaps].sort((a,b)=>a-b);return{seconds:(times.at(-1)-times[0])/1000,frames:gaps.length,fps:1000*gaps.length/(times.at(-1)-times[0]),maxGapMs:Math.max(...gaps),p95GapMs:sorted[Math.floor(sorted.length*.95)],framesOver50ms:gaps.filter(v=>v>50).length,cpuMeanMs:cpu.reduce((a,b)=>a+b)/cpu.length,cpuMaxMs:Math.max(...cpu),programs:[...programs]};});
 await page.waitForFunction(()=>__session.elapsed>=40,{},{timeout:45000});result.wet=await state();await page.screenshot({path:'/tmp/slot08-41-rain-live.png'});await page.keyboard.up('Space');
 assert.ok(result.wet.cars[0].distance>10);assert.ok(result.wet.water.wetness>result.start.water.wetness);assert.ok(result.wet.water.maxDepth>0);assert.equal(result.wet.audio.context,'running');assert.equal(result.wet.sky,'rain');assert.equal(result.wet.cssRain,'none');
 await page.click('#pause');await page.waitForFunction(()=>__session.status==='paused');const paused=await state();await page.waitForTimeout(700);const held=await state();assert.equal(held.water.version,paused.water.version);assert.equal(held.time,paused.time);assert.equal(held.audio.active,false);result.paused={version:held.water.version,time:held.time,audio:held.audio};
 await page.evaluate(()=>__session.resume());await page.waitForFunction(()=>__sound.active);
 result.impact=await page.evaluate(async()=>{const s=__session,c=s.player;c.speed=3;s.physics.derail(c,c.pose);let contacts=0,airborne=false,ground=false;const samples=[];await new Promise(resolve=>{const start=performance.now();function sample(){const k=c.crash;if(k){contacts=Math.max(contacts,k.contacts||0);if(!k.contacts)airborne=true;else ground=true;samples.push({t:Math.round(performance.now()-start),contacts:k.contacts||0,transients:__sound.snapshot().transientVoices})}if(performance.now()-start<1800)requestAnimationFrame(sample);else resolve()}sample()});return{contacts,airborne,ground,samples:samples.filter((v,i)=>!i||v.contacts!==samples[i-1].contacts||v.transients!==samples[i-1].transients),programs:__render.renderer.info.programs.length};});
 assert.ok(result.impact.airborne&&result.impact.ground);await page.screenshot({path:'/tmp/slot08-41-incident-live.png'});
 await page.evaluate(()=>{__loop.stop();window.preview=setInterval(()=>__render.render(__session,1),30);});result.portals=[];
 for(const where of ['approach','inside','exit']){
  const portal=await page.evaluate(where=>{const s=__session,r=__render,c=s.player,t=s.track.tunnels[0];c.distance=where==='approach'?t.start-1.6:where==='inside'?(t.start+t.end)/2:t.end+1.6;c.previousDistance=c.distance;c.pose=s.track.pose(c.distance,c.lane);c.previousPose=c.pose;c.speed=2;c.state='slotted';c.crash=null;r.rig.initial=true;r.render(s,1);return{where,roof:r.world.roofs.visible,rain:r.precip.visible,weather:s.track.weather,background:r.scene.backgroundIntensity,exposure:r.renderer.toneMappingExposure,cover:c.pose.tunnel,water:s.track.rainWater.depthAt(c.distance,c.lane),sky:document.querySelector('#weather-fx').dataset.sky}},where);
  await page.waitForTimeout(400);await page.screenshot({path:'/tmp/slot08-41-portal-'+where+'.png'});assert.equal(portal.roof,true);assert.equal(portal.rain,true);result.portals.push(portal);
 }
 assert.equal(result.portals[1].water,0);
 await page.evaluate(()=>{clearInterval(window.preview);__loop.start();});
 await page.evaluate(()=>{window.recoveryExt=document.querySelector('#game').getContext('webgl2').getExtension('WEBGL_lose_context');recoveryExt.loseContext();});
 await page.waitForFunction(()=>document.querySelector('#loading-screen').dataset.state==='error');await page.evaluate(()=>recoveryExt.restoreContext());await ready();result.restored=await state();
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log(JSON.stringify({...result,errors,warnings,bad},null,2));
} catch(e){console.error(e);console.log(JSON.stringify({...result,errors,warnings,bad},null,2));process.exitCode=1;}
finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000))]);}
})().then(()=>process.exit(process.exitCode||0)).catch(e=>{console.error(e);process.exit(1)});
