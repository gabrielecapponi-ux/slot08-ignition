import {fitAssemblyMounts,replacesStockCalipers} from './assembly48.js';
import {raceBearing,RACE_SPRITE_METRES} from './race-turntable.js';
import {texturePigment,texturePixels} from './texture-pigment.js';
import {installedGroup,fittingTravel,mechanicalView,inspectionShell} from './installation.js';
import {vividPaint} from './paint-finish.js';
import * as THREE from 'three';
import { VehicleModels } from './vehicle-models.js';
import { AssetKit } from './asset-kit.js';
import { atelierRoom,installHardware } from './atelier.js';
import { addCarStyle,hiddenStockPart } from './car-style.js';
import { effectiveParts } from '../game/workshop.js';
import { CameraRig } from '../camera/rig.js';
import { rasterizeTriangles } from './software-raster.js';

// Keep one projected vertex per indexed vertex: the showroom and compatibility race
// use the same actual geometry and paint, without a WebGL context.
export class SoftwareGarage {
 constructor(onReady=()=>{},chassis=0){
  this.camera=new THREE.PerspectiveCamera(42,1,.01,10);
  this.rig=new CameraRig(this.camera,null);this.rig.garage=true;
  this.fleet=new VehicleModels(onReady);this.onReady=onReady;this.assetKit=new AssetKit();
  this.sprites=new WeakMap();this.rearSprites=new WeakMap();
  this.tunedViews=new WeakMap();
  this.ready=Promise.all([this.fleet.load(chassis),this.assetKit.load({scenery:false}).then(kit=>{
    if(this.disposed)kit.destroy();else {this.kit=kit;onReady();}
  }).catch(()=>null)]);
 }
 async prepareAssets({retry=false}={}){
  await this.ready;
  if(this.disposed)return null;
  if(!this.kit&&retry){
   // Keep the failed loader: AssetKit resets its request after rejection. A new
   // explicit attempt must reach it even if the first ready promise resolved null.
   const kit=await this.assetKit.load({scenery:false});
   if(this.disposed)return null;
   this.kit=kit;this.onReady();
  }
  return this.kit;
 }
 mesh(stock,car,cutaway){
  const root=stock.clone(true),look=effectiveParts(car);
  root.traverse(node=>{if(node.isMesh)node.visible=!hiddenStockPart(node.name,look)&&!(replacesStockCalipers(this.kit,car.upgrades?.brake??0)&&/^GT_brake_caliper/.test(node.name))&&!(cutaway==='glass'&&/^GT_(roof|glazing)/.test(node.name));});
  addCarStyle(root,car,this.kit,false,stock,{excludeRoof:cutaway==='glass'});installHardware(root,car,stock.userData.hasSeats,{kit:this.kit});fitAssemblyMounts(root,stock);root.updateMatrixWorld(true);
  const ranges=[],vertices=[],faces=[],sun=new THREE.Vector3(.45,.9,.6).normalize();
  const surface=new THREE.Vector3(),edge=new THREE.Vector3();
  const reflection=new THREE.Vector3(.12,.93,.35).normalize(),boxLight=new THREE.Color('#fff4dd');
  root.traverseVisible(m=>{
    if(!m.isMesh)return;
    const g=m.geometry,a=g.attributes.position,index=g.index,base=vertices.length;
    const group=installedGroup(m);if(group)ranges.push({group,start:base,end:base+a.count});
    const decal=m.name==='GT_factory_livery48'||m.name==='GT_tyre_pad_print',texture=decal?texturePixels(m.material):null,uv=g.attributes.uv;
    const normals=g.attributes.normal,normalMatrix=new THREE.Matrix3().getNormalMatrix(m.matrixWorld),smoothNormal=new THREE.Vector3(),oneNormal=new THREE.Vector3();
    let color=m.material.color;
    if(m.material.name.startsWith('MAT_lime_enamel'))color=vividPaint(car.color??car.appearance?.paint??look.paint);
    if(m.material.name.startsWith('MAT_smoked_glass'))color=new THREE.Color(look.glass);
    if(m.material.name.startsWith('MAT_seat'))color=new THREE.Color(look.seat);
    const opacity=mechanicalView(cutaway)&&!group&&(inspectionShell(m.name,m.material.name)||m.name.startsWith('GT_'))?.18:m.material.transparent?m.material.opacity:1;
    for(let i=0;i<a.count;i++)vertices.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld));
    for(let i=0;i<(index?.count??a.count);i+=3){
      const ia=base+(index?index.getX(i):i),ib=base+(index?index.getX(i+1):i+1),ic=base+(index?index.getX(i+2):i+2);
      const normal=surface.subVectors(vertices[ib],vertices[ia]).cross(edge.subVectors(vertices[ic],vertices[ia])).normalize();
      if(normals){smoothNormal.set(0,0,0);for(const vertex of [ia,ib,ic])smoothNormal.add(oneNormal.fromBufferAttribute(normals,vertex-base));normal.copy(smoothNormal).applyMatrix3(normalMatrix).normalize();}
      const diffuse=.4+.88*Math.max(0,normal.dot(sun));
      const gloss=1-(m.material.roughness??1);
      const shine=Math.pow(Math.max(0,normal.dot(reflection)),10+48*gloss)*gloss;
      const baseColor=g.attributes.color?new THREE.Color().fromBufferAttribute(g.attributes.color,ia-base):decal&&texture?m.material.color:m.material.map?texturePigment(m.material,g.attributes.uv,ia-base):color;
      const enamel=m.material.name.startsWith('MAT_lime_enamel');
      const strip=enamel?Math.pow(Math.max(0,1-Math.abs(normal.dot(reflection)-.72)*11),2)*.33:0;
      const glazing=m.material.name.startsWith('MAT_smoked_glass');
      const shaded=baseColor.clone().multiplyScalar(diffuse+(enamel?.12:0)).lerp(boxLight,strip+shine*(enamel?.64:.18+.40*(m.material.metalness??0)));
      if(glazing)shaded.lerp(new THREE.Color('#a9c8d4'),.08+.27*Math.max(0,normal.y)**2);
      faces.push({ia,ib,ic,opacity,shade:'#'+shaded.getHexString(),depth:0,...(texture?{decal:true,texture,uv:[uv.getX(ia-base),uv.getY(ia-base),uv.getX(ib-base),uv.getY(ib-base),uv.getX(ic-base),uv.getY(ic-base)]}:{})});
    }
  });
  const ownedGeometries=new Set(),ownedMaterials=new Set();
  root.traverse(o=>{if(o.userData.ownGeometry)ownedGeometries.add(o.geometry);if(o.userData.ownMaterial)for(const m of [].concat(o.material))ownedMaterials.add(m);});
  ownedGeometries.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());
  return {bounds:new THREE.Box3().setFromPoints(vertices),vertices,faces,ranges,screen:vertices.map(()=>new THREE.Vector3())};
 }
 project(mesh,ctx,cullBack){
  const visible=[];
  for(const face of mesh.faces){
    const a=mesh.screen[face.ia],b=mesh.screen[face.ib],c=mesh.screen[face.ic];
    if(a.z>1||b.z>1||c.z>1||a.z< -1||b.z< -1||c.z< -1)continue;
    if(cullBack&&(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>=0)continue;
    face.depth=a.z+b.z+c.z;visible.push(face);
  }
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const f of visible)for(const i of [f.ia,f.ib,f.ic]){const p=mesh.screen[i];left=Math.min(left,p.x);top=Math.min(top,p.y);right=Math.max(right,p.x);bottom=Math.max(bottom,p.y);}
  left=Math.max(0,Math.floor(left));top=Math.max(0,Math.floor(top));right=Math.min(ctx.canvas.width,Math.ceil(right));bottom=Math.min(ctx.canvas.height,Math.ceil(bottom));
  if(right>left&&bottom>top){const image=ctx.getImageData(left,top,right-left,bottom-top);rasterizeTriangles(image,mesh.screen,visible,left,top);ctx.putImageData(image,left,top);}
  ctx.globalAlpha=1;
 }
 // Bake static workshop positions, flat normals and materials once. A low-detail
 // ring is sufficient for the spanners and tyres in the compatibility renderer.
 workshopBackdrop(){
  const source=atelierRoom(),vertices=[],faces=[];
  const ring=new THREE.TorusGeometry(.39,.11,4,8);
  const transform=new THREE.Matrix4(),sun=new THREE.Vector3(-.4,1,.48).normalize();
  const seen=new Set();
  for(const item of source.children){
   const geometry=item.geometry.type==='TorusGeometry'?ring:item.geometry;
   const attr=geometry.attributes.position,index=geometry.index,mat=item.material;
   const edge=new THREE.Vector3(),normal=new THREE.Vector3();
   for(let n=0;n<item.count;n++){
    item.getMatrixAt(n,transform);const offset=vertices.length;
    // Broad enclosure triangles span the camera and defeat centroid sorting.
    // Draw the room shell, wainscot, glazing and perforated board before fittings.
    const finish=item.name.split(' ')[2],scale=new THREE.Vector3().setFromMatrixScale(transform);
    const layer=finish==='floor'?0:finish==='wall'||(finish==='dark'&&scale.y>1)?1:
      scale.x>=2.9&&finish==='enamel'?2:finish==='perforated'||finish==='pane'?3:4;
    for(let i=0;i<attr.count;i++)vertices.push(new THREE.Vector4(...new THREE.Vector3().fromBufferAttribute(attr,i).applyMatrix4(transform).toArray(),1));
    for(let j=0;j<index.count;j+=3){
     const a=offset+index.getX(j),b=offset+index.getX(j+1),c=offset+index.getX(j+2);
     normal.subVectors(vertices[b],vertices[a]).cross(edge.subVectors(vertices[c],vertices[a])).normalize();
     const tint=mat.color.clone().multiplyScalar(.54+.63*Math.max(0,normal.dot(sun))).add(mat.emissive);
     faces.push({a,b,c,shade:'#'+tint.getHexString(),depth:0,layer});
    }
   }
   item.dispose();seen.add(item.geometry);seen.add(mat);if(mat.map)seen.add(mat.map);
  }
  seen.add(ring);seen.forEach(resource=>resource.dispose());
  return {vertices,projected:vertices.map(()=>new THREE.Vector4()),faces,visible:[]};
 }
 drawWorkshop(ctx,vp,w,h){
  const room=this.room??=this.workshopBackdrop(),points=room.projected,visible=room.visible;
  visible.length=0;
  room.vertices.forEach((vertex,i)=>points[i].copy(vertex).applyMatrix4(vp));
  for(const f of room.faces){
   const a=points[f.a],b=points[f.b],c=points[f.c];
   if(Math.max(a.w,b.w,c.w)<=.012)continue;
   if((a.x< -a.w&&b.x< -b.w&&c.x< -c.w)||(a.x>a.w&&b.x>b.w&&c.x>c.w)||
      (a.y< -a.w&&b.y< -b.w&&c.y< -c.w)||(a.y>a.w&&b.y>b.w&&c.y>c.w))continue;
   f.depth=(a.w+b.w+c.w)/3;visible.push(f);
  }
  visible.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
  for(const face of visible){
   let polygon=[points[face.a],points[face.b],points[face.c]];
   if(polygon.some(v=>v.w<=.012)){
    const clipped=[];
    for(let i=0;i<3;i++){
     const p=polygon[i],q=polygon[(i+1)%3];
     if(p.w>.012)clipped.push(p);
     if((p.w>.012)!==(q.w>.012))clipped.push(p.clone().lerp(q,(.012-p.w)/(q.w-p.w)));
    }
    polygon=clipped;
   }
   const [a,b,c]=polygon;
   if((b.x/b.w-a.x/a.w)*(c.y/c.w-a.y/a.w)-(b.y/b.w-a.y/a.w)*(c.x/c.w-a.x/a.w)<=0)continue;
   ctx.fillStyle=face.shade;ctx.beginPath();
   polygon.forEach((v,i)=>{const x=(1+v.x/v.w)*w/2,y=(1-v.y/v.w)*h/2;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
   ctx.closePath();ctx.fill();
  }
 }
 tunedRaceSprite(car,yaw,{prepare=false}={}){
  const stock=this.fleet.forChassis(car.chassis);
  if(!stock)return;
  let record=this.tunedViews.get(car);
  if(record?.stock!==stock||record.kit!==this.kit){
    record={stock,kit:this.kit,mesh:this.mesh(stock,car,false),tiles:new Map(),pending:false};
    this.tunedViews.set(car,record);
  }
  const frame=raceBearing(yaw,16),cached=record.tiles.get(frame);
  if(cached)return cached;
  const render=index=>{
    const mesh=record.mesh,angle=index*Math.PI/8,cos=Math.cos(angle),sin=Math.sin(angle);
    const canvas=document.createElement('canvas');canvas.width=240;canvas.height=162;
    const scale=canvas.width/RACE_SPRITE_METRES,pitch=28*Math.PI/180,up=Math.cos(pitch),rise=Math.sin(pitch);
    mesh.vertices.forEach((v,i)=>{
      const ahead=v.x*cos-v.z*sin,height=v.y-.055;
      mesh.screen[i].set(120+(v.x*sin+v.z*cos)*scale,81-(height*up+ahead*rise)*scale,ahead*up-height*rise);
    });
    this.project(mesh,canvas.getContext('2d'),true);
    if(record.tiles.size>=(prepare?16:8))record.tiles.delete(record.tiles.keys().next().value);
    record.tiles.set(index,canvas);return canvas;
  };
  // The loader requests all bearings before racing; live drawing then only reads tiles.
  if(prepare||!record.tiles.size)return render(frame);
  record.wanted=frame;
  if(!record.pending){
    record.pending=true;
    const idle=globalThis.requestIdleCallback??(callback=>setTimeout(callback,0));
    idle(()=>{
      record.pending=false;
      if(!this.disposed&&this.tunedViews.get(car)===record&&!record.tiles.has(record.wanted))render(record.wanted);
    },{timeout:120});
  }
  let nearest,distance=Infinity;
  for(const [index,tile] of record.tiles){
    const delta=Math.abs(index-frame),arc=Math.min(delta,16-delta);
    if(arc<distance){distance=arc;nearest=tile;}
  }
  return nearest;
 }
 raceSprite(car,rear=false){
  const stock=this.fleet.forChassis(car.chassis);if(!stock)return;
  const cache=rear?this.rearSprites:this.sprites;const cached=cache.get(car);
  // RaceSession replaces cars on configuration or purchase. Cache with that lifetime.
  if(cached?.stock===stock&&cached.kit===this.kit)return cached.canvas;
  const mesh=this.mesh(stock,car,false),canvas=document.createElement('canvas');
  const density=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1));
  canvas.width=Math.round(240*density);canvas.height=Math.round(160*density);
  const ctx=canvas.getContext('2d'),scale=500*density;
  if(rear){
    const scale=960*density;
    mesh.vertices.forEach((v,i)=>mesh.screen[i].set(120*density+v.z*scale,99*density-(v.y*.92+v.x*.39)*scale,v.x*.92-v.y*.39));
  }else mesh.vertices.forEach((v,i)=>mesh.screen[i].set(canvas.width*.5+v.x*scale,canvas.height*.5+(v.z-.26*v.y)*scale,-v.y-.26*v.z));
  this.project(mesh,ctx,true);cache.set(car,{stock,kit:this.kit,canvas});return canvas;
 }
 draw(ctx,w,h,car){
  const stock=this.fleet.forChassis(car.chassis);if(!stock)return false;
  const cutaway=this.rig.detail;
  const key=JSON.stringify([stock.uuid,!!this.kit,car,cutaway]);
  if(key!==this.key){this.key=key;this.model=this.mesh(stock,car,cutaway);this.last=0;}
  const now=performance.now();if(now-(this.last||0)<50)return true;
  const dt=Math.min(.06,(now-(this.last||now))/1000);this.last=now;
  this.rig.garageBounds=this.model.bounds;this.camera.aspect=w/h;this.rig.update(null,dt);this.camera.updateMatrixWorld();
  const vp=new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
  const travel=fittingTravel(this.fit?.key,now-(this.fit?.start??0));
  const model=this.model;
  for(let i=0;i<model.vertices.length;i++)model.screen[i].copy(model.vertices[i]);
  if(travel.some(v=>v!==0))for(const r of model.ranges){
    if(r.group!==this.fit.key)continue;
    const side=model.vertices[r.start].z<0?-1:1;
    for(let i=r.start;i<r.end;i++){const v=model.screen[i];v.x+=travel[0];v.y+=travel[1];v.z+=travel[2]*side;}
  }
  this.model.vertices.forEach((v,i)=>{
    const screen=this.model.screen[i];screen.y+=.23;const e=vp.elements;screen.iw=1/(e[3]*screen.x+e[7]*screen.y+e[11]*screen.z+e[15]);screen.applyMatrix4(vp);
    screen.x=(1+screen.x)*w/2;screen.y=(1-screen.y)*h/2;
  });
  ctx.setTransform(1,0,0,1,0,0);
  const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#303e48');bg.addColorStop(.48,'#46525a');bg.addColorStop(1,'#131e29');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  this.drawWorkshop(ctx,vp,w,h);
  this.project(this.model,ctx,true);return true;
 }
 destroy(){this.disposed=true;this.fleet.destroy();this.assetKit.destroy();}
}
