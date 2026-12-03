import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {CameraRig}=await import('../src/camera/rig.js');
const {createTrack}=await import('../src/track/catalog.js');
const {racePose,crashPose}=await import('../src/render/race-pose.js');
const MODES=['chase','drone','macro','rail'];
function fixture(track,aspect,reduced=false){
 globalThis.window={matchMedia:()=>({matches:reduced})};
 const camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track),model=new THREE.Object3D();
 const bounds=new THREE.Box3(new THREE.Vector3(-.22,0,-.10),new THREE.Vector3(.22,.15,.10));
 const player={speed:3,lane:1,state:'slotted',distance:.08,driftAngle:0},session={player,status:'running',isLocal:false};
 const step=(s,dt=1/60)=>{
  player.distance=s;player.pose=track.pose(s,player.lane);
  if(player.crash){const c=crashPose(player);model.position.set(c.x,c.z,c.y);model.rotation.set(c.roll||0,-c.angle,0,'YXZ');}
  else{const p=racePose(player),pitch=p.loopPitch||0,roll=p.stuntRoll||0;model.position.set(p.x-p.tx*.077*Math.sin(pitch)+p.nx*.077*Math.sin(roll),p.z+.077*Math.cos(pitch)*Math.cos(roll),p.y-p.ty*.077*Math.sin(pitch)+p.ny*.077*Math.sin(roll));model.rotation.set((p.bank||0)+roll,-p.angle,p.pitch||0,'YZX');}
  rig.renderSubject=model.localToWorld(bounds.getCenter(new THREE.Vector3()));rig.renderBounds=bounds;rig.renderMatrix=model.matrixWorld;
  rig.update(session,dt);camera.updateMatrixWorld();return rig.renderSubject.clone().project(camera);
 };
 return{camera,rig,model,bounds,player,session,step};
}
function framed(f){
 const c=f.rig.renderSubject.clone().project(f.camera);assert.ok(Math.abs(c.x)<1e-8&&Math.abs(c.y)<1e-8,'actual model center');
 for(let i=0;i<8;i++){
  const b=f.bounds,p=new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(f.model.matrixWorld).project(f.camera);
  assert.ok(Math.abs(p.x)<.8&&Math.abs(p.y)<.8&&p.z<1&&p.z>-1,'silhouette stays inside the central safe area');
 }
}

test('a garage camera can start without a track and later acquire the race corridor',()=>{
 try{
  globalThis.window={matchMedia:()=>({matches:false})};
  const camera=new THREE.PerspectiveCamera(48,390/844,.02,500),rig=new CameraRig(camera,null);
  assert.equal(rig.corridor.volumes.length,0);
  rig.showroomFrame={x:.5,y:.5,width:.9,height:.8};rig.garage=true;rig.update({status:'paused'},1/60);
  assert.ok(camera.position.toArray().every(Number.isFinite),'software garage can render before a circuit exists');
  const track=createTrack(0,{lanes:4}),distance=(track.tunnels[0].start+track.tunnels[0].end)/2;
  rig.setTrack(track);rig.garage=false;rig.setMode('chase');
  const player={speed:2,lane:1,state:'slotted',distance,pose:track.pose(distance,1)};
  rig.update({player,status:'running',isLocal:false},1/60);camera.updateMatrixWorld();
  assert.equal(rig.corridor.volumes.length,track.tunnels.length);
  assert.ok(rig.corridor.locate(camera.position),'the later track supplies a usable tunnel corridor');
  const center=rig.subject.clone().project(camera);assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y)<1e-8);
 }finally{delete globalThis.window;}
});

test('all following views update while paused, settle, and restore the race after a garage view',()=>{
 try{for(const aspect of [390/844,844/390]){
  const f=fixture(createTrack(0,{lanes:4}),aspect);f.rig.setMode('chase');f.step(2);f.session.status='paused';
  for(const mode of ['rail','macro','drone','chase']){
   const before=f.camera.position.clone();f.rig.setMode(mode);assert.equal(f.rig.transitioning,true);
   for(let i=0;i<100;i++){f.step(2);framed(f);}
   assert.ok(f.camera.position.distanceTo(before)>.1);assert.equal(f.rig.transitioning,false);
   const settled=f.camera.position.clone();f.step(2,1);assert.ok(f.camera.position.equals(settled),'pause remains stationary after the requested change');
  }
  f.rig.garage=true;f.rig.showroomFrame={x:.7,y:.3,width:.5,height:.4};f.rig.update(f.session,.1);
  f.rig.garage=false;f.step(2);framed(f);assert.equal(f.camera.view.enabled,false);
 }}finally{delete globalThis.window;}
});
test('all four following views remain on the car side of the loop deck at the crown',()=>{
 try{for(const mode of MODES)for(const aspect of [390/844,844/390]){
  const track=createTrack(0,{lanes:4,stunt:'masone'}),zone=track.base.loopZone,f=fixture(track,aspect);f.rig.setMode(mode);let crown=false;
  for(let s=zone.start-3;s<=zone.end+.5;s+=.025){f.step(s,1/120);framed(f);if(Math.cos(f.player.pose.loopPitch??0)<-.999){crown=true;assert.ok(f.camera.position.y-f.rig.renderSubject.y<-.1,mode+' lens must be below the inverted deck');}}
  assert.ok(crown);
 }}finally{delete globalThis.window;}
});
test('actual car bounds fit inside the curved tunnel while the lens stays under the arch',()=>{
 try{for(const mode of MODES)for(const aspect of [390/844,844/390]){
  const track=createTrack(0,{lanes:4}),t=track.tunnels[0],f=fixture(track,aspect);f.rig.setMode(mode);
  for(let s=t.start-2.5;s<t.end-.1;s+=.025){f.step(s);framed(f);if(s>t.start+.8){const inside=f.rig.corridor.locate(f.camera.position);assert.ok(inside,'lens must stay within the physical tunnel, '+mode);}}
 }}finally{delete globalThis.window;}
});
test('a crash outside its old tunnel follows the physical body rather than the frozen slot station',()=>{
 try{
  const track=createTrack(0,{lanes:4}),t=track.tunnels[0],s=(t.start+t.end)/2,f=fixture(track,390/844,true);f.rig.setMode('chase');f.step(s);
  const p=f.player.pose;f.player.state='derailed';f.player.crash={x:p.x+p.nx*4,y:p.y+p.ny*4,z:p.z+2,angle:p.angle,roll:2,launchAngle:p.angle};
  f.step(s);framed(f);assert.ok(f.camera.position.distanceTo(f.rig.renderSubject)<2,'camera must leave the roof with the flying body');
 }finally{delete globalThis.window;}
});
test('terrain clearance checks the intervening sightline and settles down smoothly',()=>{
 try{
  const f=fixture(createTrack(0),390/844);f.rig.setMode('chase');f.step(1);
  const subject=f.rig.renderSubject.clone(),initial=f.camera.position.clone(),ridge=subject.clone().lerp(initial,.4);
  f.rig.groundHeight=(x,z)=>Math.hypot(x-ridge.x,z-ridge.z)<.12?1:0;
  f.step(1);const line=subject.clone().lerp(f.camera.position,.4);assert.ok(line.y>=1.05);framed(f);
  const high=f.camera.position.y;f.rig.groundHeight=()=>0;f.step(1);assert.ok(f.camera.position.y<high&&f.camera.position.y>initial.y+.1,'clearance eases down rather than popping');
 }finally{delete globalThis.window;}
});
test('all views keep actual bounds framed through new S bends and elevated sections at 30, 60 and 120 Hz',()=>{
 try{for(const variant of [52,58,62,67])for(const aspect of [390/844,844/390])for(const mode of MODES){
  const track=createTrack(variant%15,{lanes:4,variant}),endpoints=[];
  for(const hz of [30,60,120]){
   const f=fixture(track,aspect);f.rig.setMode(mode);f.step(0);
   // A complete lap at a fixed physical speed exercises both signs of bend,
   // slope and portal, with the same trajectory independently of render rate.
   const duration=track.length/4,frames=Math.ceil(duration*hz);
   for(let i=1;i<=frames;i++){
    const time=Math.min(duration,i/hz);f.step(time*4,1/hz);framed(f);
    assert.ok(f.camera.position.toArray().every(Number.isFinite));
   }
   endpoints.push(f.camera.position.clone());
  }
  assert.ok(endpoints[0].distanceTo(endpoints[2])<.08,'30/120 Hz endpoint must agree within 8 cm');
  assert.ok(endpoints[1].distanceTo(endpoints[2])<.05,'60/120 Hz endpoint must agree within 5 cm');
 }}finally{delete globalThis.window;}
});
