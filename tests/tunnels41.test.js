import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {tunnelCover,tunnelCoverAt,tunnelShade,installCarShelter}=await import('../src/render/tunnel-lighting.js');
const {Scene3D}=await import('../src/render/scene3d.js');
const {WeatherCanopy}=await import('../src/render/weather-canopy.js');
const {RaceSession}=await import('../src/game/session.js');

test('shelter fades only inside a real portal; a following camera never changes the weather',()=>{
 const track=createTrack(0,{lanes:4}),t=track.tunnels[0];
 assert.equal(tunnelCover(track,t.start-.1),0);assert.equal(tunnelCover(track,t.start),0);
 assert.equal(tunnelCover(track,t.end),0);assert.equal(tunnelCover(track,t.end+.1),0);
 assert.ok(tunnelCover(track,(t.start+t.end)/2)>.99);
 let previous=0;
 for(let s=t.start-.5;s<t.start+1;s+=.01){const value=tunnelCover(track,s);assert.ok(Math.abs(value-previous)<.03);previous=value;}
 const shade=tunnelShade(track);assert.ok(shade.geometry.attributes.position.array.every(Number.isFinite));
 assert.ok(shade.geometry.attributes.cover.array.every(v=>v>=0&&v<=1));assert.equal(shade.material.depthWrite,false);
 shade.geometry.dispose();shade.material.dispose();
});
test('rain canopy is world-aligned, depth occluded, bounded and disposable',()=>{
 assert.equal(new WeatherCanopy('dry').mesh,undefined);
 for(const weather of ['rain','snow']){
  const canopy=new WeatherCanopy(weather),camera=new THREE.PerspectiveCamera();camera.position.set(1,2,3);
  canopy.update(camera,10);assert.ok(canopy.mesh.position.equals(camera.position));assert.equal(canopy.mesh.material.depthTest,true);
  assert.equal(canopy.mesh.material.depthWrite,false);assert.equal(canopy.mesh.material.uniforms.clock.value,10);
  assert.ok(canopy.noise.image.data.byteLength<=65536);
  let released=0;for(const value of [canopy.noise,canopy.mesh.geometry,canopy.mesh.material])value.addEventListener('dispose',()=>released++);
  canopy.update(camera,10,false);assert.equal(canopy.mesh.visible,false);canopy.destroy();assert.equal(released,3);
 }
});
test('sheltered car materials share a shader program but do not dim another car or the kit',()=>{
 const kitMaterial=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(),make=()=>{
  const root=new THREE.Group();root.add(new THREE.Mesh(geometry,kitMaterial),new THREE.Mesh(geometry,kitMaterial));installCarShelter(root);return root;
 },a=make(),b=make();
 assert.notEqual(a.children[0].material,kitMaterial);assert.equal(a.children[0].material,a.children[1].material);
 assert.notEqual(a.children[0].material,b.children[0].material);
 assert.equal(a.children[0].material.customProgramCacheKey(),b.children[0].material.customProgramCacheKey());
 a.userData.shelter.value=.42;assert.equal(b.userData.shelter.value,0);
 const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};a.children[0].material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.carShelter,a.userData.shelter);assert.ok(shader.fragmentShader.includes('outgoingLight*=1.0-carShelter'));
 for(const root of [a,b])root.children[0].material.dispose();geometry.dispose();kitMaterial.dispose();
});
test('race runoff advances with simulation only and a new race clears accumulated water',()=>{
 const s=new RaceSession();s.archiveMode=true;s.weatherChoice='rain';s.reset('race');const water=s.track.rainWater;
 s.update(1,{throttle:0});assert.equal(water.elapsed,0);
 s.start();s.update(1,{throttle:0});assert.ok(water.elapsed>.9);s.pause();const before=water.elapsed;
 s.update(10,{throttle:0});assert.equal(water.elapsed,before);s.resume();s.update(1,{throttle:0});assert.ok(water.elapsed>before);
 s.reset('race');assert.notEqual(s.track.rainWater,water);assert.equal(s.track.rainWater.elapsed,0);
 s.weatherChoice='dry';s.reset('race');assert.equal(s.track.rainWater,null);
});
test('crash shelter uses physical location and height, including the curved inner roof',()=>{
 const track=createTrack(0,{lanes:4}),t=track.tunnels[0],p=track.sample((t.start+t.end)/2);
 const point=(side,z)=>({x:p.x+p.nx*side,y:p.y+p.ny*side,z:p.z+z});
 assert.ok(tunnelCoverAt(track,point(0,.15))>.99);
 assert.equal(tunnelCoverAt(track,point(0,1.3)),0,'a flying car above the roof stays in outside light');
 assert.equal(tunnelCoverAt(track,point(0,-.2)),0,'a lower deck is not inside this tunnel');
 const radius=.65+(track.extraWidth??0);
 assert.equal(tunnelCoverAt(track,point(radius+.2,.15)),0,'a crash beside the wall is outside');
 assert.equal(tunnelCoverAt(track,point(radius*.95,1)),0,'the arch ceiling is lower near the wall');
 for(const s of [t.start-.3,t.end+.3]){const q=track.sample(s);assert.equal(tunnelCoverAt(track,{x:q.x,y:q.y,z:q.z+.15}),0);}
});
test('crash shelter distinguishes overlapping decks and reuses its sampled volumes',()=>{
 let calls=0;
 const track={extraWidth:0,tunnels:[{start:0,end:4},{start:10,end:14}],sample(s){calls++;return{x:s>=10?s-10:s,y:0,z:s>=10?3:0};}};
 assert.equal(tunnelCoverAt(track,{x:2,y:0,z:.2}),1);
 assert.equal(tunnelCoverAt(track,{x:2,y:0,z:3.2}),1);
 assert.equal(tunnelCoverAt(track,{x:2,y:0,z:2}),0);
 const sampled=calls;for(let i=0;i<100;i++)tunnelCoverAt(track,{x:2,y:2,z:.2});
 assert.equal(calls,sampled,'render updates never resample the tunnel geometry');
});
test('a rendered crash leaving its frozen race station loses shelter at the interpolated body position',()=>{
 const track=createTrack(0,{lanes:4}),t=track.tunnels[0],distance=(t.start+t.end)/2,p=track.sample(distance);
 const scene=Object.create(Scene3D.prototype),model=new THREE.Group();model.userData.shelter={value:0};
 Object.assign(scene,{track,renderer:{shadowMap:{enabled:false}}});
 const car={distance,pose:p,state:'derailed',previousState:'derailed',crash:{x:p.x,y:p.y,z:p.z+.2,angle:0}};
 scene.placeCarModel(model,car,0,1);assert.ok(model.userData.shelter.value>.41);
 car.previousCrash={...car.crash};car.crash.z=p.z+1.4;
 scene.placeCarModel(model,car,0,1);assert.equal(model.userData.shelter.value,0);
 assert.equal(model.position.y,car.crash.z);assert.equal(car.distance,distance);
 car.previousCrash=null;car.crash.x=p.x+p.nx*2;car.crash.y=p.y+p.ny*2;car.crash.z=p.z+.2;
 scene.placeCarModel(model,car,0,1);assert.equal(model.userData.shelter.value,0);
});
test('context restore releases empty render targets before the normal asynchronous preparation',async()=>{
 const scene=Object.create(Scene3D.prototype),events=[];let finish;
 Object.assign(scene,{contextLost:true,environmentPending:false,
  garageAO:{destroy(){events.push('ao');}},trackEnvironmentTarget:{dispose(){events.push('probe');}},
  applyLighting(){assert.equal(this.trackEnvironmentTarget,null);events.push('lighting');},resize(){events.push('resize');}});
 const preparation=scene.restoreContext(()=>{events.push('prepare');return new Promise(resolve=>{finish=resolve;});});
 assert.equal(scene.contextLost,false);assert.equal(scene.environmentPending,true);assert.equal(scene.garageAO,null);
 assert.deepEqual(events,['ao','probe','lighting','resize','prepare']);
 let ready=false;preparation.then(()=>{ready=true;});await Promise.resolve();assert.equal(ready,false);
 finish();await preparation;assert.equal(ready,true);
 scene.disposed=true;scene.restoreContext(()=>assert.fail('disposed scenes must not prepare'));
});
