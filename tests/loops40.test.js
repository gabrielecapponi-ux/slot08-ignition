import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {CameraRig,stuntCameraBlend}=await import('../src/camera/rig.js');
const {overviewFogOffset}=await import('../src/camera/overview.js');
const {createTrack}=await import('../src/track/catalog.js');
const {createCar}=await import('../src/physics/car.js');
const {PhysicsEngine}=await import('../src/physics/engine.js');
const {carSetup}=await import('../src/game/setup.js');

function driveLoop(mode,throttle,upgrades={}){
 const track=createTrack(0,{stunt:mode,lanes:4}),zone=track.base.loopZone;
 const car=createCar({lane:0,start:zone.start-2,setup:carSetup('club',upgrades)});
 car.pose=track.pose(car.distance,0);car.speed=3;car.throttle=throttle;
 const engine=new PhysicsEngine(track);let entry=null,minimum=Infinity,peak=0,time=0;
 while(time<25&&car.distance<zone.end){
  engine.step(car,throttle,1/120);time+=1/120;
  if(car.distance>=zone.start){entry??=time;minimum=Math.min(minimum,car.speed);peak=Math.max(peak,car.speed);}
 }
 return {car,seconds:time-entry,minimum,peak};
}

test('both loops retain physical climb and descent without a hidden full-throttle speed cap',()=>{
 for(const mode of ['masone','riviera']){
  const full=driveLoop(mode,1),partial=driveLoop(mode,.75),upgraded=driveLoop(mode,1,{motor:10,brush:10,gearing:10});
  assert.equal(full.car.crashes,0);assert.ok(full.minimum>2.9,'full throttle must carry the stock car through the climb');
  assert.ok(full.peak>full.minimum+2,'gravity must still accelerate the descending car');
  assert.ok(partial.seconds>full.seconds*1.25,'throttle control must still matter');
  assert.ok(upgraded.seconds<full.seconds*.85,'upgrades must retain their physical effect');
 }
});

test('a double loop uses a continuous camera transition rather than switching loop centres',()=>{
 const zone={start:6,end:20,span:7,radius:1.35};
 assert.equal(stuntCameraBlend(zone.start-2.2,zone),0);
 assert.equal(stuntCameraBlend(zone.end+2,zone),0);
 for(const s of [zone.start,zone.start+zone.span-.001,zone.start+zone.span+.001,zone.end])assert.equal(stuntCameraBlend(s,zone),1);
});

test('single and double loop cameras remain close, centered and continuous at 30/60/120 Hz',()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  for(const mode of ['masone','riviera'])for(const aspect of [390/844,844/390])for(const hz of [30,60,120]){
   const track=createTrack(0,{stunt:mode,lanes:4}),zone=track.base.loopZone;
   const camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track);rig.setMode('chase');
   const player={speed:3,lane:0,state:'slotted',driftAngle:0},session={player,status:'running',isLocal:false};
   const body=new THREE.Object3D(),center=new THREE.Vector3(),arm=new THREE.Vector3();let previous=null;
   for(let s=zone.start-3;s<=zone.end+3;s+=2/hz){
    player.distance=s;const p=player.pose=track.pose(s,0),pitch=p.loopPitch||0;
    body.position.set(p.x-p.tx*.077*Math.sin(pitch),p.z+.077*Math.cos(pitch),p.y-p.ty*.077*Math.sin(pitch));
    body.rotation.set(p.bank||0,-p.angle,p.pitch||0,'YZX');
    rig.renderSubject=body.localToWorld(center.set(0,.06,0));rig.update(session,1/hz);
    camera.updateMatrixWorld();const screen=rig.renderSubject.clone().project(camera);
    assert.ok(Math.abs(screen.x)<1e-8&&Math.abs(screen.y+2*(rig.rise??0))<1e-8&&(rig.rise??0)<.1701);if(Math.cos(pitch)<.5)assert.ok((rig.rise??0)<.05,"loops keep the car in the middle");
    arm.subVectors(camera.position,rig.renderSubject);
    assert.ok(arm.length()<3.35,'camera must not abandon the car for a distant track overview');
    if(Math.cos(pitch)<-.999)assert.ok(arm.y<-.1,'at the crown the lens must stay below the deck, on the car side');
    if(previous)assert.ok(arm.distanceTo(previous)<6/hz,'relative arm speed '+(arm.distanceTo(previous)*hz)+' at '+mode+' s='+s+' aspect='+aspect+' hz='+hz);
    previous=arm.clone();
   }
  }
 }finally{delete globalThis.window;}
});

test('thin surface films reduce adhesion without also applying loose-debris drag',()=>{
 const run=type=>{
  const track=createTrack(0,{lanes:4}),car=createCar({lane:0,start:1,setup:carSetup()});
  track.weather='dry';track.conditions=[];car.pose=track.pose(1,0);car.speed=2;car.throttle=1;
  if(type){const patch={type,start:.5,length:2,lane:0,grip:.5};track.activeSurface=patch;track.conditions=[patch];}
  new PhysicsEngine(track).step(car,1,1/120);return car;
 };
 const clean=run(null);
 for(const type of ['damp','ice','water','oil']){
  const film=run(type);assert.equal(film.speed,clean.speed);assert.ok(film.surfaceGrip<clean.surfaceGrip);
 }
 assert.ok(run('grit').speed<clean.speed);assert.ok(run('leaves').speed<clean.speed);
});

test('all following views blend into and out of a tunnel without snapping the camera arm',()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const track=createTrack(0),tunnel=track.tunnels[0];assert.ok(tunnel);
  for(const mode of ['chase','drone','rail'])for(const aspect of [390/844,844/390]){
   const camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track);rig.setMode(mode);
   const player={speed:3,lane:0,state:'slotted',driftAngle:0},session={player,status:'running',isLocal:false};
   let previous=null;
   for(let s=tunnel.start-3;s<tunnel.end+3;s+=.05){
    player.distance=s;player.pose=track.pose(s,0);rig.update(session,1/60);
    const arm=camera.position.clone().sub(rig.subject);
    if(previous)assert.ok(arm.distanceTo(previous)<.1,'lens must not jump at tunnel padding boundaries');
    camera.updateMatrixWorld();const center=rig.subject.clone().project(camera);
    assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y+2*(rig.rise??0))<1e-8&&(rig.rise??0)<.1701);previous=arm;
   }
  }
 }finally{delete globalThis.window;}
});

test('selected overview views fit elevated technical circuits rather than aiming off-track at one car',()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  for(const variant of [26,36,68])for(const mode of ['iso','top'])for(const aspect of [390/844,844/390,1100/720]){
   const track=createTrack(0,{variant,lanes:4}),camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track);
   rig.setMode(mode);const player={speed:0,distance:0,lane:0,state:'slotted',pose:track.pose(0,0)};
   rig.update({player,status:'running',isLocal:false},1/60);camera.updateMatrixWorld();
   for(let i=0;i<256;i++)for(const lane of [0,3]){
    const p=track.pose(i/256*track.length,lane),screen=new THREE.Vector3(p.x,p.z+.15,p.y).project(camera);
    assert.ok(Math.abs(screen.x)<.85&&Math.abs(screen.y)<.85,'entire racing surface must fit '+variant+' '+mode+' '+aspect);
    assert.ok(screen.z>-1&&screen.z<1);
   }
   const oldFocus=rig.focus.clone();player.distance=track.length*.45;player.pose=track.pose(player.distance,0);
   rig.update({player,status:'running',isLocal:false},1/60);
   assert.ok(rig.focus.distanceTo(oldFocus)<1e-10,'overview must not slew toward a moving driver');
   const lift=overviewFogOffset(camera.position.y,rig.focus.y);
   assert.ok(58+lift>camera.position.distanceTo(rig.focus),'rain must not fully obscure the track from above');
  }
  assert.equal(overviewFogOffset(2,1),0,'ordinary chase keeps its weather fog');
  assert.equal(overviewFogOffset(70,4),63);
 }finally{delete globalThis.window;}
});
