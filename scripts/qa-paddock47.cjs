// DOM/CPU only. The real game entrypoint and WebGL are disabled; no GPU benchmark.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-software-rasterizer','--disable-webgl']});
 const results=[],errors=[];const out=process.env.QA_OUTPUT||'/tmp';
 try{
 const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.route(/\/src\/boot\.js(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript',body:''}));
 await page.goto(process.env.SLOT08_URL||'http://127.0.0.1:4173');
 await page.evaluate(async()=>{
  const {Journey}=await import('./src/ui/journey.js'),{Workshop}=await import('./src/ui/workshop.js'),{Profile}=await import('./src/game/profile.js'),{createTrack}=await import('./src/track/catalog.js');
  const $=id=>document.getElementById(id);$('loading-screen').close();$('loading-screen').remove();
  for(const node of document.querySelectorAll('[disabled]'))node.disabled=false;
  const profile=new Profile({get:()=>null,set:()=>{}});profile.data.credits=50000;
  const session={track:createTrack(0,{variant:36,lanes:4}),status:'ready',cars:[],mode:'grandprix',level:0,carIndex:0,difficulty:'club',players:[],pause(){},configure(){},challenge:{enabled:true,key:'test',label:'Tre giri senza uscire',hint:'Dosare il gas in curva',reward:40}};
  const fleet={exact:()=>null,status:()=> 'loading',load:async()=>null,templates:new Map()};
  const renderer={fleet,ready:Promise.resolve(),kit:{},setGarage(){},setGarageMacro(){},inspect(){},orbit(){},fitPart(){},centerGarage(){},magnify(){},setGarageView(){}};
  const journey=new Journey({session,profile,choose:(mode,id)=>{window.chosen={mode,id};session.mode=mode;journey.refresh();},grid(){},home(){},restore(){}});
  const workshop=new Workshop(profile,session,renderer,()=>{});$('garage-open').addEventListener('click',()=>workshop.open());window.qa={journey,workshop,profile,session};
  journey.refresh();
 });
 await page.evaluate(()=>document.fonts.ready);
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.evaluate(()=>qa.journey.showHome());
  const snapshot=async(label)=>{await page.evaluate(()=>Promise.all([...qa.journey.motion.active.values(),...qa.workshop.motion.active.values()].map(animation=>animation.finished.catch(()=>{}))));return page.evaluate(label=>{
   const rect=node=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scroll:node.scrollWidth,client:node.clientWidth};};
   const main=document.querySelector('#garage[open]')??document.querySelector('#track-picker[open]')??document.querySelector('#mode-home:not([hidden])');
   const result={label,viewport:[innerWidth,innerHeight],pageWidth:document.documentElement.scrollWidth,main:rect(main),nodes:{}};
   for(const id of ['home-race','home-garage','tracks-open','garage-close','orbit-pad','part-bench','part-buy','garage-categories','track-picker-list']){const node=document.getElementById(id);if(node.getClientRects().length&&!node.closest('[hidden]'))result.nodes[id]=rect(node);}
   return result;
  },label);};
  let r=await snapshot('home');results.push(r);assert.ok(r.pageWidth<=viewport.width,'page overflow');assert.ok(r.main.scroll<=r.main.client+1,'home internal overflow');if(viewport.width>650){const hero=await page.evaluate(()=>({copy:document.querySelector('.paddock-heading').getBoundingClientRect().right,image:document.querySelector('.pit-cover').getBoundingClientRect().left}));assert.ok(hero.image>=hero.copy,'desktop and landscape hero must be two columns');}
  for(const id of ['home-race','home-garage','tracks-open'])assert.ok(r.nodes[id].width>=44&&r.nodes[id].height>=44,id+' target');
  await page.screenshot({path:out+'/slot08-47-home-'+viewport.width+'.png'});
  await page.click('#tracks-open');await page.fill('#track-filter','ponte');assert.ok(await page.locator('#track-picker-list button').count()>0);await page.locator('#track-picker-list button').first().click();
  r=await snapshot('picker');results.push(r);assert.ok(r.main.x>=0&&r.main.right<=viewport.width,'picker fits');assert.ok(r.main.scroll<=r.main.client+1,'picker internal overflow');
  await page.screenshot({path:out+'/slot08-47-picker-'+viewport.width+'.png'});
  await page.fill('#track-filter','impossibile inesistente');assert.ok(await page.locator('#track-picker-empty').isVisible());await page.focus('#tracks-close');await page.keyboard.press('Escape');assert.equal(await page.locator('#track-picker').evaluate(n=>n.open),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'tracks-open');
  await page.click('#home-garage');
  for(const department of ['fleet','mechanics','wing','paint','glass']){
   await page.evaluate(d=>qa.workshop.select(d),department);
   r=await snapshot('garage-'+department);results.push(r);assert.ok(r.main.right<=viewport.width&&r.main.bottom<=viewport.height+1,'garage fits');
   const bay=r.nodes['part-bench']??r.nodes['orbit-pad'];assert.ok(bay.width>=120&&bay.height>=100,'real camera preview has usable bounds');
   assert.ok(r.nodes['garage-close'].width>=44&&r.nodes['garage-close'].height>=44,'close target');
   const panel=await page.locator('.garage-panel').evaluate(n=>({client:n.clientWidth,scroll:n.scrollWidth,height:n.clientHeight}));assert.ok(panel.scroll<=panel.client+1,'garage catalogue clips horizontally');assert.ok(panel.height>=100,'catalogue remains scrollable');
   if(['fleet','mechanics','wing'].includes(department))await page.screenshot({path:out+'/slot08-47-garage-'+department+'-'+viewport.width+'.png'});
  }
  await page.evaluate(()=>qa.workshop.select('wing'));const choice=await page.evaluate(()=>qa.profile.data.appearance.wing+1);await page.locator('[data-choice="'+choice+'"]').click();const before=await page.evaluate(()=>qa.profile.data.credits);await page.click('#part-buy');assert.ok(await page.evaluate(choice=>qa.profile.data.appearance.wing===choice,choice));assert.ok(await page.evaluate(()=>qa.profile.data.credits)<=before);
  await page.click('#garage-close');assert.equal(await page.locator('#garage').evaluate(n=>n.open),false);
 }
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{qa.journey.showHome();qa.workshop.open();for(const d of ['wing','mechanics','paint','fleet'])qa.workshop.select(d);});assert.equal(await page.evaluate(()=>qa.workshop.motion.active.size),0);await page.click('#garage-close');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,cases:results.length,errors}));
 }finally{await browser.close();fs.writeFileSync(out+'/slot08-47-dom-checks.json',JSON.stringify({method:'Real HTML/CSS and Journey/Workshop; fake renderer; WebGL and GPU disabled. Not a game rendering or device performance test.',results,errors},null,2));}
})().catch(error=>{console.error(error);process.exit(1);});
