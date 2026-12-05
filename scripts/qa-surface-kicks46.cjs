const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');
(async()=>{
 process.env.PORT=process.env.PORT||'4186';const {server}=await import('./serve.mjs');
 if(!server.listening)await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:720,height:540},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/fx46',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;background:#d6ddcf;font:16px sans-serif}p{position:absolute;left:22px;top:10px;color:#162120;background:#ffffffdd;padding:12px}</style><p>Diagnostica isolata · frammenti al contatto</p><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script><canvas id="view"></canvas>'}));
  await page.goto('http://127.0.0.1:'+process.env.PORT+'/fx46');
  const setup=await page.evaluate(async()=>{
   const T=await import('three'),{SurfaceKicks}=await import('/src/render/surface-kicks.js');
   const scene=new T.Scene();scene.background=new T.Color('#d6ddcf');scene.add(new T.HemisphereLight('#ffffff','#77856d',3));const light=new T.DirectionalLight('#fff8e6',2);light.position.set(-2,4,3);scene.add(light);
   const camera=new T.PerspectiveCamera(42,720/540,.01,20);camera.position.set(-.42,.43,.42);camera.lookAt(-.08,.12,0);
   const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true});renderer.setSize(720,540);renderer.setPixelRatio(1);
   const deck=new T.Mesh(new T.PlaneGeometry(2,1.3),new T.MeshStandardMaterial({color:'#3e4547',roughness:.8}));deck.rotation.x=-Math.PI/2;deck.position.y=.077;scene.add(deck);
   const body=new T.Mesh(new T.BoxGeometry(.20,.06,.10),new T.MeshStandardMaterial({color:'#d2ed38',roughness:.26,metalness:.25}));body.position.set(.03,.13,0);scene.add(body);
   const fx=new SurfaceKicks(scene);fx.mesh.visible=true;await renderer.compileAsync(scene,camera);renderer.render(scene,camera);const warmPrograms=renderer.info.programs.length;fx.reset();
   window.probe={T,scene,camera,renderer,fx,warmPrograms};return{warmPrograms};
  });
  const samples=[];
  for(const type of ['leaves','ice','grit']){
   samples.push(await page.evaluate(type=>{
    const {scene,camera,renderer,fx,warmPrograms}=probe;fx.reset();const track={length:20,theme:type==='leaves'?'garden':'alpine',weather:type==='ice'?'snow':'dry',conditions:[{type,start:0,length:2,lane:1}]};
    const car={id:'p',state:'slotted',lane:1,distance:.1,speed:4,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0,nx:0,ny:1}};
    fx.update([car],1/120,track);for(let n=0;n<11;n++)fx.update([car],1/120,track);renderer.render(scene,camera);
    document.querySelector('p').textContent='Diagnostica isolata · '+{leaves:'foglie sollevate',ice:'scaglie di ghiaccio',grit:'graniglia'}[type];
    return{type,emitted:fx.cursor,active:fx.pool.filter(p=>p.life).length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs.length,warmPrograms,finite:fx.mesh.instanceMatrix.array.every(Number.isFinite),gpuError:renderer.getContext().getError()};
   },type));
   await page.screenshot({path:(process.env.QA_OUTPUT||'/tmp')+'/slot08-46-'+type+'.png'});
  }
  await page.evaluate(()=>{probe.fx.destroy();probe.renderer.dispose();});
  if(errors.length||samples.some(s=>s.gpuError||!s.finite||s.programs!==s.warmPrograms))throw Error(JSON.stringify({errors,samples}));
  console.log(JSON.stringify({method:'Isolated diagnostic scene, Chrome host WebGL, fixed physical scale. No gameplay FPS measurement; CPU campaign tests run concurrently.',setup,samples,errors},null,2));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
