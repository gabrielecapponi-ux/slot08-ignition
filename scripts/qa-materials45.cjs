const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs');
const output=process.env.QA_OUTPUT||'docs',url=process.env.SLOT08_URL||'http://127.0.0.1:4173';fs.mkdirSync(output,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text());});
 const source=fs.readFileSync('src/main.js','utf8').replace('window.slot08=Object.freeze(','window.__mat45={session,renderer,loop,hud};window.slot08=Object.freeze(');
 await page.route('**/src/main.js*',r=>r.fulfill({contentType:'application/javascript',body:source}));
 await page.addInitScript(()=>localStorage.setItem('slot08.audio','off'));
 await page.goto(url+'/?gara=hyper');await page.waitForFunction(()=>window.__mat45&&slot08.snapshot().status==='running'&&!slot08.snapshot().loading.active,{},{timeout:90000});await page.evaluate(()=>__mat45.loop.stop());
 const samples=[];
 for(const weather of ['dry','rain']){
  const sample=await page.evaluate(async weather=>{
   const {session:s,renderer:r,hud}=__mat45,T=await import('/vendor/three.module.js');s.level=0;s.hazards=false;s.reset('race');s.track.weather=weather;await r.prepareRace(s);r.skipLaunch();
   for(const [i,c]of s.cars.entries()){c.distance=2-Math.floor(i/4)*.65;c.pose=s.track.pose(c.distance,c.lane);c.previousPose=null;c.previousDistance=null;c.speed=0;c.crash=null;c.state='slotted';}
   s.status='running';r.setView('chase');r.rig.initial=true;r.dirty=true;hud.render(0);r.render(s,1);
   const gl=r.renderer.getContext(),patches=[];
   for(const ahead of [.65,1.15,1.7])for(const offset of [-.03,.18,.38]){
    const p=s.track.sample(s.player.distance+ahead),v=new T.Vector3(p.x+p.nx*offset,p.z+.075,p.y+p.ny*offset).project(r.camera);
    const x=Math.round((v.x+1)*r.canvas.width/2),y=Math.round((v.y+1)*r.canvas.height/2);
    if(x<5||y<5||x>r.canvas.width-6||y>r.canvas.height-6)continue;
    const pixels=new Uint8Array(9*9*4);gl.readPixels(x-4,y-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const rgb=[0,0,0];for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)rgb[k]+=pixels[i+k]/81;
    patches.push({ahead,offset,rgb:rgb.map(n=>+n.toFixed(2)),ndc:[v.x,v.y]});
   }
   const deck=r.staticRoot.getObjectByName('Piano in carbonio').material,body=[];r.cars.get(s.player.id).traverse(o=>{if(o.material?.userData.paintFinish)body.push({color:o.material.color.getHexString(),metal:o.material.metalness,env:o.material.envMapIntensity,explicit:!!o.material.envMap});});
   return{weather,patches,deck:{color:deck.color.getHexString(),env:deck.envMapIntensity,roughness:deck.roughness,coat:deck.clearcoatRoughness},body,reflection:{size:[r.reflections.target.width,r.reflections.target.height],strength:r.reflections.uniforms[0]?.mirrorStrength.value},stats:r.stats()};
  },weather);
  delete sample.stats.fps;samples.push(sample);await page.screenshot({path:output+'/materials45-'+weather+'.png'});
  await page.evaluate(()=>{const {session:s,renderer:r}=__mat45;r.setView('rail');r.rig.initial=true;r.render(s,1);});await page.screenshot({path:output+'/materials45-'+weather+'-palette.png'});
 }
 console.log(JSON.stringify({method:'Chrome host GPU, 390x844 DPR3, actual game render frozen in the same grid pose; no FPS measurement. Road RGB from 9x9 framebuffer patches at known physical road stations.',samples,errors},null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
