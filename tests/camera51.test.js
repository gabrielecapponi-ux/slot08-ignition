import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');
const {CameraRig,droneHeading}=await import('../src/camera/rig.js');
const {placeOnTrack}=await import('../src/render/track-contact.js');
const {createTrack}=await import('../src/track/catalog.js');
const {racePose}=await import('../src/render/race-pose.js');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {installCarMotion,updateCarMotion}=await import('../src/render/wheel-motion.js');
function fixture(aspect,track=createTrack(0,{careerId:0,lanes:4})){
 globalThis.window={matchMedia:()=>({matches:false})};
 const c=new T.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(c,track),model=new T.Object3D();
 const box=new T.Box3(new T.Vector3(-.22,0,-.1),new T.Vector3(.22,.15,.1));
 const player={speed:4,lane:1,state:'slotted',distance:0,driftAngle:0};
 const session={player,status:'running',isLocal:false};
 const step=(s,dt)=>{player.distance=s;player.pose=track.pose(s,1);placeOnTrack(model,racePose(player));rig.renderSubject=model.localToWorld(box.getCenter(new T.Vector3()));rig.renderBounds=box;rig.renderMatrix=model.matrixWorld;rig.update(session,dt);c.updateMatrixWorld();return rig.renderSubject.clone().project(c);};
 return{track,c,rig,model,box,player,session,step};
}
test('drone anticipates the real next bend with a bounded arm heading, including the angle seam',()=>{
 const track=createTrack(0,{careerId:21,lanes:4});let changed=0;
 for(let s=0;s<track.length;s+=.2){const p=track.pose(s,1),h=droneHeading(track,s,1,null,p.angle,4),delta=Math.atan2(Math.sin(h-p.angle),Math.cos(h-p.angle));assert.ok(Math.abs(delta)<=.358);if(Math.abs(delta)>.08)changed++;const wrapped=droneHeading(track,s,1,null,p.angle+2*Math.PI,4);assert.ok(Math.abs(Math.atan2(Math.sin(h-wrapped),Math.cos(h-wrapped)))<1e-10);}
 assert.ok(changed>10,'anticipation changes camera orientation at actual corners');
});
test('deep drone keeps the car central and shows the next six metres of straight road above it',()=>{
 try{for(const aspect of [320/568,390/844,844/390,1440/900]){
  const f=fixture(aspect);for(let n=0;n<150;n++)f.step(.8,1/60);
  const center=f.rig.renderSubject.clone().project(f.c);assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y+2*(f.rig.rise??0))<1e-8&&(f.rig.rise??0)<.1701);
  assert.ok(f.c.position.y-f.rig.renderSubject.y>.9,'actual elevated drone, not a low bumper view');
  for(const d of [1,3,6]){const p=f.track.pose(.8+d,1),screen=new T.Vector3(p.x,p.z+.075,p.y).project(f.c);assert.ok(screen.y>center.y&&screen.y<.97&&Math.abs(screen.x)<.95&&screen.z<1,JSON.stringify({aspect,d,screen}));}
  for(let i=0;i<8;i++){const p=new T.Vector3(i&1?f.box.max.x:f.box.min.x,i&2?f.box.max.y:f.box.min.y,i&4?f.box.max.z:f.box.min.z).applyMatrix4(f.model.matrixWorld).project(f.c);assert.ok(Math.abs(p.x)<.8&&Math.abs(p.y)<.8);}
 }}finally{delete globalThis.window;}
});
test('drone anticipatory motion agrees at30/60/120Hz through both corner directions',()=>{
 try{const track=createTrack(0,{careerId:21,lanes:4}),ends=[];
  for(const hz of [30,60,120]){const f=fixture(390/844,track);for(let i=0;i<=hz*8;i++){const center=f.step(i/hz*4,1/hz);assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y+2*(f.rig.rise??0))<1e-8&&(f.rig.rise??0)<.1701);assert.ok(f.c.position.toArray().every(Number.isFinite));}ends.push(f.c.position.clone());}
  assert.ok(ends[0].distanceTo(ends[2])<.08);assert.ok(ends[1].distanceTo(ends[2])<.04);
 }finally{delete globalThis.window;}
});
test('deep drone clears a tunnel with continuous arm and lens motion at 30/60/120 Hz',()=>{
 try{
  const track=createTrack(0),tunnel=track.tunnels[0];assert.ok(tunnel);
  for(const aspect of [320/568,390/844,844/390])for(const hz of [30,60,120]){
   const f=fixture(aspect,track);f.player.speed=3;let arm,lastFov;
   // Start and finish outside the extended transition, with the actual body
   // bounds attached, so roof clearance and lens fitting both participate.
   for(let s=tunnel.start-6;s<tunnel.end+6;s+=3/hz){
    const center=f.step(s,1/hz),next=f.c.position.clone().sub(f.rig.subject);
    assert.ok(Math.abs(center.x)<1e-8&&Math.abs(center.y+2*(f.rig.rise??0))<1e-8&&(f.rig.rise??0)<.1701,'the car stays on the optical axis');
    if(arm){
     assert.ok(next.distanceTo(arm)*hz<6,'preserve the existing 0.1 m / 60 Hz arm-speed limit');
     assert.ok(Math.abs(f.c.fov-lastFov)*hz<30,'the tunnel lens changes continuously');
    }
    for(let i=0;i<8;i++){
     const p=new T.Vector3(i&1?f.box.max.x:f.box.min.x,i&2?f.box.max.y:f.box.min.y,i&4?f.box.max.z:f.box.min.z).applyMatrix4(f.model.matrixWorld).project(f.c);
     assert.ok(Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&p.z>-1&&p.z<1,'the full body remains visible');
    }
    arm=next;lastFov=f.c.fov;
   }
  }
 }finally{delete globalThis.window;}
});
test('all nine real tyre meshes remain in contact with a banked sloped road while drifting',async()=>{
 const loader=new GLTFLoader(),point=new T.Vector3();
 for(let id=0;id<9;id++){
  const bytes=await readFile(new URL('../assets/fleet-'+id+'.glb',import.meta.url));
  const source=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene.getObjectByName('CAR_GT');source.removeFromParent();source.updateMatrixWorld(true);
  const tyre=source.getObjectByName('GT_tyre'),model=new T.Object3D();installCarMotion(model,source);
  model.userData.contactShadow=new T.Object3D();model.add(model.userData.contactShadow);
  for(const bank of [-.35,0,.35])for(const drift of [-.5,0,.5]){
   const angle=.83,pitch=.18,tx=Math.cos(angle),ty=Math.sin(angle),nx=-ty,ny=tx;
   const pose={x:2,y:3,z:.4,angle,tx,ty,nx,ny,bank,pitch};const car={pose,driftAngle:drift};const before=JSON.stringify(car);
   placeOnTrack(model,racePose(car));model.updateMatrixWorld(true);
   // Independent plane from along/across road tangents, no use of placement's quaternion.
   const along=new T.Vector3(tx*Math.cos(pitch),Math.sin(pitch),ty*Math.cos(pitch));
   const across=new T.Vector3(nx*Math.cos(bank)+tx*Math.sin(pitch)*Math.sin(bank),-Math.cos(pitch)*Math.sin(bank),ny*Math.cos(bank)+ty*Math.sin(pitch)*Math.sin(bank));
   const normal=across.cross(along).normalize(),plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,new T.Vector3(2,.475,3));
   let minimum=Infinity;const p=tyre.geometry.attributes.position;
   for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(tyre.matrixWorld).applyMatrix4(model.matrixWorld);minimum=Math.min(minimum,plane.distanceToPoint(point));}
   assert.ok(Math.abs(minimum-.00045)<2e-6,'tyres must neither penetrate nor hover: '+id+' / '+bank+' / '+drift+' = '+minimum);
   const shadow=model.userData.contactShadow.getWorldPosition(point);assert.ok(Math.abs(plane.distanceToPoint(shadow)-.00025)<1e-6,'shadow adheres to the same road plane');
   assert.equal(JSON.stringify(car),before,'rendering never mutates physics');
  }
 }
});

test('separate wheel and compound groups both rotate once without moving static calipers',()=>{
 const root=new T.Group();
 for(const name of ['PART_wheels_2','PART_tyres_4']){const set=new T.Group();set.name=name;root.add(set);for(let i=0;i<4;i++){const hub=new T.Group();hub.position.set(i<2?-.09:.09,.026,i%2?-.075:.075);set.add(hub);const rubber=new T.Mesh(new T.CylinderGeometry(.026,.026,.025,12),new T.MeshStandardMaterial({name:'W51 tyre compound'}));hub.add(rubber);const caliper=new T.Mesh(new T.BoxGeometry(.01,.02,.005),new T.MeshStandardMaterial({name:'caliper'}));hub.add(caliper);}}
 const motion=installCarMotion(root,null);assert.equal(motion.wheels.length,8);assert.equal(installCarMotion(root,null),motion);assert.equal(motion.wheels.length,8);
 const car={distance:0,speed:2,throttle:1,state:'slotted'};updateCarMotion(root,car,1/60);car.distance=motion.radius*Math.PI/2;updateCarMotion(root,car,1/60);
 for(const {rotor} of motion.wheels){assert.ok(Math.abs(rotor.rotation.z+Math.PI/2)<1e-8);assert.equal(rotor.children.length,1);const caliper=rotor.parent.children.find(n=>n.material?.name==='caliper');assert.ok(caliper);assert.equal(caliper.parent,rotor.parent);assert.equal(caliper.rotation.z,0);}
});
