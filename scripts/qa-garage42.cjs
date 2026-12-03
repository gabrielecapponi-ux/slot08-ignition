// Visual/lifecycle QA; requires an installed Playwright via PLAYWRIGHT_MODULE and local server.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),errors=[],results=[];p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});await p.addInitScript(()=>{localStorage.setItem('slot08.audio','off');if(!localStorage.getItem('slot08.profile.v2'))localStorage.setItem('slot08.profile.v2',JSON.stringify({season:14,credits:2000,car:0,results:Array(100).fill(0)}));});await p.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173/');const ready=()=>p.waitForFunction(()=>window.slot08&&!slot08.snapshot().loading.active,{},{timeout:120000});await ready();await p.click('#garage-open');await ready();
 for(const [width,height] of [[390,844],[320,568],[430,932],[844,390]]){
  await p.setViewportSize({width,height});
  for(const category of ['fleet','mechanics','wing']){
   await p.locator('[data-category="'+category+'"]').click();await p.waitForTimeout(450);
   const metrics=await p.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};const visibleButtons=[...document.querySelectorAll('#garage button')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]'));const undersized=visibleButtons.filter(e=>{const r=e.getBoundingClientRect();return r.width<43.9||r.height<43.9}).map(e=>({id:e.id,text:e.textContent.slice(0,30),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}));const macro=document.querySelector('#part-macro'),ctx=macro.getContext('2d'),data=ctx.getImageData(0,0,macro.width,macro.height).data;let filled=0;for(let i=3;i<data.length;i+=4)if(data[i]>0)filled++;return{undersized,viewportOpacity:getComputedStyle(document.querySelector('#viewport')).opacity,preview:document.querySelector('#garage').dataset.preview,panel:rect('.garage-panel'),stage:rect('#orbit-pad'),macro:rect('#part-bench'),label:rect('.garage-preview-label'),header:rect('.atelier-nav'),thumbs:[...document.querySelectorAll('.hardware-thumb')].map(c=>({key:c.dataset.hardware,level:c.dataset.level,rendered:c.dataset.rendered})),macroPixelCoverage:filled/(data.length/4),pageOverflow:document.documentElement.scrollWidth>innerWidth};});if(metrics.undersized.length||metrics.pageOverflow||metrics.viewportOpacity!=='1')throw Error('Garage layout failed: '+JSON.stringify(metrics));results.push({width,height,category,...metrics});
   await p.screenshot({path:`/tmp/slot08-42-final-${category}-${width}.png`});
  }
 }
 await p.setViewportSize({width:390,height:844});await p.click('[data-category="fleet"]');await p.click('[data-car="1"]');await ready();
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('slot08.profile.v2')));
 if((await stored()).car!==0)throw Error('locked preview changed selected car');
 await p.click('[data-category="mechanics"]');await p.click('[data-preview-upgrade="motor"]');await p.waitForTimeout(150);
 const before=await p.locator('#bench-caption').textContent();if((await stored()).credits!==2000)throw Error('free preview charged credits');
 await p.click('#garage-show-car');const car=await p.locator('#garage').getAttribute('data-preview');await p.click('#garage-show-car');const part=await p.locator('#garage').getAttribute('data-preview');
 await p.click('[data-upgrade="motor"]');if((await stored()).upgrades.motor!==1||(await stored()).credits!==1900)throw Error('upgrade not persisted');
 await p.click('[data-category="wing"]');await p.click('[data-choice="3"]');if((await stored()).appearance.wing!==0)throw Error('part preview equipped before purchase');
 const buyBox=await p.locator('#part-buy').boundingBox();if(buyBox.y<0||buyBox.y+buyBox.height>844)throw Error('buy action not visible');await p.click('#part-buy');if((await stored()).appearance.wing!==3||(await stored()).credits!==1805)throw Error('part purchase not persisted');
 await p.waitForTimeout(500);await p.screenshot({path:'/tmp/slot08-42-final-purchased.png'});await p.click('#garage-close');await ready();await p.click('#garage-open');await ready();await p.click('[data-category="wing"]');
 if(await p.locator('[data-choice="3"]').getAttribute('aria-pressed')!=='true')throw Error('reopen lost equipped choice');
 results.push({previewCaption:before,car,part,freePreview:true,lockedPreviewPreservesCar:true,purchased:await stored()});
 if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({errors,results},null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
