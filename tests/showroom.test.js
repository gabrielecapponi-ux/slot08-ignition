import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFile} from 'node:fs/promises';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {gltfLoader61}=await import('../src/render/asset-kit.js');
const {fitShowroom}=await import('../src/camera/showroom.js');
const {vividPaint}=await import('../src/render/paint-finish.js');
const views=[{w:1365,h:930,left:408,right:1341,top:144,bottom:778},{w:390,h:844,left:10,right:380,top:116,bottom:391},{w:844,h:390,left:301,right:820,top:110,bottom:296},{w:320,h:568,left:10,right:310,top:116,bottom:232}];

test('all nine cars stay centred and fully framed through showroom rotation on desktop and mobile',async()=>{
 const fleet=new VehicleModels(),loader=gltfLoader61();
 // The page downloads the packed copy; the full file next to it has the same bytes.
 fleet.read=async url=>{const bytes=await readFile(new URL(url.replace('/cars63/','/').replace('.glb.gz','.glb')));return (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');};
 for(let id=0;id<9;id++){
  const root=await fleet.load(id),box=new THREE.Box3().setFromObject(root);
  for(const v of views)for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){
   const frame={x:(v.left+v.right)/2/v.w,y:(v.top+v.bottom)/2/v.h,width:(v.right-v.left)/v.w,height:(v.bottom-v.top)/v.h};
   const {eye,target,fov}=fitShowroom(box,angle,.28,v.w/v.h,frame),camera=new THREE.PerspectiveCamera(fov,v.w/v.h,.01,10);
   camera.setViewOffset(v.w,v.h,v.w*(.5-frame.x),v.h*(.5-frame.y),v.w,v.h);camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
   const center=target.clone().project(camera);assert.ok(Math.abs((center.x+1)/2-frame.x)<1e-8);assert.ok(Math.abs((1-center.y)/2-frame.y)<1e-8);
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    const p=new THREE.Vector3(x,y+.23,z).project(camera),px=(p.x+1)*v.w/2,py=(1-p.y)*v.h/2;
    assert.ok(px>=v.left&&px<=v.right&&py>=v.top&&py<=v.bottom,`chassis ${id} clipped at ${v.w} / ${angle}`);
   }
  }
 }
 fleet.destroy();
});
test('richer enamel preserves hue and neutral paints',()=>{
 for(const value of ['#c6f568','#8bbcff','#ef6763','#f1cf68']){const before={},after={};new THREE.Color(value).getHSL(before,THREE.SRGBColorSpace);vividPaint(value).getHSL(after,THREE.SRGBColorSpace);assert.ok(after.s>=before.s-1e-6);assert.ok(after.l<before.l);assert.ok(Math.abs(after.h-before.h)<1e-6);}
 assert.equal(vividPaint('#cccccc').getHexString(),'cccccc');
});

function assertBodyInside(camera,p,height=.135){
 const body=new THREE.Vector3(p.x,p.z+height,p.y);
 for(const dx of [-.17,.17])for(const dz of [-.085,.085])for(const dy of [-.055,.055]){
   const q=new THREE.Vector3(dx,dy,dz).applyAxisAngle(new THREE.Vector3(0,1,0),-(p.angle||0)).add(body).project(camera);
   assert.ok(Math.abs(q.x)<.99&&Math.abs(q.y)<.99&&Math.abs(q.z)<1,
     'clipped silhouette '+JSON.stringify(q));
 }
}

test('chase keeps its trailing distance while centering the whole car in both orientations',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const {CameraRig}=await import('../src/camera/rig.js');
  const track={bounds:{minX:-10,maxX:10,minY:-10,maxY:10},tunnelAt:()=>null,pose:s=>({x:s,y:0,z:0})};
  for(const aspect of [390/844,16/9]){
   const camera=new THREE.PerspectiveCamera(48,aspect,.01,100),rig=new CameraRig(camera,track);
   const player={pose:{x:0,y:0,z:0,angle:0},speed:4,distance:0,lane:1};
   rig.setMode('chase');
   for(let i=0;i<180;i++)rig.update({player,status:'running',isLocal:false},1/60);
   camera.updateMatrixWorld();
   // 63: filmed from the height of the bumper, half a car length closer, as near as the whole body allows.
   assert.ok(Math.abs(camera.position.x+(aspect<1?1.08:.69)*1.12)<1e-6);
   assert.ok(Math.abs(camera.position.y-(.08+(aspect<1?.305:.155)))<1e-6);
   const screen=new THREE.Vector3(0,.135,0).project(camera);
   assert.ok(Math.abs(screen.x)<1e-8&&Math.abs(screen.y+2*(rig.rise??0))<1e-8&&(rig.rise??0)<.1701,'the car stays on the fixed lens line instead of sliding to the lower edge');
   assertBodyInside(camera,player.pose);
  }
 }finally{delete globalThis.window;}
});

test('body stays in frame across banked bends, at 60 and 120 Hz, in both orientations',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const {CameraRig}=await import('../src/camera/rig.js');
  const {racePose}=await import('../src/render/race-pose.js');
  const {createTrack}=await import('../src/track/catalog.js');
  const track=createTrack(5,{lanes:4,variant:13});
  for(const aspect of [390/844,16/9])for(const hz of [60,120])for(const mode of ['chase','drone']){
   const camera=new THREE.PerspectiveCamera(48,aspect,.01,500),rig=new CameraRig(camera,track);
   rig.setMode(mode);
   const player={speed:3,lane:1,state:'slotted',previousState:'slotted',distance:0,driftAngle:.1,previousDrift:.095};
   const session={player,status:'running',isLocal:false};
   for(let i=1;i<120;i++){
    const s=track.length*i/120;player.distance=s;player.pose=track.pose(s,1);player.previousPose=track.pose(s-.025,1);
    for(const alpha of [.1,.5,.9]){
      rig.update(session,1/hz,alpha);camera.updateMatrixWorld();assertBodyInside(camera,racePose(player,alpha));
    }
   }
  }
 }finally{delete globalThis.window;}
});

test('start camera rotates around the car rather than crossing through its body',async()=>{
 const {smoothCameraArm}=await import('../src/camera/rig.js');
 const current=new THREE.Vector3(.47,.17,.22),target=new THREE.Vector3(-1,.56,0);
 for(let i=0;i<240;i++){smoothCameraArm(current,target,1-Math.exp(-4/120));assert.ok(Math.hypot(current.x,current.z)>.5);assert.ok(Number.isFinite(current.length()));}
});

test('following arm traces the same moving corner at 30, 60 and 120 Hz without wrapping jumps',async()=>{
 const {followCameraArm}=await import('../src/camera/rig.js');
 const result=[];
 for(const hz of [30,60,120]){
  const at=t=>new THREE.Vector3(Math.cos(2.7+t*.7)*1.4,.8,Math.sin(2.7+t*.7)*1.4);
  const current=at(0),previous=at(0);
  for(let i=1;i<=hz*3;i++){
   const target=at(i/hz),before=current.clone();followCameraArm(current,target,previous,1/hz);previous.copy(target);
   assert.ok(current.distanceTo(before)<.05,'heading seam must not cut across the car');
   assert.ok(Math.abs(Math.hypot(current.x,current.z)-1.4)<1e-8);
  }
  result.push(current);
 }
 assert.ok(result[0].distanceTo(result[1])<1e-8);
 assert.ok(result[0].distanceTo(result[2])<1e-8);
});

test('camera centers the actual rotating body through crash and respawn without a lens shift',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const {CameraRig}=await import('../src/camera/rig.js');
  const track={bounds:{minX:-10,maxX:10,minY:-10,maxY:10},tunnelAt:()=>null,pose:s=>({x:s,y:0,z:0})};
  for(const aspect of [390/844,844/390]){
   const camera=new THREE.PerspectiveCamera(48,aspect,.02,100),rig=new CameraRig(camera,track);
   const player={pose:{x:0,y:0,z:0,angle:0},speed:4,distance:0,lane:1};
   const session={player,status:'running',isLocal:false};rig.setMode('chase');
   const body=new THREE.Object3D();
   for(let i=0;i<180;i++){
    player.crash=i>40&&i<140?{x:(i-40)*.003,y:0,z:.077+Math.sin((i-40)/100*Math.PI)*.4,angle:0,roll:(i-40)*.06,launchAngle:0}:null;
    player.recoverIn=3-(i-40)/60;
    body.position.set(player.crash?.x??0,player.crash?.z??.077,0);body.rotation.set(player.crash?.roll??.15,0,0);
    rig.renderSubject=body.localToWorld(new THREE.Vector3(.012,.06,.008));
    rig.update(session,1/60);camera.updateMatrixWorld();
    const center=rig.renderSubject.clone().project(camera);
    assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y+2*(rig.rise??0))<1e-8&&(rig.rise??0)<.1701);
    assert.equal(camera.projectionMatrix.elements[8],0);assert.ok(Math.abs(camera.projectionMatrix.elements[9]-2*(rig.rise??0))<1e-9);
    assert.ok(camera.position.x<rig.renderSubject.x,'incident must retain the incoming side of the road');
   }
  }
 }finally{delete globalThis.window;}
});

test('garage orbit keeps a constant lens distance instead of breathing with the rotating body',()=>{
 const bounds=new THREE.Box3(new THREE.Vector3(-.2,0,-.1),new THREE.Vector3(.2,.15,.1)),frame={x:.65,y:.45,width:.6,height:.65};
 let distance;
 for(let a=0;a<Math.PI*2;a+=.13){const {eye,target}=fitShowroom(bounds,a,.28,1.5,frame),r=eye.distanceTo(target);if(distance)assert.ok(Math.abs(r-distance)<1e-10);distance=r;}
});

test('tunnel camera keeps the body in frame across view changes and a crash',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const {CameraRig}=await import('../src/camera/rig.js');
  const {createTrack}=await import('../src/track/catalog.js');
  const track=createTrack(0);
  const tunnel=track.tunnels[0];
  assert.ok(tunnel);
  for(const aspect of [.46,1.6]){
   const camera=new THREE.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(camera,track);
   const player={speed:4,lane:0,state:'slotted'};
   const session={player,status:'running',isLocal:false,cars:[player]};
   for(const mode of ['chase','drone','rail','macro','top','iso']){
    rig.setMode(mode);
    for(const distance of [tunnel.start-1.5,tunnel.start-.2,tunnel.start+.3,tunnel.end-.2,tunnel.end+1.6]){
     player.distance=distance;
     player.pose=track.pose(distance,0);
     for(const crashed of [false,true]){
      player.crash=crashed?{...player.pose,z:player.pose.z+.18,launchAngle:player.pose.angle}:null;
      player.recoverIn=2.9;
      rig.update(session,1/60);
      camera.updateMatrixWorld();
      const p=player.crash??player.pose;
      assertBodyInside(camera,p,crashed?.045:.135);
     }
    }
   }
  }
 }finally{delete globalThis.window;}
});
