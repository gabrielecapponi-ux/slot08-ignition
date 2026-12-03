import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {RoadReflections,reflectionProxy}=await import('../src/render/road-reflections.js');
const {vividPaint}=await import('../src/render/paint-finish.js');
function fixture(){
 const root=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:'#ff360c'});
 const body=new THREE.Mesh(new THREE.BoxGeometry(.3,.08,.14),paint);body.position.y=.06;root.add(body);
 const shade=new THREE.Mesh(new THREE.PlaneGeometry(10,10),paint);shade.name='Ombra di contatto';root.add(shade);
 return{root,body,shade};
}
test('reflection uses the actual coloured geometry as one draw and excludes the contact decal',()=>{
 const {root,body}=fixture();root.position.set(17,2,8);root.rotation.y=.6;
 const proxy=reflectionProxy(root);proxy.geometry.computeBoundingBox();const bounds=proxy.geometry.boundingBox;
 assert.ok(Math.abs(bounds.max.x-.15)<1e-6&&Math.abs(bounds.min.y-.02)<1e-6);
 assert.equal(proxy.geometry.attributes.position.count,body.geometry.attributes.position.count);
 assert.equal(proxy.material.vertexColors,true);assert.ok(Math.abs(proxy.geometry.attributes.color.getX(0)-body.material.color.r)<1e-6);
 assert.equal(body.geometry.attributes.color,undefined,'reflection must not modify the source');
 proxy.geometry.dispose();proxy.material.dispose();
});
test('mirror preserves the projected plane and restores renderer state',()=>{
 const r=new RoadReflections({mobile:true}),{root}=fixture();root.position.y=.077;r.add(root);
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,390/844,.02,100);camera.position.set(-1.3,1.1,.2);camera.lookAt(0,.1,0);camera.updateMatrixWorld();
 // The asymmetric projection is used by framing: reflection must preserve it.
 camera.setViewOffset(390,844,0,20,390,844);
 const uniforms={carMirror:{},mirrorMatrix:{value:new THREE.Matrix4()},mirrorPlane:{value:new THREE.Vector4()},mirrorCenter:{value:new THREE.Vector3()},mirrorTexel:{value:new THREE.Vector2()},mirrorStrength:{value:0}};r.uniforms=[uniforms];
 const oldTarget={},color=new THREE.Color('#445566');let target=oldTarget,clearAlpha=.7,draws=0;
 const renderer={autoClear:false,shadowMap:{autoUpdate:true},getRenderTarget:()=>target,getClearAlpha:()=>clearAlpha,getClearColor:v=>v.copy(color),setClearColor:(c,a)=>{color.set(c);clearAlpha=a;},setRenderTarget:t=>{target=t;},render(){draws++;}};
 const pose={x:0,y:0,z:0,angle:0,grade:0,bank:0};r.render(renderer,world,camera,pose);
 assert.equal(draws,1);assert.equal(target,oldTarget);assert.equal(renderer.autoClear,false);assert.equal(clearAlpha,.7);assert.equal(color.getHexString(),'445566');
 assert.ok(r.target.width*r.target.height<=512*512);assert.ok(uniforms.mirrorStrength.value>0);
 const surface=new THREE.Vector3(.2,.075,.1),original=surface.clone().project(camera),reflected=surface.clone().applyMatrix4(r.textureMatrix);
 assert.ok(Math.abs(reflected.x-(.5-original.x*.5))<1e-6,'the reflected camera reverses handedness across the plane');
 assert.ok(Math.abs(r.plane.distanceToPoint(camera.position)+r.plane.distanceToPoint(r.camera.position))<1e-6);assert.ok(Math.abs(reflected.y-(original.y*.5+.5))<1e-6);
 r.render(renderer,world,camera,{...pose,loopPitch:Math.PI});assert.equal(draws,1);assert.equal(uniforms.mirrorStrength.value,0,'a loop must not reflect through another floor');
 renderer.render=()=>{throw new Error('test GPU loss');};assert.throws(()=>r.render(renderer,world,camera,pose));assert.equal(target,oldTarget);assert.equal(clearAlpha,.7);assert.equal(renderer.shadowMap.autoUpdate,true);
 r.destroy();assert.equal(r.proxies.size,0);
});
test('vivid lacquer increases chroma while keeping the selected hue and neutral pigments',()=>{
 const input=new THREE.Color('#ae4138'),a={},b={};input.getHSL(a,THREE.SRGBColorSpace);vividPaint('#ae4138').getHSL(b,THREE.SRGBColorSpace);
 assert.ok(b.s>a.s);assert.ok(Math.abs(a.h-b.h)<1e-5);assert.equal(vividPaint('#ffffff').getHexString(),'ffffff');assert.equal(vividPaint('#000000').getHexString(),'000000');
});
