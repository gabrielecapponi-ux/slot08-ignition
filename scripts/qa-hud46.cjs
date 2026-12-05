// CPU layout audit: game scripts and images blocked, GPU and WebGL disabled.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-software-rasterizer']}),results=[];try{
 const page=await browser.newPage();await page.route('**/*',route=>['script','image'].includes(route.request().resourceType())?route.fulfill({body:'',status:200}):route.continue());
 await page.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173');await page.evaluate(()=>document.fonts.ready);
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1440,height:900}])for(const state of ['running','countdown','local3']){
  await page.setViewportSize(viewport);
  const result=await page.evaluate(state=>{
   const $=id=>document.getElementById(id),app=$('app');app.dataset.state=state==='countdown'?'countdown':'running';app.dataset.home='false';app.dataset.local=String(state==='local3');app.dataset.players=state==='local3'?'3':'1';app.dataset.garage='false';
   $('race-hud').hidden=false;$('lobby').hidden=true;$('mode-home').hidden=true;$('countdown').hidden=state!=='countdown';document.querySelector('.timing-bar').classList.toggle('show-signal',state==='countdown');
   $('controls-2').hidden=$('controls-3').hidden=state!=='local3';$('lap').textContent='99/∞';$('position').textContent='8/8';$('timer').textContent='99:59.999';
   const rect=node=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth};};
   return{viewport:[innerWidth,innerHeight],state,bar:rect(document.querySelector('.timing-bar')),fields:[...document.querySelectorAll('.timing-bar>div')].map(e=>({...rect(e),text:e.textContent,display:getComputedStyle(e).display})),pause:rect($('pause')),countdown:rect($('countdown')),lanes:[1,2,3].slice(0,state==='local3'?3:1).map(i=>({lane:rect($(i===1?'lane':'lane-'+i)),gas:rect($(i===1?'throttle':'throttle-'+i))})),overflow:document.documentElement.scrollWidth,timeLabel:document.querySelector('.timing-bar>div:nth-child(2) small').textContent,pauseName:$('pause').getAttribute('aria-label')};
  },state);results.push(result);
  assert.ok(result.bar.right<=viewport.width&&result.bar.x>=0,'timing HUD outside viewport');assert.ok(result.pause.width>=44&&result.pause.height>=44,'pause touch target');assert.equal(result.pauseName,'Pausa');assert.equal(result.timeLabel,'TEMPO');assert.ok(result.overflow<=viewport.width,'page horizontal overflow');
  if(state!=='countdown')for(const field of result.fields){assert.ok(field.height<=32,'readout must leave upper view free');assert.ok(field.scrollWidth<=field.clientWidth+1,'readout clips long race values');assert.notEqual(field.display,'none');}
  else assert.ok(result.countdown.right<=viewport.width&&result.countdown.width>0,'start signal must fit');
  for(const {lane,gas}of result.lanes){assert.ok(lane.bottom<=gas.y,'lane must remain above accelerator');assert.ok(lane.width>=44&&gas.width>=44);assert.ok(gas.right<=viewport.width&&gas.bottom<=viewport.height);}
 }
 console.log(JSON.stringify({cases:results.length,passed:true}));
}finally{await browser.close();fs.writeFileSync((process.env.QA_OUTPUT||'/tmp')+'/slot08-46-hud-layout.json',JSON.stringify({method:'Real HTML/CSS; JavaScript and images blocked; GPU/software WebGL disabled. Layout only, not a game performance test.',results},null,2)+'\n');}})().catch(e=>{console.error(e);process.exit(1);});
