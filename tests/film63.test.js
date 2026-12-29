import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {clusterGeometry63,patchMeshes63}=await import('../src/render/detail63.js');
const {Glow63,GLOW63,LAMPS63,glowScreen63,lampDirections63,tintOf63}=await import('../src/render/glow63.js');
const {REAL}=await import('../src/render/real-look55.js');
const triangles=g=>(g.index?.count??g.attributes.position.count)/3;

test('a phone gets fewer triangles in the same shape, colours and hard edges included',()=>{
 const ball=new THREE.SphereGeometry(1,64,48),light=clusterGeometry63(ball,.12);
 assert.ok(triangles(light)<triangles(ball)*.55);light.computeBoundingBox();
 for(const k of ['x','y','z']){assert.ok(Math.abs(light.boundingBox.max[k]-1)<.06);assert.ok(Math.abs(light.boundingBox.min[k]+1)<.06);}
 const box=clusterGeometry63(new THREE.BoxGeometry(1,1,1),.05);assert.equal(triangles(box),12);assert.equal(box.attributes.position.count,24,'a hard edge stays hard');
 const n=box.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-6);
});
test('a mesh as large as the room is cut into patches without losing a face',()=>{
 const root=new THREE.Group(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(40,40,90,90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial());root.add(mesh);
 const before=triangles(mesh.geometry),made=patchMeshes63(root,{cell:9,least:1000});assert.ok(made>9);assert.equal(root.children.length,made);
 assert.equal(root.children.reduce((n,m)=>n+triangles(m.geometry),0),before);
 for(const m of root.children){assert.equal(m.userData.whole63,before);assert.equal(m.geometry.attributes.position,mesh.geometry.attributes.position,'vertices are shared');assert.ok(m.geometry.boundingSphere.radius<10);}
 const small=new THREE.Group();small.add(new THREE.Mesh(new THREE.BoxGeometry()));assert.equal(patchMeshes63(small),0);
});
test('HDR lights are real HDR pictures: sixteen bits, transparent, PQ curve, and light to download',()=>{
 let total=0;
 for(const t of GLOW63.tints)for(const k of ['','-tubo']){
  const url=new URL(`../assets/hdr63/${t}${k}.png`,import.meta.url),b=readFileSync(url),at=b.indexOf('cICP');total+=statSync(url).size;
  assert.equal(b[24],16);assert.equal(b[25],6);assert.ok(at>0&&at<b.indexOf('IDAT'));assert.deepEqual([...b.subarray(at+4,at+8)],[12,16,0,1]);
 }
 assert.ok(total<60_000,'the phone waits for nothing: '+total);
});
test('every filmed world names its lamps, inside its own photograph',()=>{
 assert.deepEqual(Object.keys(LAMPS63).sort(),Object.keys(REAL).sort());
 for(const [theme,list] of Object.entries(LAMPS63)){
  for(const [u,e,size,tint,power] of list){assert.ok(u>=0&&u<1&&e>0&&e<45&&size>0&&size<6&&power>0&&power<=1);assert.ok(GLOW63.tints.includes(tint));}
  const d=lampDirections63(theme);assert.equal(d.length,list.length*2,'the strip repeats once');for(const l of d)assert.ok(Math.abs(Math.hypot(...l.dir)-1)<1e-9);
 }
 assert.deepEqual(['#ff2f9a','#25c8ff','#c8140f','#ffffff','#ffb040','#50ff40'].map(tintOf63),['rosa','ciano','rossa','bianca','ambra','verde']);
});
test('HDR lights load only where screen and browser can show them',()=>{
 const w=(screen,css)=>({matchMedia:()=>({matches:screen}),CSS:{supports:()=>css}});
 assert.equal(glowScreen63(w(true,true)),true);assert.equal(glowScreen63(w(false,true)),false);assert.equal(glowScreen63(w(true,false)),false);assert.equal(glowScreen63({}),false);
});
test('a lamp behind something gives no light, and points fall where the lens sees them',()=>{
 const camera=new THREE.PerspectiveCamera(50,2,.01,500);camera.updateMatrixWorld();const data=new Uint8Array(48*24*4),glow=new Glow63({},{camera,cinema:{beacon:{ready:true,width:48,height:24,data}}});glow.width=800;glow.height=400;
 const at={};assert.equal(glow.place(0,0,-5,at),true);assert.ok(Math.abs(at.x-400)<1e-6&&Math.abs(at.y-200)<1e-6);assert.equal(glow.place(0,0,5,at),false);
 assert.ok(glow.place(1,1,-5,at)&&at.x>400&&at.y<200);
 assert.equal(glow.burning(400,100),0);
 data[(18*48+24)*4]=200;assert.equal(glow.burning(400,100),1,'the picture burns in the upper half');assert.equal(glow.burning(400,300),0);
});
test('the page asks for every module at once, and each of them exists',()=>{
 const page=readFileSync(new URL('../index.html',import.meta.url),'utf8'),block=page.match(/<!--modules-->(.*?)<!--\/modules-->/s)[1],list=[...block.matchAll(/href="([^"?]+)/g)].map(m=>m[1]);
 assert.ok(list.length>150);assert.equal(new Set(list).size,list.length);for(const f of list)assert.ok(existsSync(new URL('../'+f,import.meta.url)),f);
 for(const f of ['src/main.js','src/render/scene3d.js','vendor/three.module.js'])assert.ok(list.includes(f),f);
});
test('the copy on the phone never hides an update and never keeps half a film',()=>{
 const source=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),self={location:{href:'https://gioco.test/slot/sw.js?v=63.0.0'},addEventListener(){}};
 const plan=new Function('self','caches','fetch',source+';return plan;')(self,{},()=>{});
 const ask=(path,o={})=>plan({url:'https://gioco.test/slot/'+path,method:'GET',mode:'no-cors',headers:new Headers(o.range?{range:o.range}:{}),...o});
 assert.equal(ask('',{mode:'navigate'}),'ask');assert.equal(ask('version.json?t=1'),'skip');assert.equal(ask('src/main.js?v=1'),'keep');assert.equal(ask('assets/a.webp'),'keep');
 assert.equal(ask('assets/film.mp4',{range:'bytes=0-1'}),'skip');assert.equal(ask('src/a.js',{method:'POST'}),'skip');
 assert.equal(plan({url:'https://altro.test/src/a.js',method:'GET',mode:'cors',headers:new Headers()}),'skip');
});
test('the graphics panel tells a phone the truth: its own pixels, and a saver that halves the rhythm',async()=>{
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},options:[],addEventListener(){},textContent:''});return nodes.get(id);};
 const kept={document:globalThis.document,window:globalThis.window};globalThis.document={getElementById:node};globalThis.window={location:{search:''}};
 try{
  const {installGraphics}=await import('../src/ui/graphics.js');
  const make=(mobile,displayHz)=>{const renderer={mobile,kind:'3d',quality:{displayHz,profile:{fps:60}},setQuality(){},stats:()=>({width:2556,height:1179,fps:30,scale:.5})},g=installGraphics({renderer,storage:null,pause(){},signal:undefined});g.update(1);return [g.slowScreen,node('graphics-detail').textContent];};
  const [slow,text]=make(true,30);assert.equal(slow,true);assert.match(text,/tutti i pixel dello schermo/);assert.match(text,/risparmio energetico/);assert.doesNotMatch(text,/4K/);
  assert.equal(make(true,60)[0],false);assert.equal(make(false,30)[0],false);assert.match(make(false,60)[1],/4K/);
 }finally{Object.assign(globalThis,kept);}
});
test('the braid throws sparks only when it really burns, and the pool never grows',async()=>{
 const {Sparks63,SPARKS63,sparkRate63}=await import('../src/render/sparks63.js');
 assert.equal(sparkRate63({speed:1.5}),0);assert.ok(sparkRate63({speed:4})>sparkRate63({speed:3}));assert.ok(sparkRate63({speed:4,lateral:1})>2*sparkRate63({speed:4}));assert.ok(sparkRate63({speed:3,turbo:true})>60);
 const scene=new THREE.Scene(),fx=new Sparks63(scene),model=new THREE.Object3D(),camera=new THREE.PerspectiveCamera();camera.position.set(-1,.4,0);model.updateMatrixWorld();
 const car={id:'player',speed:4.6,throttle:1,turbo:1,state:'slotted',distance:0},session={status:'running',cars:[car],player:car,track:{sample:()=>({curvature:.8})}},models=new Map([['player',model]]);
 for(let i=0;i<240;i++)fx.update(session,models,camera,1/60,true);
 const n=fx.mesh.geometry.instanceCount;assert.ok(n>8&&n<=SPARKS63.count,'sparks '+n);assert.ok(fx.glow>.1);
 for(let i=0;i<n;i++){assert.ok(fx.at.array[i*4+1]>-.02,'no spark falls through the road');assert.ok(fx.at.array[i*4+3]>0&&fx.at.array[i*4+3]<=1);}
 session.status='paused';const still=fx.at.array.slice(0,8);fx.update(session,models,camera,0,true);assert.deepEqual([...fx.at.array.slice(0,3)].map(v=>Math.round(v*1e4)),[...still.slice(0,3)].map(v=>Math.round(v*1e4)),'a pause freezes the air');
 fx.update(session,models,camera,1/60,false);assert.equal(fx.mesh.visible,false);assert.equal(fx.mesh.geometry.instanceCount,0);fx.destroy();assert.equal(scene.children.length,0);
});
