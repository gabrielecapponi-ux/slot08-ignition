// Actual renderer and geometry, with frozen diagnostic poses (not a driving benchmark).
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const pw=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href:'playwright'),{chromium}=pw.default??pw;
const root=process.env.SLOT08_URL??'http://127.0.0.1:4173',output=process.env.QA_OUTPUT??'docs';await fs.mkdir(output,{recursive:true});
const source=(await fs.readFile('src/main.js','utf8')).replace('window.slot08=Object.freeze(','window.__camera43={session,renderer,loop,hud};window.slot08=Object.freeze(');
const browser=await chromium.launch({channel:'chrome',headless:true}),results=[];
try{for(const [orientation,viewport] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){
 const page=await browser.newPage({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source}));
 await page.goto(root+'/?gara=hyper');await page.waitForFunction(()=>window.__camera43&&__camera43.session.status==='running'&&!slot08.snapshot().loading.active,{},{timeout:90000});
 await page.click('#pause');const before=await page.evaluate(()=>__camera43.renderer.camera.position.toArray());await page.selectOption('#pause-view','rail');await page.waitForTimeout(1400);
 const paused=await page.evaluate(()=>({status:__camera43.session.status,eye:__camera43.renderer.camera.position.toArray(),transitioning:__camera43.renderer.rig.transitioning}));
 assert.equal(paused.status,'paused');assert.equal(paused.transitioning,false);assert.ok(Math.hypot(...paused.eye.map((v,i)=>v-before[i]))>.1);
 await page.evaluate(()=>__camera43.loop.stop());const samples=[];
 for(const scenario of ['s-bend','tunnel','loop']){
  await page.evaluate(async scenario=>{
   const {session:s,renderer:r}=__camera43;s.level=scenario==='s-bend'?5:0;s.reset(scenario==='loop'?'masone':'race');await r.prepareRace(s);r.skipLaunch();
   const track=s.track;let distance;
   if(scenario==='loop')distance=track.base.loopZone.start+Math.PI*track.base.loopZone.radius;
   else if(scenario==='tunnel')distance=(track.tunnels[0].start+track.tunnels[0].end)/2;
   else{distance=track.length*.45;for(let i=10;i<80;i++){const p=track.sample(track.length*i/100);if(p.z>1&&Math.abs(p.curvature)>.1){distance=p.s;break;}}}
   for(const [i,car] of s.cars.entries()){car.distance=distance-Math.floor(i/track.laneCount)*.65;car.pose=track.pose(car.distance,car.lane);car.previousPose=null;car.previousDistance=null;car.crash=null;car.state='slotted';car.speed=0;}
   s.status='running';__camera43.hud.render(performance.now()/1000);
  },scenario);
  for(const mode of ['chase','drone','macro','rail']){
   const sample=await page.evaluate(async mode=>{
    const {session:s,renderer:r}=__camera43,THREE=await import('/vendor/three.module.js');r.setView(mode);r.rig.initial=true;r.dirty=true;r.render(s,1);
    const m=r.cars.get(s.player.id),box=m.userData.bodyBounds,center=m.localToWorld(box.getCenter(new THREE.Vector3())).project(r.camera),corners=[];
    for(let i=0;i<8;i++)corners.push(new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).applyMatrix4(m.matrixWorld).project(r.camera).toArray());
    return{mode,center:center.toArray(),corners,eye:r.camera.position.toArray(),fov:r.camera.fov,insideTunnel:!!r.rig.corridor.locate(r.camera.position),programs:r.renderer.info.programs.length};
   },mode);
   assert.ok(Math.abs(sample.center[0])<1e-6&&Math.abs(sample.center[1])<1e-6);assert.ok(sample.corners.every(c=>Math.abs(c[0])<.81&&Math.abs(c[1])<.81));
   if(scenario==='tunnel')assert.equal(sample.insideTunnel,true);
   samples.push({scenario,...sample});
   if((scenario==='s-bend'&&mode==='rail')||(scenario==='tunnel'&&mode==='chase')||(scenario==='loop'&&mode==='macro'))await page.screenshot({path:path.join(output,`camera43-${orientation}-${scenario}.png`)});
  }
 }
 assert.deepEqual(errors,[]);results.push({orientation,viewport,pausedViewChange:paused,samples,errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(path.join(output,'camera43-checks.json'),JSON.stringify({method:'Chrome desktop, mobile viewport/DPR2; four following views, real renderer with frozen diagnostic poses. No FPS claim.',results},null,2)+'\n');
console.log(JSON.stringify(results.map(r=>({orientation:r.orientation,views:r.samples.length,pausedTransition:r.pausedViewChange,errors:r.errors})),null,2));
