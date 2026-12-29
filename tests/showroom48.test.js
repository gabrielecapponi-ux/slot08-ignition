import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const {gltfLoader61}=await import('../src/render/asset-kit.js');
const {fitShowroom,SHOWROOM_EYE_BOUNDS}=await import('../src/camera/showroom.js');
const {atelierRoom,setAtelierInspection}=await import('../src/render/atelier.js');
const views=[
 {w:390,h:844,left:10,top:118,width:370,height:205},
 {w:320,h:568,left:10,top:118,width:300,height:136},
 {w:844,h:390,left:10,top:108,width:442,height:220},
 {w:1440,h:900,left:20,top:142,width:920,height:690}
];
const frame=v=>({x:(v.left+v.width/2)/v.w,y:(v.top+v.height/2)/v.h,width:v.width/v.w,height:v.height/v.h});
const fleet=new VehicleModels(),loader=gltfLoader61();
fleet.loader.loadAsync=async url=>{const bytes=await readFile(new URL(url));return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');};
const boxes=[];for(let id=0;id<9;id++)boxes.push(new THREE.Box3().setFromObject(await fleet.load(id)));
function corners(box){const list=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])list.push(new THREE.Vector3(x,y+.23,z));return list;}
function cameraFor(v,fit){const camera=new THREE.PerspectiveCamera(fit.fov,v.w/v.h,.02,500),f=frame(v);camera.setViewOffset(v.w,v.h,v.w*(.5-f.x),v.h*(.5-f.y),v.w,v.h);camera.position.copy(fit.eye);camera.lookAt(fit.target);camera.updateMatrixWorld();return camera;}
function inside(camera,box,v,label){for(const p of corners(box)){p.project(camera);const x=(p.x+1)*v.w/2,y=(1-p.y)*v.h/2;assert.ok(x>=v.left-1e-6&&x<=v.left+v.width+1e-6&&y>=v.top-1e-6&&y<=v.top+v.height+1e-6&&p.z>-1&&p.z<1,`${label}: body clips at ${x},${y},${p.z}`);}}

test('all four ordinary showroom presets use a38-degree lens in the visible bay, not the full canvas',()=>{
 for(const [id,box]of boxes.entries())for(const v of views)for(const angle of [0,.65,1.57,2.6]){
  const f=frame(v),fit=fitShowroom(box,angle,.28,v.w/v.h,f),localFov=2*Math.atan(Math.tan(fit.fov*Math.PI/360)*f.height)*180/Math.PI;
  assert.ok(Math.abs(localFov-38)<1e-8);inside(cameraFor(v,fit),box,v,`${id}/${v.w}/${angle}`);
  assert.ok(Math.abs(fit.eye.x)<.95&&Math.abs(fit.eye.z)<.95,'eye remains in front of benches/windows');
 }
});

test('free inspection and zoom-out stay above the floor, below the lamps and fully framed for all nine real meshes',()=>{
 for(const [id,box]of boxes.entries())for(const v of views)for(const elevation of [-1.3,-.65,.28,.75,1.35])for(const zoom of [.6,1])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){
  const fit=fitShowroom(box,angle,elevation,v.w/v.h,frame(v),zoom);
  for(let axis=0;axis<3;axis++)assert.ok(fit.eye.getComponent(axis)>=SHOWROOM_EYE_BOUNDS.min[axis]-1e-6&&fit.eye.getComponent(axis)<=SHOWROOM_EYE_BOUNDS.max[axis]+1e-6,`eye outside clear space ${id}/${v.w}/${elevation}`);
  inside(cameraFor(v,fit),box,v,`${id}/${v.w}/${elevation}/${zoom}/${angle}`);
 }
});

test('actual workshop geometry does not occlude the car centre at any orbit angle; only the lift withdraws for underside inspection',()=>{
 const room=atelierRoom(),ray=new THREE.Raycaster();room.updateMatrixWorld(true);
 const supports=room.userData.inspectionSupports;assert.ok(supports.length>0&&supports.length<=8);
 const wall=room.children.find(n=>n.name.includes('room wall'));assert.ok(wall);
 for(const box of boxes)for(const elevation of [-1.3,-.65,.28,.75,1.35])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/16){
  setAtelierInspection(room,elevation<0);
  const fit=fitShowroom(box,angle,elevation,390/844,frame(views[0]));
  const direction=fit.target.clone().sub(fit.eye),distance=direction.length();ray.set(fit.eye,direction.normalize());ray.far=distance-.02;
  const hits=ray.intersectObjects(room.children.filter(n=>n.visible),false);
  assert.equal(hits.length,0,`blocked by ${hits[0]?.object.name} at ${elevation}/${angle}`);
  assert.equal(wall.visible,true);assert.ok(supports.every(n=>n.visible===(elevation>=0)));
 }
 setAtelierInspection(room,false);assert.ok(supports.every(n=>n.visible));
 const geometries=new Set(),materials=new Set();room.traverse(n=>{if(n.isMesh){geometries.add(n.geometry);materials.add(n.material);}});for(const g of geometries)g.dispose();for(const m of materials){m.map?.dispose();m.dispose();}
});

test('front-to-rear garage transitions follow an arc outside the chassis at30/60/120Hz and keep the whole body framed',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 try{
  const {CameraRig}=await import('../src/camera/rig.js');const finals=[];
  for(const hz of [30,60,120]){
   const v=views[0],camera=new THREE.PerspectiveCamera(48,v.w/v.h,.02,500),rig=new CameraRig(camera,null);
   rig.garage=true;rig.manual=true;rig.garageBounds=boxes[0];rig.showroomFrame=frame(v);rig.elevation=.28;rig.garageAngle=0;
   rig.update({status:'paused'},1/hz);const radius=camera.position.clone().sub(rig.focus).length();rig.garageAngle=Math.PI;
   for(let i=0;i<hz;i++){rig.update({status:'paused'},1/hz);camera.updateMatrixWorld();assert.ok(camera.position.distanceTo(rig.focus)>radius*.999,'transition cuts through the chassis');inside(camera,boxes[0],v,`transition${hz}/${i}`);}
   finals.push(camera.position.clone());
  }
  assert.ok(finals[0].distanceTo(finals[1])<1e-8&&finals[0].distanceTo(finals[2])<1e-8);
 }finally{delete globalThis.window;}
});

test('moving between upper, underside and zoomed-out views solves the lens at every frame before restoring the lift',async()=>{
 globalThis.window={matchMedia:()=>({matches:false})};
 const room=atelierRoom(),ray=new THREE.Raycaster();room.updateMatrixWorld(true);
 try{
  const {CameraRig}=await import('../src/camera/rig.js');
  for(const hz of [30,60,120]){
   const v=views[0],camera=new THREE.PerspectiveCamera(48,v.w/v.h,.02,500),rig=new CameraRig(camera,null);
   rig.garage=true;rig.manual=true;rig.garageBounds=boxes[0];rig.showroomFrame=frame(v);rig.garageAngle=.65;
   for(const [elevation,zoom]of [[.28,1],[1.35,1],[-1.3,1],[-.65,.6],[.28,1]]){
    rig.elevation=elevation;rig.zoom=zoom;
    for(let i=0;i<hz;i++){
     rig.update({status:'paused'},1/hz);camera.updateMatrixWorld();inside(camera,boxes[0],v,`moving${hz}/${elevation}/${i}`);
     for(let axis=0;axis<3;axis++)assert.ok(camera.position.getComponent(axis)>=SHOWROOM_EYE_BOUNDS.min[axis]-1e-6&&camera.position.getComponent(axis)<=SHOWROOM_EYE_BOUNDS.max[axis]+1e-6);
     const below=camera.position.y<rig.focus.y;setAtelierInspection(room,below);
     assert.ok(room.userData.inspectionSupports.every(n=>n.visible===!below));
     const direction=rig.focus.clone().sub(camera.position);ray.far=direction.length()-.02;ray.set(camera.position,direction.normalize());
     const hits=ray.intersectObjects(room.children.filter(n=>n.visible),false);assert.equal(hits.length,0,`moving occluder ${hits[0]?.object.name}`);
    }
   }
  }
 }finally{delete globalThis.window;const gs=new Set(),ms=new Set();room.traverse(n=>{if(n.isMesh){gs.add(n.geometry);ms.add(n.material);}});for(const g of gs)g.dispose();for(const m of ms){m.map?.dispose();m.dispose();}}
});

test.after(()=>fleet.destroy());
