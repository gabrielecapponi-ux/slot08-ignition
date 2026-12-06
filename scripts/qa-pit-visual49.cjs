// Private diagnostic fixture, never shipped in the runtime. No FPS claims.
// Requires the dev server and PLAYWRIGHT_MODULE when Playwright is not local.
// Budget: <=45s including two loads; 3D service uses the real browser clock.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),output=process.env.QA_OUTPUT||'/tmp',base=process.env.SLOT08_URL||'http://127.0.0.1:4173/';
fs.mkdirSync(output,{recursive:true});
const report={method:'Diagnostic damage fixture: player and AI on opposite outer slots, each with three declared prior accidents. Other six cars excluded. No race results or prizes asserted. 3D: actual fixed-step browser simulation including five seconds TOTAL entry-to-exit and UI pause. 2D: the same session update is advanced at120Hz to the service bay for visual inspection only. Countdown skipped for this focused test.',checks:[],screenshots:[],errors:[],badRequests:[],failure:null};
let browser,page;const started=Date.now();
const budget=43000;
const timeout=()=>Math.max(100,Math.min(15000,budget-(Date.now()-started)));
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:timeout()});
const shot=async label=>{const file=path.join(output,'slot08-50-'+label+'.png');await page.screenshot({path:file,timeout:timeout()});report.screenshots.push(file);};
const watchdog=setTimeout(()=>{report.failure??='Diagnostic exceeded43s; Chrome closed to release GPU';void browser?.close().catch(()=>{});},budget);watchdog.unref();

async function load(kind){
 const url=new URL('?mondo=garden&renderer='+kind,base);
 await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:timeout()});
 await wait(()=>window.__session&&window.__render&&window.slot08&&slot08.snapshot().loading.percent===100&&!slot08.snapshot().loading.active);
 await page.evaluate(()=>{if(__session.status==='countdown'){__session.countdown=0;__session.status='running';}__render.setView('drone');});
 return page.evaluate(()=>({type:slot08.snapshot().render.type,world:__session.track.theme,pit:__session.track.pitLane,route:__session.track.routes49}));
}
async function fixture(){
 return page.evaluate(()=>{
  const s=__session;s.elapsed=0;s.hazards=false;s.assisted=false;s.track.conditions=[];s.track.activeSurface=null;s.track.weather='dry';s.track.rainWater=null;
  s.skillRun.enabled=false;s.challenge.enabled=false;
  const selected=[s.player,s.cars.find(c=>c.ai)],ids=selected.map(c=>c.id);
  window.__pitQA={ids,events:[],samples:[],lastSample:-1};
  for(const car of s.cars){
   car.state='slotted';car.crash=null;car.recoverIn=0;car.crashes=0;car.speed=0;car.throttle=0;car.change=null;car.switchQueued=false;
   car.finishedAt=null;car.pendingFinishAt=null;car.laps=0;car.lapTimes=[];car.rejoinUntil=0;car.contactUntil=0;car.driftAngle=0;car.previousDrift=0;car.skid=0;car.instability=0;
   s.pits.reset(car);
   if(!ids.includes(car.id)){car.eliminatedAt=0;car.state='eliminated';continue;}
   car.eliminatedAt=null;car.lane=car===s.player?0:3;car.distance=s.track.pitLane.entry-.20;car.speed=1.5;car.crashes=3;
   car.pose=s.track.pose(car.distance,car.lane);car.previousPose=car.pose;car.previousDistance=car.distance;car.previousState=car.state;
  }
  const notify=s.onEvent;s.onEvent=e=>{if(e.type.startsWith('pit-'))__pitQA.events.push({type:e.type,id:e.car.id,time:e.time,distance:e.car.distance,remaining:e.car.pit.remaining,health:e.car.pit.health});notify(e);};
  const update=s.update.bind(s);s.update=(dt,input)=>{
   update(dt,input);
   if(s.elapsed-__pitQA.lastSample>.095&&__pitQA.samples.length<350){
    __pitQA.lastSample=s.elapsed;
    for(const c of selected)__pitQA.samples.push({time:s.elapsed,id:c.id,state:c.state,phase:c.pit.phase,distance:c.distance,speed:c.speed,remaining:c.pit.remaining,laps:c.laps,health:c.pit.health});
   }
  };
  s.status='running';__render.dirty=true;
  return{ids,entry:s.track.pitLane.entry,fixtureCrashes:3,excludedCars:s.cars.length-2};
 });
}
async function state(){
 return page.evaluate(()=>{
  const s=__session,r=__render,result={time:s.elapsed,status:s.status,cars:s.cars.filter(c=>__pitQA.ids.includes(c.id)).map(c=>({id:c.id,state:c.state,distance:c.distance,laps:c.laps,pose:{x:c.pose.x,y:c.pose.y,z:c.pose.z},pit:{...c.pit}})),hud:{risk:document.querySelector('#map-risk').textContent,guide:document.querySelector('#guide').textContent,lane:document.querySelector('#lane > span').textContent},render:r.stats?.()??{type:'2d'}};
  if(r.cars&&r.camera){const m=r.cars.get(s.player.id),point=m?.userData.bodyBounds?.getCenter(r.rig.subject.clone());if(point){m.localToWorld(point);point.project(r.camera);result.playerCenterNDC=point.toArray();}result.pitModel=!!r.staticRoot?.getObjectByName('Box riparazioni · 5 secondi');}
  return result;
 });
}
function verifyService(data){
 for(const id of data.ids){
  const events=data.events.filter(e=>e.id===id),entry=events.find(e=>e.type==='pit-enter'),exit=events.find(e=>e.type==='pit-exit'),stop=events.find(e=>e.type==='pit-stop'),repaired=events.find(e=>e.type==='pit-repaired');
  for(const type of ['pit-required','pit-enter','pit-stop','pit-repaired','pit-exit'])assert.ok(events.some(e=>e.type===type),id+' missing '+type);
  assert.ok(Math.abs(exit.time-entry.time-5)<1e-8,id+' total pit is not exactly5s');assert.ok(Math.abs(repaired.time-stop.time-1.4)<1e-8,id+' parked portion is not1.4s');
  const parked=data.samples.filter(s=>s.id===id&&s.phase==='repairing');assert.ok(parked.length>=8);
  for(const p of parked){assert.ok(Math.abs(p.distance-stop.distance)<1e-9);assert.equal(p.speed,0);assert.equal(p.laps,0);}
 }
}

(async()=>{try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});page.setDefaultTimeout(8000);
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.badRequests.push({status:r.status(),url:r.url()});});
 await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');localStorage.setItem('slot08.hazards','off');});
 const source=fs.readFileSync(path.join(root,'src/main.js'),'utf8'),anchor='window.slot08=Object.freeze(';assert.ok(source.includes(anchor),'private injection anchor missing');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace(anchor,'window.__session=session;window.__render=renderer;'+anchor)}));
 report.threeLoad=await load('3d');assert.notEqual(report.threeLoad.type,'2d');assert.ok(report.threeLoad.pit);
 report.fixture=await fixture();await page.keyboard.down('Space');
 await wait(()=>__session.player.pit.phase==='entering');await page.keyboard.up('Space');await shot('pit-3d-entry');
 await wait(()=>__pitQA.ids.every(id=>__session.cars.find(c=>c.id===id).pit.phase==='repairing'));
 await wait(()=>/RIPARAZIONE/.test(document.querySelector('#lane > span').textContent));report.repair=await state();assert.match(report.repair.hud.lane,/(?:INGRESSO|RIPARAZIONE|RIENTRO).*\d\.\d s/);await shot('pit-3d-repair');
 report.countdownLayouts=[];
 for(const viewport of [{width:320,height:568},{width:844,height:390},{width:390,height:844}]){
  await page.setViewportSize(viewport);await page.waitForTimeout(100);
  const layout=await page.evaluate(()=>{
   const button=document.querySelector('#lane'),caption=button.querySelector(':scope > span'),b=button.getBoundingClientRect(),c=caption.getBoundingClientRect(),style=getComputedStyle(button),textStyle=getComputedStyle(caption);
   return{width:innerWidth,height:innerHeight,text:caption.textContent,disabled:button.disabled,pitActive:button.dataset.pitActive,opacity:Number(style.opacity),fontSize:parseFloat(textStyle.fontSize),color:textStyle.color,background:style.backgroundColor,button:{x:b.x,y:b.y,width:b.width,height:b.height},caption:{x:c.x,y:c.y,width:c.width,height:c.height},visible:style.visibility==='visible'&&style.display!=='none'};
  });
  assert.match(layout.text,/(?:INGRESSO|RIPARAZIONE|RIENTRO).*\d\.\d s/);assert.equal(layout.disabled,true);assert.equal(layout.pitActive,'true');assert.equal(layout.opacity,1);assert.equal(layout.visible,true);assert.ok(layout.fontSize>=14);
  const b=layout.button,c=layout.caption;assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=layout.width+.1&&b.y+b.height<=layout.height+.1);
  assert.ok(c.x>=b.x&&c.y>=b.y&&c.x+c.width<=b.x+b.width+.1&&c.y+c.height<=b.y+b.height+.1,'countdown must fit the button');
  report.countdownLayouts.push(layout);if(viewport.width!==390)await shot('pit-countdown-'+viewport.width);
 }
 report.checks.push({countdownVisible:true,viewports:report.countdownLayouts.map(l=>[l.width,l.height]),disabledButtonOpacity:1});
 await page.click('#pause');await wait(()=>__session.status==='paused');const paused=await state();
 await page.waitForTimeout(600);const held=await state();assert.equal(held.time,paused.time);
 assert.deepEqual(held.cars.map(c=>[c.distance,c.pit.remaining,c.pit.health]),paused.cars.map(c=>[c.distance,c.pit.remaining,c.pit.health]));report.checks.push({pauseFrozen:true,wallMilliseconds:600,remaining:held.cars.map(c=>c.pit.remaining)});
 await page.click('#resume');await wait(()=>__pitQA.ids.every(id=>{const c=__session.cars.find(c=>c.id===id);return c.pit.stops===1&&c.pit.phase==='none';}));
 report.service=await page.evaluate(()=>__pitQA);verifyService(report.service);report.exit=await state();await shot('pit-3d-exit');report.checks.push({bothDriversServiced:true,totalPitSeconds:5,parkedSeconds:1.4});

 // Diagnostic poses at the real merge and split, never a shortcut in a race.
 report.routes=[];
 for(const label of ['merge','split']){
  const details=await page.evaluate(label=>{
   const s=__session,t=s.track,route=t.routes49;const distance=label==='merge'?route.start+route.ramp-.02:(t.fork.start+t.fork.end)/2;
   for(const other of s.cars)if(other!==s.player){other.state='eliminated';other.eliminatedAt=s.elapsed;}
   const c=s.player;c.distance=distance;c.speed=0;c.throttle=0;c.pose=t.pose(distance,0);c.previousPose=c.pose;c.previousDistance=distance;c.lane=0;c.change=null;
   const p=t.sample(distance),lanes=t.lanes.map(lane=>t.pose(distance,lane));__render.setView('drone');__render.dirty=true;
   return{label,distance,progress:p.route?.progress,fork:p.fork?.offset,pairDistance:Math.hypot(lanes[0].x-lanes[1].x,lanes[0].y-lanes[1].y),branchDistance:Math.hypot(lanes[0].x-lanes[3].x,lanes[0].y-lanes[3].y)};
  },label);
  assert.ok(details.pairDistance<.01);if(label==='split')assert.ok(details.branchDistance>1.5);
  await page.waitForTimeout(350);await shot('route-'+label+'-3d');report.routes.push({...details,render:await state()});
 }

 report.twoLoad=await load('2d');assert.equal(report.twoLoad.type,'2d');await fixture();
 const advance=await page.evaluate(()=>{
  const s=__session;let ticks=0;
  while(s.player.pit.phase!=='repairing'&&ticks<120*12){s.update(1/120,{throttle:1,switchLane:false});ticks++;}
  if(s.player.pit.phase!=='repairing')throw new Error('2D fixture did not reach service bay');
  s.pause();return{ticks,simulatedSeconds:ticks/120,mode:'actual RaceSession.update at120Hz; no wall-time claim'};
 });report.twoFixture=advance;
 await page.click('#resume');await page.waitForTimeout(180);report.twoRepair=await state();assert.equal(report.twoRepair.cars[0].state,'pit');await shot('pit-2d-chase-repair');
 await page.click('#pause');await page.evaluate(async()=>{__render.setView('top');await __render.prepareRace(__session);});await page.click('#resume');await page.waitForTimeout(180);await shot('pit-2d-top-repair');
 assert.match(report.twoRepair.hud.lane,/(?:INGRESSO|RIPARAZIONE|RIENTRO).*\d\.\d s/);assert.deepEqual(report.errors,[]);assert.deepEqual(report.badRequests,[]);report.checks.push({fallbackServiceRenderedForInspection:true,viewModes:['drone','top']});
}catch(error){report.failure=String(error.stack||error);process.exitCode=1;}
finally{
 clearTimeout(watchdog);if(browser){let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(resolve=>{timer=setTimeout(resolve,2000);})]);}
 report.wallSeconds=(Date.now()-started)/1000;const file=path.join(output,'slot08-50-pit-visual.json');fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({report:file,wallSeconds:report.wallSeconds,checks:report.checks.length,screenshots:report.screenshots,errors:report.errors,failure:report.failure},null,2));
}
})();
