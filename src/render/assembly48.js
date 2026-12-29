import * as THREE from 'three';

const NOMINAL_REAR=-.091,NOMINAL_FRONT=.096,NOMINAL_HEIGHT=.033;
// The castings are fitted around the real rotor, not embedded in its surface.
const PAD_GAP=.0001,PAD_THICKNESS=.0005;
const caliperKinds=new WeakMap();
/** An electric brake controller does not replace the car's visible calipers. */
export function replacesStockCalipers(kit,level=0){
 const part=kit?.items?.get('MECH_brake_'+level);if(!part)return false;
 if(!caliperKinds.has(part)){let found=false;part.traverse(node=>{if(node.isMesh&&/caliper/i.test(node.material?.name??''))found=true;});caliperKinds.set(part,found);}
 return caliperKinds.get(part);
}

/** Four measured tyre mounts in chassis-local coordinates, never scene space. */
export function wheelMounts(source){
 if(!source)return null;
 source.updateWorldMatrix(true,true);
 const inverse=new THREE.Matrix4().copy(source.matrixWorld).invert();
 const matrix=new THREE.Matrix4(),point=new THREE.Vector3();
 const boxes=Array.from({length:4},()=>new THREE.Box3());
 source.traverse(node=>{
  if(!node.isMesh||!/^GT_tyre/.test(node.name))return;
  matrix.multiplyMatrices(inverse,node.matrixWorld);
  const positions=node.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(matrix);
   boxes[2*Number(point.x>0)+Number(point.z>0)].expandByPoint(point);
  }
 });
 if(boxes.some(box=>box.isEmpty()))return null;
 return boxes.map(box=>({center:box.getCenter(new THREE.Vector3()),radius:(box.max.y-box.min.y)/2,width:box.max.z-box.min.z}));
}

function defaultMounts(){
 return Array.from({length:4},(_,i)=>({center:new THREE.Vector3(i<2?NOMINAL_REAR:NOMINAL_FRONT,NOMINAL_HEIGHT,i%2?.080:-.080),radius:.033,width:.026}));
}
function rotorMounts(root,mounts,precision=false){
 const result=mounts.map(m=>({min:Infinity,max:-Infinity,radius:0}));
 root?.updateWorldMatrix(true,true);
 const inverse=new THREE.Matrix4().copy(root?.matrixWorld??new THREE.Matrix4()).invert(),matrix=new THREE.Matrix4(),point=new THREE.Vector3();
 root?.traverse(node=>{
  if(!node.isMesh||(!precision&&!/^GT_alloy_(disc|drilling)/.test(node.name)))return;
  matrix.multiplyMatrices(inverse,node.matrixWorld);
  const positions=node.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(matrix);
   const quadrant=2*Number(point.x>0)+Number(point.z>0),mount=mounts[quadrant],scale=mount.radius/.033;
   const radial=Math.hypot(point.x-mount.center.x,point.y-mount.center.y),out=(point.z-mount.center.z)*(point.z<0?-1:1);
   // Disc rims and perforations share a material with the precision rim. Their
   // measured annulus is inside the barrel and behind the spoke faces.
   if(radial<.010*scale||radial>.019*scale||out<.001*scale||out>.009*scale)continue;
   const rotor=result[quadrant];rotor.min=Math.min(rotor.min,out);rotor.max=Math.max(rotor.max,out);rotor.radius=Math.max(rotor.radius,radial);
  }
 });
 return result.map((r,i)=>Number.isFinite(r.min)?r:{min:.006,max:.00722,radius:.0185});
}
const BOX_FACES=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6]];

/** A U-shaped mounted caliper: two cheeks beside the disc and an outer bridge.
 * It replaces only the solid caliper casting, preserving its material and the
 * level-dependent pad width/height. No source geometry or race force changes.
 * Without a chassis this builds the same part around the nominal stock rotor
 * for the parts bench. One private mesh buffer and no additional draw calls. */
export function fitBrakeMounts(root,source){
 const mounts=wheelMounts(source)??defaultMounts();
 const precision=root.children.find(node=>/^PART_wheels_/.test(node.name)&&node.userData.workshop40);
 const rotors=rotorMounts(precision??source,mounts,!!precision);
 root.updateWorldMatrix(true,true);
 const inverseRoot=new THREE.Matrix4().copy(root.matrixWorld).invert();
 const toCar=new THREE.Matrix4(),toMesh=new THREE.Matrix4(),point=new THREE.Vector3();
 let fitted=0;
 root.traverse(node=>{
  if(!node.isMesh||node.userData.brakeMounts48||!/caliper/i.test(node.material?.name??''))return;
  let assembly=node.parent;while(assembly&&!/^MECH_brake_/.test(assembly.name))assembly=assembly.parent;
  if(!assembly)return;
  toCar.multiplyMatrices(inverseRoot,node.matrixWorld);toMesh.copy(toCar).invert();
  const previous=node.geometry,original=previous.attributes.position,bounds=Array.from({length:4},()=>new THREE.Box3()),local=[];
  for(let i=0;i<original.count;i++){
   const p=new THREE.Vector3().fromBufferAttribute(original,i).applyMatrix4(toCar);local.push(p);bounds[2*Number(p.x>0)+Number(p.z>0)].expandByPoint(p);
  }
  const positions=[],indices=[];
  const vertex=(x,y,z)=>{point.set(x,y,z).applyMatrix4(toMesh);positions.push(point.x,point.y,point.z);};
  for(const front of [false,true]){
   const offset=positions.length/3;
   local.forEach(p=>{
    const quadrant=2*Number(p.x>0)+Number(p.z>0),mount=mounts[quadrant],box=bounds[quadrant],rotor=rotors[quadrant],side=p.z<0?-1:1,scale=mount.radius/.033;
    const gap=PAD_GAP*scale,thickness=PAD_THICKNESS*scale;
    const centre=(front?rotor.max+gap+thickness/2:rotor.min-gap-thickness/2);
    // Larger pad variants grow inwards, leaving the barrel's running clearance.
    const x=mount.center.x+.0175*scale+(p.x-box.max.x)*scale;
    const y=mount.center.y+(p.y-NOMINAL_HEIGHT)*scale;
    const z=mount.center.z+side*centre+(p.z-(box.min.z+box.max.z)/2)*thickness/(box.max.z-box.min.z);
    vertex(x,y,z);
   });
   for(let i=0;i<(previous.index?.count??original.count);i++)indices.push(offset+(previous.index?previous.index.getX(i):i));
  }
  const box=(xmin,xmax,ymin,ymax,zmin,zmax)=>{
   const offset=positions.length/3;
   for(const z of [zmin,zmax])for(const y of [ymin,ymax])for(const x of [xmin,xmax])vertex(x,y,z);
   for(const [a,b,c,d] of BOX_FACES)indices.push(offset+a,offset+b,offset+c,offset+a,offset+c,offset+d);
  };
  mounts.forEach((mount,i)=>{
   const scale=mount.radius/.033,rotor=rotors[i],side=i%2?1:-1;
   const inner=mount.center.x+rotor.radius+.00025*scale,outer=inner+.00075*scale;
   const gap=PAD_GAP*scale,thickness=PAD_THICKNESS*scale;
   const low=rotor.min-gap-thickness,high=rotor.max+gap+thickness;
   const z=(a,b)=>side>0?[mount.center.z+a,mount.center.z+b]:[mount.center.z-b,mount.center.z-a];
   box(inner,outer,mount.center.y-.0014*scale,mount.center.y+.0014*scale,...z(low,high));
   for(const [a,b] of [[low,low+thickness],[high-thickness,high]])
    box(mount.center.x+.0173*scale,outer,mount.center.y-.0014*scale,mount.center.y+.0014*scale,...z(a,b));
  });
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  if(node.userData.ownGeometry)previous.dispose();
  node.geometry=geometry;node.userData.ownGeometry=true;node.userData.brakeMounts48=true;fitted++;
 });
 return fitted;
}

const HARDWARE_ANCHOR={motor:-.060,grip:0,brake:.039,brush:.099,gearing:NOMINAL_REAR,diffuser:-.109};
/** Adapt internals once when the homologated chassis uses a smaller wheel and
 * a lower shell. Uniform component scaling keeps cans/gears round. Anchors
 * remain on the actual axle or guide; no simulation dimensions are modified. */
export function fitAssemblyMounts(root,source){
 if(root.userData.assemblyMounts48)return;
 const mounts=wheelMounts(source);fitBrakeMounts(root,source);
 if(!mounts)return;
 const height=mounts.reduce((sum,mount)=>sum+mount.center.y,0)/4,scale=height/NOMINAL_HEIGHT;
 const place=(node,anchor)=>{node.scale.multiplyScalar(scale);node.position.multiplyScalar(scale);node.position.x+=anchor*(1-scale);};
 // A coachbuilt car has its own floor: the bench tray would show below the sills.
 const shell=source?.getObjectByName('GT_shell63'),floor=!!shell;let lift=0;
 if(floor){
  // Tall cars carry the underfloor under their own belly, not at road level.
  shell.updateWorldMatrix(true,false);const ray=new THREE.Raycaster(),box=new THREE.Box3().setFromObject(shell),up=new THREE.Vector3(0,1,0);
  const y=[-.02,0,.02].map(z=>{ray.set(new THREE.Vector3(box.min.x+.03,box.min.y-.05,z),up);return ray.intersectObject(shell,false)[0]?.point.y??0;}).sort((a,b)=>a-b)[1];
  lift=Math.max(0,Math.min(.03,y-.016));
 }
 for(const node of [...root.children]){
  const category=/^MECH_(motor|grip|brake|brush|gearing|diffuser)_/.exec(node.name)?.[1];
  if(category==='brake'){
   // The four calipers were fitted in car coordinates above. Only the central
   // controller shrinks with the tray; it must not scale the pads a second time.
   node.traverse(mesh=>{if(mesh.isMesh&&!/caliper/i.test(mesh.material?.name??''))place(mesh,HARDWARE_ANCHOR.brake);});
  }else if(category){place(node,category==='gearing'?mounts[0].center.x:HARDWARE_ANCHOR[category]);if(category==='diffuser')node.position.y+=lift;}
  else if(node.name==='Piastra telaio'&&floor){node.removeFromParent();node.geometry.dispose();node.material.dispose();}
  else if(node.name==='Piastra telaio'){node.position.y*=scale;node.scale.y*=scale;}
  else if(node.name==='Asse rettificato'){
   const offset=node.position.x>0?2:0,left=mounts[offset],right=mounts[offset+1];
   node.position.x=(left.center.x+right.center.x)/2;node.position.y=(left.center.y+right.center.y)/2;node.position.z=(left.center.z+right.center.z)/2;
   // The cylinder's local Y is the axle after its quarter-turn. Fit its length
   // between the actual hubs; a narrower homologation must not grow side bars.
   const length=Math.abs(right.center.z-left.center.z)+Math.min(left.width,right.width)*.5;
   node.scale.y*=length/.149;
   node.scale.x*=scale;node.scale.z*=scale;
  }
 }
 root.userData.assemblyMounts48=true;root.updateWorldMatrix(true,true);
}
