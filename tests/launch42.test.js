import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {CameraRig}=await import('../src/camera/rig.js');
const {createTrack}=await import('../src/track/catalog.js');
const {loadingTrack}=await import('../src/ui/loading-track.js');

function fixture(index=0,aspect=390/844,reduced=false){
 const motion={matches:reduced};globalThis.window={matchMedia:()=>motion};
 const track=createTrack(index,{lanes:4,variant:index>=15?index:-1}),camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track);
 rig.setMode('chase');
 const player={pose:track.pose(.08,1),lane:1,distance:.08,state:'slotted',speed:0,driftAngle:0};
 const session={track,player,status:'ready',countdown:3,isLocal:false};
 return{track,camera,rig,session,motion};
}
test('loading maps are the actual sampled circuit, fit portrait cards and change with the selected track',()=>{
 const a=loadingTrack(createTrack(0,{lanes:4})),b=loadingTrack(createTrack(4,{lanes:2}));
 assert.notEqual(a.path,b.path);assert.equal(a.points.length,257);assert.ok(a.detail.includes('4 corsie'));assert.ok(b.detail.includes('2 corsie'));
 for(const map of [a,b])for(const p of map.points){assert.ok(p.x>=39&&p.x<=601);assert.ok(p.y>=39&&p.y<=321);}
 assert.equal(a.start,a.points[0]);assert.equal(loadingTrack(null),null);
});
test('countdown tour fits the complete circuit before descending and joins the centered race camera exactly',()=>{
 try{
  for(const index of [0,4,14,36])for(const aspect of [390/844,844/390]){
   const {track,camera,rig,session}=fixture(index,aspect);assert.equal(rig.startLaunch(session),true);rig.update(session,0);
   for(let i=0;i<96;i++){
    const p=track.sample(track.length*i/96),screen=new THREE.Vector3(p.x,p.z,p.y).project(camera);
    assert.ok(Math.abs(screen.x)<.95&&Math.abs(screen.y)<.95,'the real circuit is inside the initial aerial frame');
   }
   session.status='countdown';let previous=camera.position.clone(),penultimate;
   for(let i=1;i<=180;i++){
    session.countdown=3-i/60;rig.update(session,1/60);
    assert.ok(camera.position.toArray().every(Number.isFinite));assert.ok(camera.position.distanceTo(previous)<2.8,'no camera cut between countdown frames');
    const body=new THREE.Vector3(session.player.pose.x,session.player.pose.z+.135,session.player.pose.y).project(camera);
    assert.ok(Math.abs(body.x)<.95&&Math.abs(body.y)<.95,`player outside at track ${index}, aspect ${aspect}, frame ${i}: ${body.x}, ${body.y}`);
    if(i===179)penultimate=camera.position.clone();previous.copy(camera.position);
   }
   assert.equal(rig.launch,null);assert.ok(camera.position.distanceTo(penultimate)<.025,'quintic arrival has no last-frame jump');
   const end=camera.position.clone(),target=rig.focus.clone();session.status='running';rig.update(session,1/60);
   assert.ok(camera.position.distanceTo(end)<1e-8,'handoff preserves the follow arm');
   const screen=target.project(camera);assert.ok(Math.abs(screen.x)<1e-8&&Math.abs(screen.y+2*(rig.rise??0))<1e-8&&(rig.rise??0)<.1701,'the car is centered at the green light');
  }
 }finally{delete globalThis.window;}
});
test('tour timing is tied to countdown rather than frame cadence or preparation time',()=>{
 try{
  const paths=[];
  for(const hz of [30,60,120]){
   const {rig,camera,session}=fixture();rig.startLaunch(session);rig.update(session,25);
   const start=camera.position.clone();rig.update(session,25);assert.ok(camera.position.equals(start));
   session.status='countdown';const samples=[];
   for(let i=1;i<=hz*3;i++){session.countdown=3-i/hz;rig.update(session,1/hz);if(i%(hz/2)===0)samples.push(camera.position.toArray());}
   paths.push(samples);
  }
  for(let i=1;i<paths.length;i++)for(let j=0;j<paths[0].length;j++)for(let axis=0;axis<3;axis++)assert.ok(Math.abs(paths[0][j][axis]-paths[i][j][axis])<1e-7);
 }finally{delete globalThis.window;}
});
test('skip, pause, new track and live reduced-motion cancel the decorative tour without changing race time',()=>{
 try{
  for(const action of ['skip','pause','track','motion','garage']){
   const {rig,session,motion}=fixture();rig.startLaunch(session);session.status='countdown';session.countdown=2;rig.update(session,.1);
   if(action==='skip')rig.cancelLaunch();if(action==='pause')session.status='paused';if(action==='track')rig.setTrack(createTrack(1));if(action==='motion')motion.matches=true;if(action==='garage'){rig.garage=true;rig.showroomFrame={x:.5,y:.5,width:.9,height:.8};}
   rig.update(session,.1);
   assert.equal(rig.launch,null);assert.equal(session.countdown,2);
  }
  const {rig,session}=fixture(0,1,true);assert.equal(rig.startLaunch(session),false);assert.equal(rig.launch,undefined);
 }finally{delete globalThis.window;}
});
