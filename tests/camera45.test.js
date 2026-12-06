import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {CameraRig}=await import('../src/camera/rig.js');
const {PLAYGROUNDS}=await import('../src/track/playgrounds.js');
const {createTrack}=await import('../src/track/catalog.js');
const {racePose,crashPose}=await import('../src/render/race-pose.js');
const {createCar}=await import('../src/physics/car.js');
const {PhysicsEngine}=await import('../src/physics/engine.js');
const MODES=['chase','drone','macro','rail'],RATES=[30,60,120],ASPECTS=[390/844,844/390];

// Same body-placement contract as camera43 and Scene3D: project the actual
// transformed box, not the camera's own look target. Geometry is deliberately
// larger than the stock GT to preserve margin for fitted wings and wheel sets.
function fixture(track,aspect,mode){
 const camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track),model=new THREE.Object3D();
 const bounds=new THREE.Box3(new THREE.Vector3(-.22,0,-.10),new THREE.Vector3(.22,.15,.10));
 rig.setMode(mode);const scratch=new THREE.Vector3();
 return{camera,rig,draw(player,dt){
  if(player.crash){const p=crashPose(player);model.position.set(p.x,p.z,p.y);model.rotation.set(p.roll||0,-p.angle,0,'YXZ');}
  else{const p=racePose(player),pitch=p.loopPitch||0,roll=p.stuntRoll||0;model.position.set(p.x-p.tx*.077*Math.sin(pitch)+p.nx*.077*Math.sin(roll),p.z+.077*Math.cos(pitch)*Math.cos(roll),p.y-p.ty*.077*Math.sin(pitch)+p.ny*.077*Math.sin(roll));model.rotation.set((p.bank||0)+roll,-p.angle,p.pitch||0,'YZX');}
  rig.renderSubject=model.localToWorld(bounds.getCenter(new THREE.Vector3()));rig.renderBounds=bounds;rig.renderMatrix=model.matrixWorld;
  rig.update({player,status:'running',isLocal:false},dt);camera.updateMatrixWorld();
  assert.ok([...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov].every(Number.isFinite),'camera transform and lens must be finite');
  const center=rig.renderSubject.clone().project(camera);assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y)<1e-8,'rendered body center');
  for(let i=0;i<8;i++){
   scratch.set(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).applyMatrix4(model.matrixWorld).project(camera);
   assert.ok(Math.abs(scratch.x)<.8&&Math.abs(scratch.y)<.8&&scratch.z>-1&&scratch.z<1,'all body corners must stay inside safe frame');
  }
 }};
}
for(const {id} of PLAYGROUNDS)test(`${id}: four following views stay framed through one lap at30/60/120Hz, portrait and landscape`,()=>{
 const previous=globalThis.window;globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const track=createTrack(0,{playground:id,lanes:4}),zone=track.base.loopZone;
  assert.equal(track.playground.id,id);if(id==='orbital')assert.ok(zone);if(id==='underwater')assert.ok(track.base.spiral);if(id==='seaside')assert.ok(track.jump);
  for(const aspect of ASPECTS)for(const mode of MODES){
   const ends=[];
   for(const hz of RATES){
    const f=fixture(track,aspect,mode),duration=track.length/4,player={speed:4,lane:1,state:'slotted',distance:0,driftAngle:0};let time=0,crowns=0;
    player.pose=track.pose(0,player.lane);f.draw(player,1/hz);
    for(let i=1;i<=Math.ceil(duration*hz);i++){
     const next=Math.min(duration,i/hz);player.distance=next*4;player.pose=track.pose(player.distance,player.lane);f.draw(player,next-time);time=next;
     if(zone&&Math.cos(player.pose.loopPitch??0)<-.99){crowns++;assert.ok(f.camera.position.y-f.rig.renderSubject.y<-.1,'lens must stay on the car side of the inverted deck');}
    }
    if(zone)assert.ok(crowns>0,'the loop crown was actually traversed');ends.push(f.camera.position.clone());
   }
   assert.ok(ends[0].distanceTo(ends[2])<.08,`${id}/${mode}:30Hz endpoint differs by more than8cm`);
   assert.ok(ends[1].distanceTo(ends[2])<.05,`${id}/${mode}:60Hz endpoint differs by more than5cm`);
  }
 }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}
});

test('Seaside uses actual physics jump poses and short-jump crash poses without losing the car',()=>{
 const previous=globalThis.window;globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const track=createTrack(0,{playground:'seaside',lanes:4}),jump=track.jump;
  for(const speed of [3.8,.7]){
   const player=createCar({lane:1,start:jump.start-.04}),engine=new PhysicsEngine(track),trace=[];
   player.speed=speed;player.throttle=speed>2?1:0;player.pose=track.pose(player.distance,player.lane);
   for(let i=0;i<300;i++){
    engine.step(player,speed>2?1:0,1/120);
    trace.push({...player,pose:{...player.pose},crash:player.crash?{...player.crash}:null});
   }
   if(speed>2){assert.ok(trace.some(p=>p.pose.s>jump.start&&p.pose.s<jump.start+jump.length&&p.pose.z>track.pose(p.distance,p.lane).z+.20),'real ballistic arch must be sampled');assert.equal(player.crashes,0);}
   else assert.ok(trace.some(p=>p.crash?.shortJump),'real short-jump derail must be sampled');
   for(const aspect of ASPECTS)for(const mode of MODES)for(const hz of RATES){
    const f=fixture(track,aspect,mode),stride=120/hz;
    for(let i=0;i<trace.length;i+=stride)f.draw(trace[i],1/hz);
   }
  }
 }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}
});
