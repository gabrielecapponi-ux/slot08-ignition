// Actual UI selection → saved setup → exact full/compact model on the grid.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.env.SLOT08_URL||'http://127.0.0.1:4173/',out=process.env.QA_OUTPUT||'/tmp/slot08-52-identity';fs.mkdirSync(out,{recursive:true});
const report={method:'Host Chrome mobile390x844 DPR2; real card clicks and saved profiles. Debug access reads actual render source UUID, never selects the car.',cars:[],errors:[],layouts:[]};
(async()=>{let browser;try{
 browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'});page.setDefaultTimeout(25000);
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
 const src=fs.readFileSync('src/main.js','utf8');await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:src.replace('window.slot08=Object.freeze(','window.__session=session;window.__render=renderer;window.slot08=Object.freeze(')}));
 await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');if(!localStorage.getItem('qa-garage51-seed')){localStorage.setItem('qa-garage51-seed','1');localStorage.setItem('slot08.profile.v2',JSON.stringify({restartRevision:51,careerRevision:50,progressionRevision:50,results:Array(80).fill(3),car:0,credits:5000,season:14,tutorial:true}));}});
 const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
 const identity=()=>page.evaluate(()=>{const r=__render,s=__session,c=r.garage?r.garageCar:s.player,model=r.cars.get(c.id),fleet=r.garage?r.fleet:r.compactFleet;return{garage:r.garage,selected:slot08.snapshot().selectedCar,chassis:c.chassis,assetChassis:fleet.exact(c.chassis)?.userData.chassisId,color:c.color,appearance:c.appearance,upgrades:c.upgrades,source:model?.userData.sourceId,expected:fleet.exact(c.chassis)?.uuid,exact:!!model?.userData.sourceId&&model.userData.sourceId===fleet.exact(c.chassis)?.uuid};});
 await page.goto(base);await ready();
 for(const id of (process.env.QA_LAYOUT_ONLY?[8]:Array.from({length:9},(_,i)=>i))){
  await page.click('#garage-open');await ready();await page.click('[data-garage-page=fleet]');await page.click('[data-car="'+id+'"]');await ready();
  await page.waitForFunction(id=>__render.garageCar.chassis===id&&__render.cars.get('workshop')?.userData.sourceId===__render.fleet.exact(id)?.uuid,id);
  const garage=await identity();assert.equal(garage.selected,id);assert.equal(garage.chassis,id);assert.equal(garage.exact,true);assert.equal(garage.assetChassis,id);assert.equal(await page.locator('#fleet-list [aria-pressed=true]').getAttribute('data-car'),String(id));
  const label=await page.locator('#garage-active-car50').innerText();assert.ok(label.includes(await page.locator('#atelier-model').innerText()));
  await page.screenshot({path:path.join(out,'car-'+id+'-garage.jpg')});await page.click('#garage-close');
  if(await page.locator('#home-race').isVisible())await page.click('#home-race');await page.click('#start');await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  const race=await identity();assert.equal(race.selected,id);assert.equal(race.chassis,id);assert.equal(race.color,garage.color);assert.deepEqual(race.upgrades,garage.upgrades);assert.deepEqual(race.appearance,garage.appearance);assert.equal(race.exact,true);assert.equal(race.assetChassis,id);report.cars.push({id,label,garage,race});
  await page.screenshot({path:path.join(out,'car-'+id+'-race.jpg')});await page.click('#pause');await page.click('#back-menu');await page.click('#mode-home-button');
 }
 await page.goto(new URL('?mondo=arcade',base).href);await page.waitForFunction(()=>window.slot08&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});report.directLink=await identity();assert.equal(report.directLink.chassis,8);assert.equal(report.directLink.selected,8);assert.equal(report.directLink.exact,true);assert.equal(report.directLink.assetChassis,8);
 await page.click('#pause');await page.click('#back-menu');await page.click('#garage-open');await ready();
 for(const [width,height] of [[320,568],[568,320],[844,390],[1440,900]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(300);
  for(const section of ['fleet','mechanics','paint']){
   await page.click('[data-garage-page='+section+']');await page.waitForTimeout(120);
   const layout=await page.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height};};return{width:innerWidth,height:innerHeight,document:document.documentElement.scrollWidth,primary:[...document.querySelectorAll('.garage-primary50 button')].map(r),close:r(document.getElementById('garage-close')),panel:r(document.querySelector('.garage-panel')),body:document.body.scrollWidth};});
   if(section==='paint'){
    const swatch=await page.locator('#paint-options button').first().boundingBox();assert.ok(swatch&&swatch.y>=layout.panel.y&&swatch.y+swatch.height<=layout.panel.y+layout.panel.height,'paint control hidden below repeated labels');
   }
   report.layouts.push({section,...layout});await page.screenshot({path:path.join(out,'layout-'+width+'-'+section+'.jpg')});
   assert.ok(layout.document<=width&&layout.body<=width,'horizontal overflow '+width+'/'+section);for(const box of [...layout.primary,layout.close])assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height,'hidden navigation');assert.ok(layout.panel.height>=90,'catalogue has no usable space');
   await page.screenshot({path:path.join(out,'layout-'+width+'-'+section+'.jpg')});
  }
 }
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({cars:report.cars.length,layouts:report.layouts.length,failure:report.failure,errors:report.errors}));}})();
