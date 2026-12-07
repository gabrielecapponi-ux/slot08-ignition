import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {finishCarbon,temperCarbonEnvironment}=await import('../src/render/road-surface.js');
const {finishPaint,vividPaint}=await import('../src/render/paint-finish.js');
const {reflectionProxy,installRoadReflection}=await import('../src/render/road-reflections.js');

test('dry and wet carbon remain neutral dielectrics with independent, moderated environment reflection',()=>{
 const dry=finishCarbon(new THREE.MeshPhysicalMaterial(),false),wet=finishCarbon(new THREE.MeshPhysicalMaterial(),true);
 for(const m of [dry,wet]){
  assert.ok(Math.max(m.color.r,m.color.g,m.color.b)-Math.min(m.color.r,m.color.g,m.color.b)<1e-8,'carbon pigment must not add its own blue cast');
  assert.equal(m.metalness,0);assert.ok(m.envMapIntensity<.4);assert.ok(m.clearcoat>.8);
  assert.ok(m.roughness>.25&&m.roughness<.6);assert.ok(m.clearcoatRoughness>.08&&m.clearcoatRoughness<.25);
 }
 assert.ok(wet.color.r<dry.color.r&&wet.roughness<dry.roughness,'water darkens the substrate and polishes its film');
 assert.ok(wet.envMapIntensity>=dry.envMapIntensity);dry.dispose();wet.dispose();
});

test('enamel preserves the selected hue and neutral paints without the pastel floor',()=>{
 for(const hex of ['#c6f568','#8bbcff','#ef6763','#f1cf68','#ae4138','#d584ff']){
  const before={},after={},color=vividPaint(hex);new THREE.Color(hex).getHSL(before,THREE.SRGBColorSpace);color.getHSL(after,THREE.SRGBColorSpace);
  assert.ok(Math.abs(before.h-after.h)<1e-6);assert.ok(after.s>before.s||after.s>.99);
  assert.ok(after.l<=.53+1e-5);assert.ok(Math.min(color.r,color.g,color.b)<.025,'bright coloured enamel retains a low non-pigment channel');
 }
 for(const hex of ['#ffffff','#cccccc','#393939','#000000'])assert.equal(vividPaint(hex).getHexString(),hex.slice(1));
});

test('paint finish shares HDR ownership and keeps relief maps while avoiding white metallic pigment',()=>{
 const material=new THREE.MeshPhysicalMaterial({color:'#e84d36',metalness:.29}),env=new THREE.Texture(),relief=new THREE.Texture(),rotation=new THREE.Euler(0,.3,0);
 material.clearcoatNormalMap=relief;let disposed=0;env.addEventListener('dispose',()=>disposed++);
 const color=material.color.clone();finishPaint(material,{environment:env,rotation});
 assert.equal(material.envMap,env);assert.equal(material.clearcoatNormalMap,relief);assert.ok(material.color.equals(color));
 assert.equal(material.metalness,0);assert.equal(material.emissive.getHex(),0);assert.equal(material.emissiveIntensity,0);
 assert.ok(material.envMapIntensity<1&&material.clearcoatRoughness>=.06&&material.clearcoatRoughness<.1&&material.roughness>=.2);
 assert.ok(material.envMapRotation.equals(rotation));assert.equal(material.userData.paintFinish,true);
 const version=material.version;finishPaint(material,{environment:env,rotation});assert.equal(material.version,version,'same HDR binding must not recompile per frame');
 material.dispose();assert.equal(disposed,0,'the shared lighting resource stays owned by the lighting system');env.dispose();relief.dispose();
});

test('the local car reflection retains the vivid pigment and a single merged draw',()=>{
 const group=new THREE.Group(),paint=finishPaint(new THREE.MeshPhysicalMaterial({color:vividPaint('#ef6763')}));
 group.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.08,.14),paint));
 const proxy=reflectionProxy(group),colors=proxy.geometry.attributes.color;
 assert.equal(proxy.children.length,0);assert.equal(proxy.material.vertexColors,true);assert.equal(proxy.material.metalness,0);
 for(let i=0;i<colors.count;i++)assert.ok(Math.abs(colors.getX(i)-paint.color.r)<1e-6&&Math.abs(colors.getY(i)-paint.color.g)<1e-6&&Math.abs(colors.getZ(i)-paint.color.b)<1e-6);
 proxy.geometry.dispose();proxy.material.dispose();group.children[0].geometry.dispose();paint.dispose();
});

test('carbon IBL correction composes with the local mirror without changing its colour or adding samples',()=>{
 const material=finishCarbon(new THREE.MeshPhysicalMaterial()),renderer={id:'renderer'},shader={uniforms:{},vertexShader:THREE.ShaderLib.physical.vertexShader,fragmentShader:THREE.ShaderLib.physical.fragmentShader};
 let callbackRenderer,callbackMaterial;
 material.onBeforeCompile=function(s,r){callbackRenderer=r;callbackMaterial=this;temperCarbonEnvironment(s);};
 material.customProgramCacheKey=()=>'carbon45-neutral-ibl';installRoadReflection(material);material.onBeforeCompile(shader,renderer);
 assert.equal(callbackRenderer,renderer);assert.equal(callbackMaterial,material);assert.ok(material.customProgramCacheKey().includes('carbon45-neutral-ibl|'));
 assert.equal((shader.fragmentShader.match(/texture2D\(carMirror/g)||[]).length,3,'the existing three-sample mirror filter is unchanged');
 assert.ok(shader.fragmentShader.includes('iblIrradiance=carbonEnvironment(iblIrradiance)'));
 assert.ok(shader.fragmentShader.includes('clearcoatRadiance=carbonEnvironment(clearcoatRadiance)'));
 assert.ok(shader.fragmentShader.includes('reflected.rgb*weight'),'the coloured local-car reflection bypasses environment desaturation');
 assert.ok(!shader.fragmentShader.includes('carbonEnvironment(reflected'));
 assert.ok(shader.uniforms.carMirror);material.dispose();
});
