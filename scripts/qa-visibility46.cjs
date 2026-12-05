// Actual circuit meshes + actual GT: compare the covered car's pixels against
// the same frame without that car. This isolates depth, not general performance.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=process.env.QA_OUTPUT||'/tmp',label=process.env.QA_LABEL||'after';
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true}),report={label,cases:[],layouts:[],errors:[]};try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 const source=fs.readFileSync('src/main.js','utf8').replace('window.slot08=Object.freeze(','window.__qa46={session,renderer,loop,hud};window.slot08=Object.freeze(');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source}));
 await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 await page.goto((process.env.SLOT08_URL||'http://127.0.0.1:4173')+'/?mondo=orbital');
 await page.waitForFunction(()=>window.__qa46&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:120000});await page.evaluate(()=>__qa46.loop.stop());
 for(const id of ['orbital','underwater']){
  const result=await page.evaluate(async id=>{
   const T=await import('/vendor/three.module.js'),{session:s,renderer:r,hud}=__qa46;
   s.playgroundId=id;s.reset('playground');await r.prepareRace(s);r.skipLaunch();s.status='running';
   // Reflection proxies are intentionally excluded from this depth diagnostic:
   // removing a car must not change its mirror while testing deck occlusion.
   const reflections=r.reflections;r.reflections=null;
   const deck=r.staticRoot.getObjectByName('Piano in carbonio'),zone=s.track.base.loopZone??s.track.base.spiral;
   const start=zone.start,end=zone.end??zone.start+zone.length,ray=new T.Raycaster(),direction=new T.Vector3();
   let found;
   function pose(distance,mode,overhead=false){
    const c=s.player;c.distance=distance;c.previousDistance=undefined;c.previousPose=null;c.pose=s.track.pose(distance,c.lane);c.crash=null;c.state='slotted';c.speed=3;
    r.setView(mode);r.rig.initial=true;r.dirty=true;r.render(s,1,true);
    const m=r.cars.get(c.id),center=m.localToWorld(m.userData.bodyBounds.getCenter(new T.Vector3()));
    if(overhead){r.camera.position.copy(center).add(new T.Vector3(.01,6,.01));r.camera.lookAt(center);r.camera.updateMatrixWorld();}
    r.scene.updateMatrixWorld(true);direction.subVectors(center,r.camera.position).normalize();ray.set(r.camera.position,direction);ray.far=r.camera.position.distanceTo(center)-.12;
    const hit=ray.intersectObject(deck,false)[0];return hit?{distance,mode,overhead,center:center.toArray(),hitDistance:hit.distance,subjectDistance:r.camera.position.distanceTo(center),hitName:hit.object.name}:null;
   }
   for(const overhead of [false,true]){for(const mode of ['chase','rail','drone','macro']){for(let i=1;i<80;i++){found=pose(start+(end-start)*i/80,mode,overhead);if(found)break;}if(found)break;}if(found)break;}
   if(!found){r.reflections=reflections;throw new Error('No deck-occluded '+id+' pose found');}
   const model=r.cars.get(s.player.id),gl=r.renderer.getContext(),half=5,pixels=()=>{const a=new Uint8Array(11*11*4);gl.readPixels(Math.floor(r.canvas.width/2)-half,Math.floor(r.canvas.height/2)-half,11,11,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
   r.lastTime=performance.now();r.submitFrame(1/60,model);const visible=pixels();
   model.visible=false;r.lastTime=performance.now();r.submitFrame(1/60,model);const hidden=pixels();
   model.visible=true;r.lastTime=performance.now();r.submitFrame(1/60,model);
   let maxDifference=0,changedPixels=0;for(let i=0;i<visible.length;i+=4){let changed=false;for(let k=0;k<3;k++){const diff=Math.abs(visible[i+k]-hidden[i+k]);maxDifference=Math.max(maxDifference,diff);changed ||= diff>1;}if(changed)changedPixels++;}
   hud.last=-Infinity;hud.render(1);r.reflections=reflections;
   return{id,...found,patch:{width:11,height:11,maxDifference,changedPixels},buffer:[r.canvas.width,r.canvas.height]};
  },id);report.cases.push(result);await page.screenshot({path:path.join(output,`slot08-46-depth-${id}-${label}.png`)});
 }
 for(const size of [{width:390,height:844},{width:320,height:568},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(size);await page.evaluate(()=>{const{session:s,renderer:r,hud}=__qa46;r.setView('chase');r.rig.initial=true;r.dirty=true;r.render(s,1);hud.last=-Infinity;hud.render(2);});
  report.layouts.push(await page.evaluate(()=>{const box=id=>{const r=document.querySelector(id).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};return{viewport:[innerWidth,innerHeight],timing:box('.timing-bar'),fields:[...document.querySelectorAll('.timing-bar>div')].map(e=>{const r=e.getBoundingClientRect();return{text:e.innerText,width:r.width,height:r.height,right:r.right,bottom:r.bottom,scrollWidth:e.scrollWidth};}),pause:box('#pause'),lane:box('#lane'),gas:box('#throttle'),overflow:document.documentElement.scrollWidth};}));
  await page.screenshot({path:path.join(output,`slot08-46-hud-${size.width}-${label}.png`)});
 }
 assert.deepEqual(report.errors,[]);
 if(process.env.QA_EXPECT_OCCLUSION==='1')for(const c of report.cases)assert.equal(c.patch.changedPixels,0,'opaque real deck must occlude the car: '+c.id);
}catch(error){report.failure=String(error.stack||error);process.exitCode=1;}finally{await browser.close();fs.writeFileSync(path.join(output,`slot08-46-visibility-${label}.json`),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}})();
