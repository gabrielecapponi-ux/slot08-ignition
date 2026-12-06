// Actual app/runtime captures. Own the GPU exclusively; no performance claims.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');const path=require('node:path');
const out=process.env.QA_OUTPUT||'/tmp/slot08-49-worlds';fs.mkdirSync(out,{recursive:true});
const worlds=(process.env.QA_WORLDS||'arcade,paddock,galleon,playroom,orbital,seaside').split(',');
const report={method:'Real Chrome WebGL app, phone390x844 DPR2, real home/start/pause navigation; card exported from same3D scene at640x360. Functional checks, not hardware performance.',worlds:[],errors:[],badRequests:[]};
(async()=>{let browser;try{browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage();
const source=fs.readFileSync('src/main.js','utf8');await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace('window.slot08=Object.freeze(','window.__render=renderer;window.__session=session;window.__loop=loop;window.slot08=Object.freeze(')}));
// Missing cards are being authored by this capture, and never reach production.
await page.route('**/assets/env49/cards/*.webp',r=>{const file=path.join('assets/env49/cards',r.request().url().split('/').pop());return fs.existsSync(file)?r.continue():r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#dbe3e7"/></svg>'});});
page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.badRequests.push([r.status(),r.url()]);});
await page.addInitScript(()=>{localStorage.setItem('slot08.audio','off');localStorage.setItem('slot08-graphics','photo');});await page.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
for(const id of worlds){await page.click('[data-playground="'+id+'"]');await page.click('#start');await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});await page.waitForTimeout(600);
 const entry=await page.evaluate(()=>({id:__session.track.theme,stats:__render.stats(),landmarks:__session.track.landmarks,worldChildren:__render.world.root.children.length,stage:slot08.snapshot().loading}));report.worlds.push(entry);
 await page.screenshot({path:out+'/'+id+'-drive.png'});
 await page.click('#pause');await page.evaluate(()=>__loop.stop());
 const hero=await page.evaluate(async(id)=>{const T=await import('three'),r=__render,t=__session.track,l=t.landmarks[0];if(!l)return null;const p=t.sample((l.start+l.end)/2),cam=r.camera;
  // Gallery camera, no gameplay/camera logic or world geometry is altered.
  const side=id==='paddock'?4:id==='orbital'?1.5:0,focus=new T.Vector3(p.x+p.nx*side,p.z+(id==='galleon'?3:1.2),p.y+p.ny*side);
  const distance=id==='arcade'?12:id==='paddock'?12:id==='galleon'?11:id==='orbital'?8:6;
  cam.position.set(focus.x-p.tx*distance+p.nx*distance*(id==='paddock'?-.85:.85),focus.y+distance*.58,focus.z-p.ty*distance+p.ny*distance*(id==='paddock'?-.85:.85));cam.clearViewOffset();cam.fov=52;cam.aspect=innerWidth/innerHeight;cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();r.scene.fog.near=80;r.scene.fog.far=240;r.world.roofs.visible=true;r.renderer.render(r.scene,cam);return {eye:cam.position.toArray(),focus:focus.toArray()};},id);entry.hero=hero;
 await page.screenshot({path:out+'/'+id+'-landmark.png'});
 if(id==='arcade'||id==='galleon'){
  await page.evaluate(id=>{const r=__render,t=__session.track,l=t.landmarks[0],p=t.sample(id==='arcade'?10.4:(l.start+l.end)/2),cam=r.camera;window.__hero49={position:cam.position.clone(),quaternion:cam.quaternion.clone(),fov:cam.fov};const side=id==='arcade'?-2.5:0,cx=p.x+p.nx*side,cz=p.y+p.ny*side;
   if(id==='arcade'){cam.position.set(cx-p.tx*2.7+p.nx*3.1,p.z+2.25,cz-p.ty*2.7+p.ny*3.1);cam.lookAt(cx,p.z+1.25,cz);cam.fov=49;}
   else{cam.position.set(cx-p.tx*7+p.nx*8,p.z+5.0,cz-p.ty*7+p.ny*8);cam.lookAt(cx-p.tx*1.5,p.z+3.6,cz);cam.fov=49;}
   cam.updateProjectionMatrix();cam.updateMatrixWorld();r.renderer.render(r.scene,cam);},id);
  await page.screenshot({path:out+'/'+id+'-close.png'});
  await page.evaluate(()=>{const r=__render,h=window.__hero49;r.camera.position.copy(h.position);r.camera.quaternion.copy(h.quaternion);r.camera.fov=h.fov;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld();r.renderer.render(r.scene,r.camera);});
 }

 if(id==='seaside'){
  const tube=await page.evaluate(()=>{const s=__session,r=__render,t=s.track;let best=0;for(let d=0;d<t.length;d+=.1)if(t.sample(d).z<t.sample(best).z)best=d;const p=s.player;p.distance=best;p.previousDistance=best;p.pose=t.pose(best,p.lane);p.previousPose=p.pose;r.rig.setMode('chase');r.rig.initial=true;r.render(s,1);r.renderer.render(r.scene,r.camera);return{distance:best,pose:p.pose,eye:r.camera.position.toArray(),tunnel:!!t.tunnelAt(best),seaLevel:t.seaLevel};});entry.tube=tube;await page.screenshot({path:out+'/seaside-tube.png'});
 }
 if(['arcade','paddock','galleon'].includes(id)){
  await page.setViewportSize({width:640,height:360});await page.waitForTimeout(80);
  const data=await page.evaluate(()=>{const r=__render;r.camera.clearViewOffset();r.camera.aspect=640/360;r.camera.updateProjectionMatrix();r.renderer.render(r.scene,r.camera);const c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(r.canvas,0,0,640,360);return c.toDataURL('image/webp',.88).split(',')[1];});fs.mkdirSync('assets/env49/cards',{recursive:true});fs.writeFileSync('assets/env49/cards/'+id+'.webp',Buffer.from(data,'base64'));
  await page.setViewportSize({width:390,height:844});
 }
 await page.evaluate(()=>__loop.start());await page.click('#back-menu');await page.click('#mode-home-button');console.log('captured',id);
}
}catch(error){report.failure=String(error.stack||error);process.exitCode=1;}finally{if(browser){let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(r=>timer=setTimeout(r,5000))]);}fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({worlds:report.worlds.length,errors:report.errors,badRequests:report.badRequests,failure:report.failure,out}));}})();
