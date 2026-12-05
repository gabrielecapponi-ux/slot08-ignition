// Functional garage audit: real UI,9cars×4views on phone anddesktop.
// PLAYWRIGHT_MODULE=/path/to/playwright/index.js QA_OUTPUT=/tmp/slot08-48-after node scripts/qa-garage48.cjs
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');
const out=process.env.QA_OUTPUT||'/tmp/slot08-48-after';fs.mkdirSync(out,{recursive:true});
const report={method:'Chrome host WebGL, fresh contexts, real UI preview (including locked cars), 390x844 DPR3 and1440x900 DPR1; 4 camera presets; no purchases; not a performance benchmark.',cases:[],errors:[],badRequests:[]};
(async()=>{let browser;try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const source=fs.readFileSync('src/main.js','utf8');
 for(const [width,height,dpr]of [[390,844,3],[1440,900,1]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:width<600,hasTouch:width<600});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.badRequests.push([r.status(),r.url()]);});
  await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
  await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace('window.slot08=Object.freeze(','window.__render=renderer;window.__session=session;window.__workshop=workshop;window.slot08=Object.freeze(')}));
  const ready=()=>page.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});
  await page.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});await ready();await page.click('#garage-open');await ready();await page.click('[data-category="fleet"]');
  await page.waitForTimeout(Number(process.env.QA_WARMUP_MS??8000));
  await page.evaluate(()=>window.__garageProfileBefore=JSON.stringify(__workshop.profile.data));
  for(const car of (process.env.QA_CARS||'0,1,2,3,4,5,6,7,8').split(',').map(Number)){
   await page.locator('[data-car="'+car+'"]').click();await ready();await page.waitForTimeout(300);
   for(const angle of ['0.65','0','1.57','2.6']){
    await page.click('[data-angle="'+angle+'"]');await page.waitForTimeout(550);
    const data=await page.evaluate(async()=>{
     const T=await import('three');
     const r=window.__render,m=r.cars?.get('workshop'),cam=r.camera,pad=document.querySelector('#orbit-pad').getBoundingClientRect();
     const result={kind:r.kind,mobile:r.mobile,stats:r.stats(),preview:document.querySelector('#garage').dataset.preview,workshopCar:r.garageCar?.chassis,camera:{position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),fov:cam.fov,near:cam.near,far:cam.far,view:cam.view},bay:{x:pad.x,y:pad.y,w:pad.width,h:pad.height},lighting:{tone:r.renderer.toneMapping,exposure:r.renderer.toneMappingExposure,shadow:r.renderer.shadowMap.enabled,environment:r.scene.environmentIntensity,environmentImage:[r.scene.environment?.image?.width,r.scene.environment?.image?.height],sun:r.sun.intensity,hemi:r.hemi.intensity,fill:r.fill.intensity,point:r.garageLight.intensity,ao:!!r.garageAO},materials:[],normals:{vertices:0,missing:0,bad:0},projections:[]};
     result.savedProfileUnchanged=JSON.stringify(__workshop.profile.data)===window.__garageProfileBefore;result.previewPaint=r.garageCar?.appearance.paint;
     if(m){const mats=new Set();m.updateMatrixWorld(true);m.traverse(n=>{if(!n.isMesh)return;for(const mat of [].concat(n.material)){if(mats.has(mat.uuid))continue;mats.add(mat.uuid);result.materials.push({name:mat.name,type:mat.type,color:mat.color?.getHexString(),roughness:mat.roughness,metalness:mat.metalness,clearcoat:mat.clearcoat,coatRoughness:mat.clearcoatRoughness,env:mat.envMapIntensity,opacity:mat.opacity,transparent:mat.transparent,depthWrite:mat.depthWrite,map:!!mat.map,normal:!!mat.normalMap});}const p=n.geometry.attributes.position,a=n.geometry.attributes.normal;result.normals.vertices+=p.count;if(!a)result.normals.missing+=p.count;else for(let i=0;i<a.count;i++){const len=Math.hypot(a.getX(i),a.getY(i),a.getZ(i));if(!Number.isFinite(len)||len<.5||len>1.5)result.normals.bad++;}});const b=m.userData.bodyBounds;if(b)for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=r.rig.focus.clone().set(x,y,z);m.localToWorld(p);p.project(cam);result.projections.push([(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2,p.z]);}const direction=r.rig.focus.clone().sub(cam.position),ray=new T.Raycaster(cam.position,direction.clone().normalize(),0,direction.length()-.02);result.occluders=ray.intersectObjects(r.atelier.children.filter(n=>n.visible),false).map(h=>h.object.name);result.source=m.userData.sourceId;result.bounds=b?{min:b.min.toArray(),max:b.max.toArray()}:null;}return result;
    });
    report.cases.push({width,height,dpr,car,angle,...data});
    if(!data.savedProfileUnchanged)throw Error('Card preview changed saved profile');
    if(data.occluders.length)throw Error('Workshop occludes car '+car+' / '+width+' / '+angle+': '+data.occluders.join(', '));
    for(const [x,y,z]of data.projections)if(x<data.bay.x||x>data.bay.x+data.bay.w||y<data.bay.y||y>data.bay.y+data.bay.h||z< -1||z>1)throw Error('Car clips '+car+' / '+width+' / '+angle);await page.screenshot({path:out+'/car-'+car+'-'+width+'-'+angle+'.jpg',quality:85});
   }
   if(car===0){
    await page.click('#under-view');await page.waitForTimeout(700);
    const inspection=await page.evaluate(()=>{const r=window.__render;return{camera:r.camera.position.toArray(),target:r.rig.focus.toArray(),stage:r.stage.visible,supports:r.atelier.userData.inspectionSupports.map(n=>n.visible)};});
    if(inspection.stage||inspection.supports.some(Boolean))throw Error('Lift blocks underside inspection');
    (report.inspections??=[]).push({width,...inspection});await page.screenshot({path:out+'/car-0-'+width+'-under.jpg',quality:85});
    await page.click('#garage-center');await page.waitForTimeout(400);
   }
   console.log('captured',width,car);
  }
  await page.click('#garage-close');await page.click('[data-playground="playroom"]');await page.click('#start');
  await page.waitForFunction(()=>slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});
  const raceState=()=>page.evaluate(()=>{const r=__render,s=__session,m=r.cars.get(s.player.id),p=m.userData.bodyBounds.getCenter(r.rig.focus.clone());m.localToWorld(p);p.project(r.camera);return{distance:s.player.distance,speed:s.player.speed,state:s.player.state,wheelAngle:m.userData.motion?.angle,centerNDC:p.toArray(),stats:r.stats()};});
  const before=await raceState();await page.screenshot({path:out+'/race-'+width+'-grid.jpg',quality:85});
  await page.keyboard.down('Space');await page.waitForTimeout(900);const moving=await raceState();await page.screenshot({path:out+'/race-'+width+'-moving.jpg',quality:85});await page.keyboard.up('Space');
  if(!(moving.distance>before.distance&&moving.speed>0&&moving.wheelAngle!==before.wheelAngle))throw Error('Driving/wheel motion did not advance');
  (report.races??=[]).push({width,before,moving});
  await context.close();
 }
}catch(error){report.failure=String(error.stack||error);process.exitCode=1;}finally{if(browser){let timer;await Promise.race([browser.close().finally(()=>clearTimeout(timer)),new Promise(r=>timer=setTimeout(r,5000))]);}fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({cases:report.cases.length,errors:report.errors,badRequests:report.badRequests,failure:report.failure,out}));}})();
