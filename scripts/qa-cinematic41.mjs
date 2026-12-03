// Start the dev server first. Optional: PLAYWRIGHT_MODULE=/path/to/playwright/index.js
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const moduleName=process.env.PLAYWRIGHT_MODULE||'playwright';
const playwright=(await import(moduleName.startsWith('/')?pathToFileURL(moduleName).href:moduleName)).default;
const root=fileURLToPath(new URL('../',import.meta.url));
import {writeFileSync,mkdirSync} from 'node:fs';
const screenshotDir=process.env.QA_SCREENSHOTS?resolve(process.env.QA_SCREENSHOTS):null;
if(screenshotDir)mkdirSync(screenshotDir,{recursive:true});
const b=await playwright.chromium.launch({headless:true,channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:1000,height:650},deviceScaleFactor:1}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.route('**/fx41.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/addons/":"/vendor/addons/"}}</script><canvas id="game"></canvas>'}));await p.goto(new URL('fx41.html',process.env.SLOT08_URL||'http://127.0.0.1:4173/').href);
 const warm=await p.evaluate(async()=>{
  const THREE=await import('three'),{SkidEffects}=await import('/src/render/skid-effects.js'),{ImpactEffects}=await import('/src/render/impact.js'),{VehicleModels}=await import('/src/render/vehicle-models.js');const fleet=new VehicleModels(()=>{},{compact:true});await fleet.load(0);
  const r=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});r.setSize(1000,650);r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1.18;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#738c9a');scene.add(new THREE.HemisphereLight('#e8f4ff','#b39b7f',1.85));const light=new THREE.DirectionalLight('#ffedd2',2.4);light.position.set(-5,14,6);scene.add(light);
  const camera=new THREE.PerspectiveCamera(42,1000/650,.02,100);camera.position.set(.9,.65,1.2);camera.lookAt(.12,.12,0);camera.updateMatrixWorld();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshStandardMaterial({color:'#252b2e',roughness:.65}));floor.rotation.x=-Math.PI/2;scene.add(floor);
  const model=fleet.templates.get(0).clone(true);model.position.set(.15,.077,0);model.rotation.y=-.2;scene.add(model);
  for(const z of [-.22,.22]){const strip=new THREE.Mesh(new THREE.PlaneGeometry(10,.006),new THREE.MeshStandardMaterial({color:'#9fa9ae',metalness:.6,roughness:.2}));strip.rotation.x=-Math.PI/2;strip.position.set(0,.001,z);scene.add(strip)}
  const fx=new SkidEffects(scene),impact=new ImpactEffects(scene);await new Promise(resolve=>{function poll(){if(impact.map.image?.complete)resolve();else requestAnimationFrame(poll)}poll()});
  fx.spray.mesh.visible=true;for(const e of impact.emitters){e.mesh.visible=true;e.chips.visible=true;}await r.compileAsync(scene,camera);r.render(scene,camera);const programs=r.info.programs.length;impact.reset();
  window.fxTest={r,scene,camera,model,fleet,fx,impact};const draw=()=>{r.render(scene,camera);window.preview=requestAnimationFrame(draw)};draw();return {programs};
 });
 const results={};
 for(const kind of ['scrub','spray','impact']){
  results[kind]=await p.evaluate(kind=>{
   const {r,scene,camera,fx,impact,model}=fxTest;fx.reset();impact.reset();model.rotation.set(0,-.2,0);model.position.set(.15,.077,0);
   const car={id:'player',state:'slotted',color:'#c6f568',speed:3,skid:kind==='scrub'?.85:0,driftAngle:kind==='scrub'?.2:0,lane:0,distance:0,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0}};
   const track={length:20,conditions:[],rainWater:{wetnessAt:()=>kind==='spray'?.9:0,depthAt:()=>kind==='spray'?2:0}},times=[];
   if(kind==='impact'){
    car.state='derailed';car.recoverIn=3;car.crash={x:.15,y:0,z:.08,angle:0,contacts:1,lastContact:{serial:1,x:.15,y:0,z:.04,floorZ:0,speed:3.2,material:'road',part:'underbody'}};
    impact.update([car],true);fx.update([car],1/60,camera,false,false,track);car.recoverIn=2.88;impact.update([car],true);fx.update([], .1,camera);model.rotation.z=Math.PI/2;model.position.y=.095;
   }else for(let frame=0;frame<60;frame++){car.pose.x=-.8+frame*.016;car.distance=frame*.016;const t=performance.now();fx.update([car],1/60,camera,kind==='spray',false,track);times.push(performance.now()-t)}
   r.render(scene,camera);const matrix=Array.from(fx.smoke.instanceMatrix.array),drops=Array.from(fx.spray.mesh.instanceMatrix.array);fx.update([car],0,camera);
   return {programs:r.info.programs.length,puffs:fx.puffs.filter(p=>p.life).length,drops:fx.spray.pool.filter(p=>p.life).length,sparks:impact.emitters.filter(e=>e.mesh.visible).length,
    calls:r.info.render.calls,paused:matrix.every((v,i)=>v===fx.smoke.instanceMatrix.array[i])&&drops.every((v,i)=>v===fx.spray.mesh.instanceMatrix.array[i]),updateMeanMs:times.length?times.reduce((a,b)=>a+b)/times.length:null,updateMaxMs:times.length?Math.max(...times):null};
  },kind);if(screenshotDir)await p.screenshot({path:resolve(screenshotDir,'fx41-'+kind+'.png')});
 }
 const saturated=await p.evaluate(async()=>{
  const {r,scene,camera,fx,impact,model}=fxTest;impact.reset();fx.reset();model.visible=false;cancelAnimationFrame(window.preview);
  const cars=Array.from({length:8},(_,id)=>({id,state:'slotted',speed:3,skid:0,lane:0,distance:1,pose:{x:0,y:id*.12,z:0,angle:0,tx:1,ty:0}}));
  const track={rainWater:{wetnessAt:()=>1,depthAt:()=>3}};let start;const samples=[],times=[];
  return await new Promise(resolve=>{function tick(now){start??=now;for(const car of cars)car.pose.x=(now-start)*.0004-.6;const t=performance.now();fx.update(cars,1/60,camera,true,false,track);r.render(scene,camera);times.push(performance.now()-t);samples.push(now);if(now-start<3000)requestAnimationFrame(tick);else resolve({frames:samples.length,msMean:times.reduce((a,b)=>a+b)/times.length,msMax:Math.max(...times),fps:(samples.length-1)*1000/(now-start),capacity:{smoke:fx.puffs.length,drops:fx.spray.pool.length},activeDrops:fx.spray.pool.filter(p=>p.life).length,calls:r.info.render.calls,programs:r.info.programs.length});}requestAnimationFrame(tick)});
 });
 const report={environment:'Isolated staged FX preview, Chrome host GPU, 1000x650; not game or physical-phone benchmark.',warm,results,saturated,errors};writeFileSync(resolve(root,'docs/cinematic41-effects.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await b.close()}
