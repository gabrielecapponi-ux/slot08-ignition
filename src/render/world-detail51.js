import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {parseCompressedKit} from './asset-kit.js';
import {createLandscape} from '../track/landscape.js';
import {pitPose49} from '../track/pit-lane49.js';

// Metric Blender props; only the selected world is loaded. A short list of
// authored foreground anchors precedes repeat decoration, so scenery is visible
// from the first straight instead of being scattered on a distant perimeter.
export const WORLD_DETAIL51=Object.freeze({
 playroom:[['bed',1,1.8],['desk',1,1.8],['bookcase',1,1.65],['chair',2,1.7],['lamp',2,1.4],['teddy',2,1.5],['train',2,1.5],['shoes',2,1.35],['football',3,1.4],['construction',3,1.45],['book_stack',3,1.5],['basket',2,1.4],['tricycle',2,1.6],['backpack',2,1.7],['art_station',2,1.65]],
 garden:[['pergola',1,1.25],['garden_bench',2,1.4],['wheelbarrow',2,1.5],['flower_pots',4,1.6],['herbs',4,1.6],['hose_reel',2,1.6],['watering_can',2,1.6],['stone_border',4,1.5],['lawnmower',2,1.5],['birdbath',2,1.6],['potting_bench',2,1.5]],
 seaside:[['beach_hut',2,1.6],['parasol',3,1.5],['deckchair',3,1.5],['surfboards',2,1.5],['rowboat',1,1.65],['lifebuoy',3,1.5],['beach_crate',3,1.4],['lifeguard_tower',1,1.5],['cooler',3,1.6],['shell_collection',3,1.6]],
 orbital:[['lander',1,1.6],['rover',2,1.6],['solar_array',3,1.6],['dish',2,1.6],['cargo',3,1.7],['astronaut',2,1.5],['experiment',3,1.5],['service_arm',2,1.6],['pressure_capsule',2,1.6],['sample_case',3,1.7]],
 underwater:[['observation_console',3,1.5],['aquarium',3,1.8],['coral_cluster',4,1.7],['kelp',3,1.5],['amphora',3,1.7],['submersible',1,1.7],['fish_school',3,1.5],['sea_turtle',2,1.7],['sponge_colony',3,1.7],['research_module',2,1.5]],
 arcade:[['racing_cabinet',4,1.4],['upright_cabinet',5,1.4],['pinball',3,1.5],['air_hockey',2,1.5],['prize_machine',2,1.5],['stool',3,1.6],['snack_table',2,1.5],['basketball_game',2,1.4],['dance_platform',2,1.5],['token_counter',2,1.6]],
 paddock:[['garage_bay',2,1.8],['tool_chest',3,1.7],['tyre_rack',3,1.6],['floor_jack',3,1.6],['compressor',2,1.6],['pit_table',2,1.7],['cone_stack',4,1.6],['diagnostic_cart',2,1.7],['engine_trolley',2,1.7],['axle_stands',3,1.8]],
 galleon:[['cargo_crane',1,1.6],['cannon',3,1.7],['barrels',3,1.6],['cargo_chest',3,1.7],['anchor_rope',3,1.7],['dock_piles',3,1.5],['fishing_net',3,1.6],['capstan',2,1.6],['fish_baskets',3,1.7],['rowing_dinghy',1,1.7]]
});
/** Worlds whose props were rebuilt from photographs: same names, same footprints. */
export const PHOTO_WORLDS56=Object.freeze(['playroom','garden']);
/** The other six, rebuilt the same way with three times the detail on a computer. */
export const PHOTO_WORLDS59=Object.freeze(['seaside','orbital','underwater','arcade','paddock','galleon']);
const photographed=theme=>PHOTO_WORLDS56.includes(theme)||PHOTO_WORLDS59.includes(theme);
const unit=new THREE.Vector3(1,1,1);
function release(root,{geometry=true,materials=true}={}){
 const gs=new Set(),ms=new Set(),ts=new Set(),images=new Set();
 root?.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.isInstancedMesh)o.dispose();for(const m of [].concat(o.material??[]))ms.add(m);});
 if(geometry)for(const g of gs)g.dispose();
 if(materials){for(const m of ms){for(const v of Object.values(m))if(v?.isTexture)ts.add(v);m.dispose();}for(const t of ts){if(t.image)images.add(t.image);t.dispose();}for(const im of images)im.close?.();}
}

export async function loadWorldDetail51(theme,{compact=false}={}){
 if(!WORLD_DETAIL51[theme])throw new Error('Scenografia51 sconosciuta: '+theme);
 const file=(PHOTO_WORLDS56.includes(theme)?'worlds56/':'worlds59/')+theme+(compact?'-mobile':'');
 const url=new URL('../../assets/'+file+'.glb.gz?v=61.0.0',import.meta.url).href;
 try{if(typeof DecompressionStream==='undefined')throw Error('Formato compresso non supportato');const response=await fetch(url);if(!response.ok)throw Error('Oggetti ambiente: '+response.status);return await parseCompressedKit(await response.arrayBuffer());}
 catch(error){
  // The uncompressed sibling also supports old Safari and an unavailable gzip
  // response. No rejected global promise is cached; a real retry can recover.
  // The six worlds of 59 keep only their light pack uncompressed.
  const plain=file.startsWith('worlds59/')&&!compact?file+'-mobile':file,raw=new URL('../../assets/'+plain+'.glb?v=61.0.0',import.meta.url).href;
  try{return await new GLTFLoader().loadAsync(raw);}catch{throw error;}
 }
}

export function planWorldDetail51(track,descriptors,{compact=false}={}){
 const field=createLandscape(track),e=track.extraWidth??0,placed=[],requests=[],pitSamples=[];
 if(track.pitLane){const spec=track.pitLane;for(const side of (track.laneCount===4?[-1,1]:[-1])){const lane=side===1?3:0,path={entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:lane,exitLane:lane,offset:Math.abs(spec.offset)*side};for(let i=0;i<=60;i++)pitSamples.push(pitPose49(track,spec.entry+(spec.exit-spec.entry)*i/60,path));}}
 for(const[name,count,scale]of WORLD_DETAIL51[track.theme]??[]){
  const shape=descriptors.get(name);if(!shape)throw Error('Oggetto Blender51 mancante: '+name);
  for(let i=0;i<count;i++)requests.push({name,scale,shape,copy:i,hero:shape.category==='hero'});
 }
 requests.sort((a,b)=>Number(b.hero)-Number(a.hero)||a.copy-b.copy);
 // Every circuit of a filmed world tells its own story: the same objects are
 // dealt in another order, the large ones spread out, never two alike in a row.
 const round=track.career?.round??0;
 if(round&&photographed(track.theme)){
  let seed=round*7919+17;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const deal=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
  const heroes=deal(requests.filter(r=>r.hero)),rest=deal(requests.filter(r=>!r.hero)),total=requests.length,step=Math.max(2,Math.floor(total/Math.max(1,heroes.length)));
  requests.length=0;
  while(requests.length<total){
   const hero=heroes.length&&(requests.length%step===round%2||!rest.length),pool=hero?heroes:rest,last=requests.at(-1)?.name;
   requests.push(...pool.splice(Math.max(0,pool.findIndex(r=>r.name!==last)),1));
  }
 }
 const b=track.bounds,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,marineRadius=Math.hypot((b.maxX-b.minX)/2,(b.maxY-b.minY)/2)+2.4;
 for(let index=0;index<requests.length;index++){
  const item=requests[index],scale=item.scale,footprint=Math.hypot(item.shape.size.x,item.shape.size.z)*scale*.5;
  let candidate=null;
  for(let attempt=0;attempt<80;attempt++){
   const fraction=(.035+index/requests.length+Math.floor(attempt/8)*.031)%1,s=track.length*fraction,p=track.sample(s),side=(index+attempt)%2?1:-1;
   const offset=.65+e+.70+footprint+(attempt%8)*.22;
   let x=p.x+p.nx*side*offset,y=p.y+p.ny*side*offset;
   const wet=track.theme==='underwater'&&['coral_cluster','kelp','amphora','submersible','fish_school','sea_turtle','sponge_colony'].includes(item.name);
   if(wet){const angle=fraction*Math.PI*2,r=marineRadius+footprint+.35+(attempt%4)*.35;x=cx+Math.cos(angle)*r;y=cy+Math.sin(angle)*r;}
   if(field.distance(x,y)<.65+e+.50+footprint)continue;
   if(pitSamples.some(q=>Math.hypot(q.x-x,q.y-y)<footprint+(track.pitLane.width??.42)*.5+.35))continue;
   if(placed.some(q=>Math.hypot(q.x-x,q.y-y)<q.footprint+footprint+.20))continue;
   const marine=track.theme==='underwater';
   // Marine organisms remain outside the dry observatory. Interior display
   // tanks contain their own coral instead of putting fish on a dry floor.
   if(wet&&Math.hypot(x-cx,y-cy)<marineRadius+footprint*.5)continue;
   if(marine&&!wet&&Math.hypot(x-cx,y-cy)>marineRadius-footprint)continue;
   if(track.theme==='seaside'){
    // The visible coastline is sinusoidal, while the central ground mesh
    // interpolates its first submerged row. Keep the entire footprint inland
    // of both, rather than testing only the analytic height at its center.
    const shore=track.shorelineY??b.maxY+16,step=(b.maxY-b.minY+22)/32;let visibleShore=shore-step;
    for(let i=0;i<=16;i++){const u=x-footprint+2*footprint*i/16-cx;visibleShore=Math.min(visibleShore,shore+2*Math.sin(u*.10)+.7*Math.sin(u*.37)-.459*footprint/16);}
    if(y+footprint>visibleShore-.25)continue;
   }
   const floor=field.height(x,y),z=wet?(item.name==='fish_school'?.5:item.name==='submersible'?-.3:-1.65):floor;
   candidate={name:item.name,x,y,z:z-(wet?0:marine?.02:.024)-item.shape.bounds.min.y*scale,scale,angle:-Math.atan2(p.ty,p.tx)+(side>0?Math.PI/2:-Math.PI/2),footprint,sourceDistance:s,hero:item.hero,height:item.shape.size.y*scale,grounded:!wet||!['fish_school','submersible'].includes(item.name)};break;
  }
  if(candidate)placed.push(candidate);
 }
 if(!placed.length)throw Error('Nessuna scenografia51 collocabile');
 return placed;
}

export function addRoomShell51(track,root,placements,finishes){
 if(track.theme!=='playroom')return null;
 const b=track.bounds,bounds={minX:b.minX-3,maxX:b.maxX+3,minZ:b.minY-3,maxZ:b.maxY+3};let tallest=0,roadTop=0;
 for(const p of placements){bounds.minX=Math.min(bounds.minX,p.x-p.footprint-.6);bounds.maxX=Math.max(bounds.maxX,p.x+p.footprint+.6);bounds.minZ=Math.min(bounds.minZ,p.y-p.footprint-.6);bounds.maxZ=Math.max(bounds.maxZ,p.y+p.footprint+.6);tallest=Math.max(tallest,p.z+p.height);}
 for(let i=0;i<160;i++)roadTop=Math.max(roadTop,track.sample(track.length*i/160).z);
 const height=Math.max(5.8,roadTop+4.6,tallest+1.3),w=bounds.maxX-bounds.minX,d=bounds.maxZ-bounds.minZ,cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 let plaster=[...finishes].find(m=>m.name==='W51_surface_ceramic')?.clone(),wood=[...finishes].find(m=>m.name==='W51_surface_wood')?.clone();
 // Photographed packs carry one shared finish: the hidden built room is plain.
 if(!plaster||!wood){if(![...finishes].some(m=>m.name?.startsWith('W56_')))throw Error('Missing Blender plaster/oak finishes for real room');plaster=new THREE.MeshStandardMaterial({vertexColors:true});wood=new THREE.MeshStandardMaterial({vertexColors:true});}
 plaster.name='W51 room plaster';plaster.roughness=.94;plaster.metalness=0;plaster.side=THREE.FrontSide;
 wood.name='W51 room oak joinery';wood.roughness=.48;wood.metalness=0;wood.side=THREE.FrontSide;
 function block(x,y,z,sx,sy,sz,color){const g=new THREE.BoxGeometry(sx,sy,sz);g.translate(x,y,z);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,c=new THREE.Color(color),colors=[];
  for(let i=0;i<p.count;i++){colors.push(c.r,c.g,c.b);const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));uv.setXY(i,(nx>ny&&nx>nz?p.getZ(i):p.getX(i))/.65,(ny>nx&&ny>nz?p.getZ(i):p.getY(i))/.65);}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g;}
 const wallParts=[block(bounds.minX,height/2,cz,.12,height,d,'#e5e1d6'),block(bounds.maxX,height/2,cz,.12,height,d,'#e9e5db'),block(cx,height/2,bounds.minZ,w,height,.12,'#dbe4e6'),block(cx,height/2,bounds.maxZ,w,height,.12,'#e9e5da')];
 const wallGeo=mergeGeometries(wallParts,false);wallParts.forEach(g=>g.dispose());const walls=new THREE.Mesh(wallGeo,plaster);walls.name='W51 real bedroom walls';walls.receiveShadow=true;root.add(walls);
 // Render the inside ceiling surface only. The opening overview sits above
 // the room, so a solid outward-facing roof would hide the entire circuit.
 const ceilingGeo=new THREE.PlaneGeometry(w+.12,d+.12);ceilingGeo.rotateX(Math.PI/2);ceilingGeo.translate(cx,height,cz);
 const ceilingColor=new THREE.Color('#f1f0e9'),ceilingColors=[];for(let i=0;i<ceilingGeo.attributes.position.count;i++){ceilingColors.push(ceilingColor.r,ceilingColor.g,ceilingColor.b);ceilingGeo.attributes.uv.setXY(i,ceilingGeo.attributes.position.getX(i)/.65,ceilingGeo.attributes.position.getZ(i)/.65);}ceilingGeo.setAttribute('color',new THREE.Float32BufferAttribute(ceilingColors,3));
 const ceiling=new THREE.Mesh(ceilingGeo,plaster);ceiling.name='W51 real bedroom ceiling';ceiling.receiveShadow=true;root.add(ceiling);
 const trim=[block(bounds.minX+.075,.065,cz,.035,.18,d,'#ffffff'),block(bounds.maxX-.075,.065,cz,.035,.18,d,'#ffffff'),block(cx,.065,bounds.minZ+.075,w,.18,.035,'#ffffff'),block(cx,.065,bounds.maxZ-.075,w,.18,.035,'#ffffff')];
 const winX=cx+w*.15,winY=2.65,winZ=bounds.maxZ-.13,winW=Math.min(4.0,w*.27),winH=2.25;
 for(const sign of [-1,1]){trim.push(block(winX+sign*winW/2,winY,winZ,.09,winH+.18,.12,'#ffffff'));trim.push(block(winX,winY+sign*winH/2,winZ,winW+.18,.09,.12,'#ffffff'));}
 trim.push(block(winX,winY,winZ,.06,winH,.10,'#ffffff'),block(winX,winY,winZ,winW,.06,.10,'#ffffff'),block(winX,winY-winH/2-.05,winZ-.11,winW+.30,.09,.35,'#ffffff'));
 const trimGeo=mergeGeometries(trim,false);trim.forEach(g=>g.dispose());const joinery=new THREE.Mesh(trimGeo,wood);joinery.name='W51 room skirting and window frame';joinery.receiveShadow=true;root.add(joinery);
 // A closed frosted window gives a coherent light opening. It is opaque to the
 // old panoramic photograph, so a giant toy cannot reappear through the glass.
 const glass=new THREE.MeshStandardMaterial({name:'W51 frosted daylight window',color:'#bcd9eb',roughness:.18,metalness:.08,emissive:'#86aec5',emissiveIntensity:.24});
 const pane=new THREE.Mesh(new THREE.BoxGeometry(winW,winH,.022),glass);pane.position.set(winX,winY,winZ+.025);pane.name='W51 closed window glazing';root.add(pane);
 const state={...bounds,height,roadTop,tallest,drawCalls:4};root.userData.room51=state;
 // Once the photographed bedroom is ready, the plain built walls step aside.
 let open=false;
 return{...state,ceiling,walls,setPanorama(on){open=!!on;walls.visible=joinery.visible=pane.visible=!open;ceiling.visible=!open;},update(view){ceiling.visible=!open&&!['top','iso'].includes(view);}};
}

const PRINT=64;
/** Height of the lowest parts, seen from above, blurred twice: 0..1 per cell. */
export function printOf61(model,bounds,size){
 const w=size.x*1.5||1,d=size.z*1.5||1,cx=(bounds.min.x+bounds.max.x)/2,cz=(bounds.min.z+bounds.max.z)/2,reach=Math.max(.02,size.y*.16),grid=new Float32Array(PRINT*PRINT),v=new THREE.Vector3(),m=new THREE.Vector3();
 const mark=p=>{const k=1-(p.y-bounds.min.y)/reach;if(k<=0)return;const x=Math.floor(((p.x-cx)/w+.5)*PRINT),z=Math.floor(((p.z-cz)/d+.5)*PRINT);if(x<0||z<0||x>=PRINT||z>=PRINT)return;const i=z*PRINT+x;if(k>grid[i])grid[i]=k;};
 model.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,corner=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  for(let i=0;i<n;i+=3){for(let c=0;c<3;c++)corner[c].fromBufferAttribute(p,ix?ix.getX(i+c):i+c).applyMatrix4(o.matrixWorld);
   if(Math.min(corner[0].y,corner[1].y,corner[2].y)>bounds.min.y+reach)continue;
   const long=Math.max(corner[0].distanceTo(corner[1]),corner[1].distanceTo(corner[2]),corner[2].distanceTo(corner[0])),steps=Math.min(24,Math.max(1,Math.ceil(long/Math.min(w,d)*PRINT)));
   for(let a=0;a<=steps;a++)for(let b=0;b<=steps-a;b++){m.copy(corner[0]).multiplyScalar(a/steps);m.addScaledVector(corner[1],b/steps);mark(m.addScaledVector(corner[2],1-(a+b)/steps));}}});
 const blur=(from,r)=>{let a=from;for(const [dx,dy] of [[1,0],[0,1],[1,0],[0,1]]){const o=new Float32Array(a.length);for(let y=0;y<PRINT;y++)for(let x=0;x<PRINT;x++){let t=0;for(let k=-r;k<=r;k++){const X=x+dx*k,Y=y+dy*k;if(X>=0&&Y>=0&&X<PRINT&&Y<PRINT)t+=a[Y*PRINT+X];}o[y*PRINT+x]=t/(2*r+1);}a=o;}return a;};
 const near=blur(grid,1),far=blur(grid,5);return near.map((n,i)=>{const x=i%PRINT,y=Math.floor(i/PRINT),edge=Math.min(1,Math.min(x,y,PRINT-1-x,PRINT-1-y)/5);return Math.min(1,.62*n+.75*far[i])*edge;});
}
function footprints61(track,grounded,descriptors,field,object){
 const names=[...new Set(grounded.map(p=>p.name))],columns=Math.max(1,names.length),width=columns*PRINT,pixels=new Uint8Array(width*PRINT*4);
 names.forEach((name,k)=>{const d=descriptors.get(name),print=printOf61(d.model,d.bounds,d.size);for(let y=0;y<PRINT;y++)for(let x=0;x<PRINT;x++)pixels[((PRINT-1-y)*width+k*PRINT+x)*4+3]=Math.round(print[y*PRINT+x]*205);});
 const map=new THREE.DataTexture(pixels,width,PRINT);map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 const geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),cell=new Float32Array(Math.max(1,grounded.length));grounded.forEach((p,i)=>{cell[i]=names.indexOf(p.name);});geometry.setAttribute('cell61',new THREE.InstancedBufferAttribute(cell,1));
 const material=new THREE.MeshBasicMaterial({map,color:'#0b0c0e',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 material.onBeforeCompile=shader=>{shader.vertexShader='attribute float cell61;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=(vMapUv.x+cell61)/'+columns.toFixed(1)+';');};material.customProgramCacheKey=()=>'print61-'+columns;
 const shadows=new THREE.InstancedMesh(geometry,material,grounded.length);shadows.name='W51 soft contact shadows';
 grounded.forEach((p,i)=>{const d=descriptors.get(p.name),cx=(d.bounds.min.x+d.bounds.max.x)/2*p.scale,cz=(d.bounds.min.z+d.bounds.max.z)/2*p.scale,c=Math.cos(p.angle),s=Math.sin(p.angle),x=p.x+cx*c+cz*s,y=p.y-cx*s+cz*c;
  const ground=track.theme==='underwater'?(p.z<-.5?-1.649:-.019):field.height(p.x,p.y)-.0215;
  object.position.set(x,ground,y);object.rotation.set(0,p.angle,0);object.scale.set(d.size.x*1.5*p.scale,1,d.size.z*1.5*p.scale);object.updateMatrix();shadows.setMatrixAt(i,object.matrix);});
 return{shadows};
}

export function assembleWorldDetail51(track,source,{compact=false}={}){
 const root=new THREE.Group();root.name='W51 populated '+track.theme;source.updateMatrixWorld(true);
 const descriptors=new Map();for(const[name]of WORLD_DETAIL51[track.theme]){
  const model=source.getObjectByName('W51_'+name);if(!model)throw Error('Modello51 mancante '+name);
  // A transformed local AABB exaggerates the lower extent of angled chair
  // legs and frames. Measure actual vertices once or grounding lifts them.
  const bounds=new THREE.Box3().setFromObject(model,true);descriptors.set(name,{model,bounds,size:bounds.getSize(new THREE.Vector3()),category:model.userData.category});
 }
 const placements=planWorldDetail51(track,descriptors,{compact}),buckets=new Map(),object=new THREE.Object3D(),materials=new Set();let triangles=0;
 try{
  for(const p of placements){
   const model=descriptors.get(p.name).model;object.position.set(p.x,p.z,p.y);object.rotation.set(0,p.angle,0);object.scale.copy(unit).multiplyScalar(p.scale);object.updateMatrix();
   model.traverse(o=>{if(!o.isMesh)return;
    if(Array.isArray(o.material))throw Error('Expected Blender material-separated primitive');
    const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(object.matrix);
    // All GLB meshes carry these attributes. Tangent is material-specific, so
    // retaining it preserves the baked wood/cloth normal maps when batching.
    let list=buckets.get(o.material);if(!list)buckets.set(o.material,list=[]);list.push(geometry);materials.add(o.material);
    triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;
   });
  }
  for(const[material,list]of buckets){
   const geometry=mergeGeometries(list,false);if(!geometry)throw Error('Geometrie51 non compatibili: '+material.name);
   for(const g of list)g.dispose();list.length=0;geometry.computeBoundingBox();geometry.computeBoundingSphere();
   for(const t of [material.map,material.normalMap])if(t)t.anisotropy=compact?2:4;
   // The machines of the arcade are switched on: bright, saturated prints glow by themselves.
   if(material.name==='W59_arcade'){material.emissiveMap=material.map;material.emissive.set('#ffffff');material.emissiveIntensity=.42;}
   if(material.transparent){material.depthWrite=false;material.forceSinglePass=true;}
   const mesh=new THREE.Mesh(geometry,material);mesh.name='W51 '+material.name;mesh.castShadow=!compact;mesh.receiveShadow=true;root.add(mesh);
  }
  const usedTextures=new Set();for(const m of materials)for(const t of Object.values(m))if(t?.isTexture)usedTextures.add(t);const unused=new Set();source.traverse(o=>{for(const m of [].concat(o.material??[]))if(!materials.has(m))unused.add(m);});release(source,{materials:false});source.clear();const discardedTextures=new Set(),discardedImages=new Set();for(const m of unused){for(const t of Object.values(m))if(t?.isTexture&&!usedTextures.has(t))discardedTextures.add(t);m.dispose();}for(const t of discardedTextures){if(t.image)discardedImages.add(t.image);t.dispose();}for(const im of discardedImages)im.close?.();
 }catch(error){for(const list of buckets.values())for(const g of list)g.dispose();release(root,{materials:false});release(source);source.clear();root.clear();throw error;}
 const room=addRoomShell51(track,root,placements,materials);if(room)triangles+=12*(4+4+7+1)+2;
 // One draw anchors every prop: its shadow is the real print of the model,
 // dark where it touches the floor and soft where it only comes near.
 const grounded=placements.filter(p=>p.grounded),field=createLandscape(track),{shadows}=footprints61(track,grounded,descriptors,field,object);
 root.add(shadows);triangles+=grounded.length*2;
 root.userData.worldDetail51=true;root.userData.placements=placements;root.userData.triangles=triangles;root.userData.drawCalls=root.children.length;root.userData.compact=compact;
 let disposed=false;
 return {root,placements,triangles,drawCalls:root.children.length,room,update(dt,view){room?.update(view);},destroy(){if(disposed)return;disposed=true;root.removeFromParent();release(root);root.clear();}};
}

export async function createWorldDetail51(track,options={}){
 const loaded=await loadWorldDetail51(track.theme,options);
 try{return assembleWorldDetail51(track,loaded.scene,options);}catch(error){release(loaded.scene);loaded.scene.clear();throw error;}
}
