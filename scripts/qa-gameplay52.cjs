// Exclusive GPU slot required. Diagnostic staging only; no race/FPS claims.
// Run after the release server is ready. This script never changes source files.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.QA_OUTPUT||'/tmp/slot08-52-gameplay';
const url=process.env.SLOT08_URL||'http://127.0.0.1:4173';
fs.mkdirSync(out,{recursive:true});
const report={method:'Declared diagnostic fixtures in the actual WebGL scene. The simulation clock is stopped for reproducible staging and the inspection camera is fitted to the feature, not presented as the normal racing camera. Obstacles use the production analytic motion and collision system. The contact fixture keeps the real Session.onEvent callback. No FPS or complete-race claim.',checks:[],errors:[],badRequests:[]};
(async()=>{let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.badRequests.push([r.status(),r.url()]);});
  await page.route('**/src/main.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text())+'\nwindow.__qa52={renderer,session,loop,hud,sound};'});});
  await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');localStorage.setItem('slot08-graphics','photo');localStorage.setItem('slot08.camera','drone');});
  await page.goto(url+'/?gara=hyper',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__qa52&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  await page.evaluate(()=>__qa52.loop.stop());
  async function course(id){
   await page.evaluate(async id=>{const{session:s,renderer:r}=__qa52;s.careerIndex=id;s.mixCareer=null;s.archiveMode=false;s.assisted=false;s.difficulty='club';s.weatherChoice='dry';s.hazards=false;s.reset('race');s.cars=s.cars.slice(0,1);s.track.conditions=[];s.track.activeSurface=null;s.skillRun.enabled=false;s.challenge.enabled=false;await r.prepareRace(s);s.status='running';r.rig.cancelLaunch();r.rig.setMode('drone');},id);
  }
  async function shot(label,inspection='object'){
   const check=await page.evaluate(async({inspection})=>{
    const THREE=await import('three');const{session:s,renderer:r,hud}=__qa52;
    r.rig.initial=true;for(let i=0;i<3;i++){r.lastTime=performance.now()-1000/60;r.render(s,1);}hud.render(performance.now()/1000+1);
    const o=s.obstacles.state,c=s.player,points=[],focus=new THREE.Vector3();let p,distance;
    if(inspection==='chicane'){
     const route=s.track.routes49;for(let i=0;i<=24;i++)for(const lane of [0,3]){const q=s.track.pose(route.start+(route.end-route.start)*i/24,lane);points.push(new THREE.Vector3(q.x,q.z+.08,q.y));}
     const box=new THREE.Box3().setFromPoints(points);box.getCenter(focus);const size=box.getSize(new THREE.Vector3());distance=Math.max(size.x,size.z)*1.25+3;p=s.track.sample((route.start+route.end)/2);
    }else{
     p=s.track.sample(o.start);focus.set(o.cx,o.base+(o.motion==='swing'?.85:.30),o.cy);distance=o.motion==='swing'?4.8:3.8;
     points.push(new THREE.Vector3(o.x,o.z,o.y));
     if(o.motion==='swing')points.push(new THREE.Vector3(o.cx,o.base+.077+o.radius+o.armLength,o.cy));
    }
    const direction=new THREE.Vector3(p.nx*.65-p.tx*.25,1.1,p.ny*.65-p.ty*.25).normalize();
    r.camera.fov=48;r.camera.position.copy(focus).addScaledVector(direction,distance);r.camera.up.set(0,1,0);r.camera.lookAt(focus);r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);
    r.renderer.render(r.scene,r.camera);
    const clip=points.map(v=>{const p=v.clone().project(r.camera);return{x:p.x,y:p.y,z:p.z};});const{fps,targetFps,...renderStats}=r.stats();
    return{career:s.track.career.id,world:s.track.theme,time:s.elapsed,car:{state:c.state,distance:c.distance,crashes:c.crashes,z:c.pose.z},obstacle:{...o},route:s.track.routes49,chicane:s.track.chicane52,head:r.obstacles.mesh.position.toArray(),armVisible:r.obstacles.arm.visible,armLengths:r.obstacles.armParts.map(m=>m.scale.y),clip,renderer:{...renderStats,programs:r.renderer.info.programs?.length??0},camera:'diagnostic fitted camera'};
   },{inspection});
   assert.equal(check.renderer.type,'3d');assert.ok(check.clip.every(p=>Number.isFinite(p.x)&&Math.abs(p.x)<.99&&Math.abs(p.y)<.99&&p.z>=-1&&p.z<=1),`${label}: inspected geometry must be inside the picture`);
   report.checks.push({label,...check});await page.screenshot({path:path.join(out,label+'.png')});return check;
  }
  // 1. The actual S-shaped single rail, with a stock car on its middle guide.
  await course(1);
  report.chicaneGeometry=await page.evaluate(()=>{const s=__qa52.session,c=s.player,r=s.track.routes49;c.distance=(r.start+r.end)/2;c.lane=0;c.pose=s.track.pose(c.distance,c.lane);c.previousPose=c.pose;c.speed=0;
   const poses=s.track.lanes.map(l=>s.track.pose(c.distance,l));return{lanes:r.lanes,maximumSeparation:Math.max(...poses.map(p=>Math.hypot(p.x-c.pose.x,p.y-c.pose.y,p.z-c.pose.z))),amplitude:s.track.chicane52.amplitude};});
  assert.equal(report.chicaneGeometry.lanes,1);assert.ok(report.chicaneGeometry.maximumSeparation<1e-8);assert.ok(report.chicaneGeometry.amplitude>0);
  await shot('01-single-slot-S','chicane');
  // Safe real spawn selection, then elapsed-time samples of the same event.
  async function obstacle(id,motion){
   await course(id);
   return page.evaluate(({motion})=>{const s=__qa52.session,system=s.obstacles,c=s.player;system.state.serial=1;
    let found=false;for(let distance=0;distance<s.track.length&&!found;distance+=2)found=system.spawn([],{distance,speed:2},0);
    if(!found)throw new Error('No safe production obstacle site');if(system.state.motion!==motion)throw new Error('Unexpected contextual motion');
    const o=system.state;c.distance=o.start-3;c.lane=0;c.pose=s.track.pose(c.distance,0);c.previousPose=c.pose;c.speed=0;return{start:o.started,duration:o.duration,motion:o.motion};
   },{motion});
  }
  async function at(time){return page.evaluate(time=>{const s=__qa52.session,delta=Math.max(0,time-s.elapsed);s.obstacles.update(delta,s.cars,s.player,s.physics,time,true);s.elapsed=time;return{...s.obstacles.state};},time);}
  // 2. A single ball bounce. Start/apex/end use the production equation.
  const bounce=await obstacle(0,'bounce');
  await at(bounce.start);const begin=await shot('02-ball-bounce-start');
  await at(bounce.start+bounce.duration*.275);const apex=await shot('03-ball-bounce-apex');
  await at(bounce.start+bounce.duration*.999);const end=await shot('04-ball-bounce-end');
  assert.equal(begin.obstacle.phase,'crossing');assert.equal(apex.obstacle.phase,'crossing');assert.equal(end.obstacle.phase,'crossing');
  assert.ok(apex.obstacle.z>begin.obstacle.z+.10);assert.ok(end.obstacle.z<apex.obstacle.z);
  // The actual second event is low enough to contact after landing. The car
  // advances through the normal session loop and retains the production callback.
  await course(0);
  report.contact=await page.evaluate(async()=>{const{session:s,sound}=__qa52;const{obstacleMotion52}=await import('/src/game/obstacle-motion52.js');if(!sound.enabled)await sound.toggle();const c=s.player;s.hazards=true;s.nextSurface=Infinity;c.distance=25.4;c.lane=0;c.pose=s.track.pose(c.distance,0);c.previousPose=c.pose;c.speed=4;c.throttle=.6;c.rejoinUntil=0;const p=s.track.sample(26),o=s.obstacles.state;
   Object.assign(o,{motion:'bounce',type:'ball',label:'PALLONE IN RIMBALZO',phase:'crossing',started:.15-.70*2.4,time:0,duration:2.4,start:26,span:s.track.width/2+.45,side:1,cx:p.x,cy:p.y,base:p.z,nx:p.nx,ny:p.ny,tx:p.tx,ty:p.ty});Object.assign(o,obstacleMotion52(o,0));
   sound.update(s,true);for(let i=0;i<60&&c.state==='slotted';i++){c.previousPose=c.pose;s.update(1/120,{throttle:.6});}
   return{audio:sound.snapshot(),state:c.state,crashes:c.crashes,notice:s.notice,object:o.phase,fixture:'physical car approaching the grounded final part of the production bounce; real session callback'};
  });
  assert.equal(report.contact.audio.active,true);assert.ok(report.contact.audio.transientVoices>0);assert.equal(report.contact.state,'derailed');assert.equal(report.contact.crashes,1);assert.equal(report.contact.object,'deflected');
  await shot('05-ball-real-contact');
  // 3. Cargo crane inside the dry observation dome, with its real support.
  const swing=await obstacle(60,'swing');await at(swing.start+swing.duration*.5);
  const crane=await shot('06-suspended-cargo-dome');assert.equal(crane.world,'underwater');assert.equal(crane.armVisible,true);
  assert.ok(Math.abs(crane.head[0]-crane.obstacle.x)<1e-8&&Math.abs(crane.head[1]-crane.obstacle.z)<1e-8&&Math.abs(crane.head[2]-crane.obstacle.y)<1e-8);
  assert.ok(Math.abs(crane.armLengths[2]-crane.obstacle.armLength)<1e-8);
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.badRequests,[]);
 }catch(error){report.failure=String(error.stack||error).replaceAll(process.cwd()+'/','');process.exitCode=1;}
 finally{await browser?.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({checks:report.checks.length,errors:report.errors,badRequests:report.badRequests,failure:report.failure,out}));}
})();
