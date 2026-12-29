import {realGround,softGlint63} from './real55.js';
import {realScatter} from './scatter55.js';
import {photoWorld56,shelterFinish56} from './shelter56.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {parseCompressedKit} from './asset-kit.js';
import {createLandscape} from '../track/landscape.js';
import {portalVertices,portalTriangles} from './portal-mesh.js';
import {addPlaygroundLandmarks} from './playground-landmarks.js';
import {createWorldDetail51} from './world-detail51.js';
import {createLiving59} from './living59.js';
import {createWalkers61} from './walkers61.js';
import {dissolveAtHorizon,worldLook} from './world-look53.js';

export const PLAYGROUND_WORLDS=Object.freeze(['playroom','garden','seaside','orbital','underwater','arcade','paddock','galleon']);
export const isPlaygroundWorld=theme=>PLAYGROUND_WORLDS.includes(theme);
const palettes={playroom:['teddy','train','books','robot','blocks'],garden:['planter','watering_can','garden_bench','flowers'],seaside:['seashell','lifebuoy','driftwood','rowboat'],orbital:['rover','solar_array','habitat','dish'],underwater:['amphora','coral_fan','brain_coral','kelp','fish'],arcade:[],paddock:[],galleon:['seashell','lifebuoy','driftwood','rowboat']};
const asset=name=>new URL('../../assets/environments45/'+name,import.meta.url).href;
const seeded=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function freeTree(root,{materials=true}={}){const geos=new Set(),mats=new Set(),textures=new Set();root?.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material??[]))mats.add(m);if(o.isInstancedMesh)o.dispose();});geos.forEach(g=>g.dispose());if(materials){for(const m of mats){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}textures.forEach(t=>t.dispose());}}
export async function loadPlaygroundProps(compact=false){
 if(compact&&typeof DecompressionStream!=='undefined'){
  try{const response=await fetch(asset('props.glb.gz'));if(!response.ok)throw Error('Scenografia non disponibile');return await parseCompressedKit(await response.arrayBuffer());}catch{}
 }
 return new GLTFLoader().loadAsync(asset('props.glb'));
}
// A sparse perimeter continues the exact metric UVs and height field of the
// central32×32 mesh. No photo nadir can show around the track in overview views.
export function playgroundApron(track,material,height){
 const b=track.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minY+b.maxY)/2,w=b.maxX-b.minX+22,d=b.maxY-b.minY+22,steps=32,count=steps*4,positions=[],uv=[],indices=[],rings=[0,8,32,128,512];
 for(const margin of rings)for(let side=0;side<4;side++)for(let j=0;j<steps;j++){
  const t=j/steps,hw=w/2+margin,hd=d/2+margin;
  const x=cx+[-hw+2*hw*t,hw,hw-2*hw*t,-hw][side],z=cz+[-hd,-hd+2*hd*t,hd,hd-2*hd*t][side];
  positions.push(x,track.theme==='underwater'?-1.65:height(x,z)-.025,z);uv.push((x-cx)/w+.5,.5-(z-cz)/d);
 }
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<count;i++){const a=ring*count+i,b=ring*count+(i+1)%count,c=a+count,d=b+count;indices.push(a,b,c,b,d,c);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
 const mesh=new THREE.Mesh(geometry,material);mesh.name='E45 continuous ground perimeter';mesh.receiveShadow=true;return mesh;
}
function beachMaterial(material,track){
 const cx=(track.bounds.minX+track.bounds.maxX)/2,shore=track.shorelineY??track.bounds.maxY+16;
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 coastlinePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoastlinePosition=position.xz;');
  shader.fragmentShader='varying vec2 coastlinePosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float shore=${shore.toFixed(5)}+2.0*sin((coastlinePosition.x-${cx.toFixed(5)})*.10)+.7*sin((coastlinePosition.x-${cx.toFixed(5)})*.37);
   if(coastlinePosition.y>shore)discard;`);
 };
 material.customProgramCacheKey=()=> 'playground45-shore-v1-'+cx+'-'+shore;
}
function islandMaterial(material,track){
 const b=track.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minY+b.maxY)/2,rx=(b.maxX-b.minX)/2+7,rz=(b.maxY-b.minY)/2+7;
 material.onBeforeCompile=shader=>{shader.vertexShader='varying vec2 islandPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nislandPoint=position.xz;');shader.fragmentShader='varying vec2 islandPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float shore=length((islandPoint-vec2(${cx.toFixed(5)},${cz.toFixed(5)}))/vec2(${rx.toFixed(5)},${rz.toFixed(5)}));
 shore+=.025*sin(islandPoint.x*.37)*cos(islandPoint.y*.46);
 if(shore>1.)discard;diffuseColor.rgb*=1.-.23*smoothstep(.88,1.,shore);`);};
 material.customProgramCacheKey=()=> 'island49-'+cx+'-'+cz+'-'+rx+'-'+rz;
}
function covers(track,root){
 const theme=track.theme,e=track.extraWidth??0,roofs=new THREE.Group();roofs.name='E45 real track shelters';root.add(roofs);
 const transparent=['garden','underwater','seaside'].includes(theme),color={playroom:'#a98762',garden:'#a1c4ba',seaside:'#c9cebf',orbital:'#b2bec6',underwater:'#91c8d3',arcade:'#262441',paddock:'#bac5c9',galleon:'#766047'}[theme];
 const real=photoWorld56(theme)?shelterFinish56(theme):null,tile=real?.tile??1;
 const shell=real?.shell??new THREE.MeshStandardMaterial({name:'E45 '+theme+' shelter',color,roughness:transparent?.14:.74,metalness:theme==='orbital'?.52:0,transparent,opacity:theme==='seaside'?.09:transparent?.16:1,depthWrite:!transparent,side:THREE.DoubleSide,forceSinglePass:true});
 const ribs=[],lamps=[];
 for(const t of track.tunnels??[]){
  const n=Math.max(2,Math.ceil((t.end-t.start)/.24)),steps=14,v=[],ix=[],uv=[],spring=(.59)/tile;
  for(let i=0;i<=n;i++){
   const p=track.sample(t.start+(t.end-t.start)*i/n);
   for(let j=0;j<=steps;j++){const a=j*Math.PI/steps,d=Math.cos(a)*(.65+e);v.push(p.x+p.nx*d,p.z+.59+Math.sin(a)*.65,p.y+p.ny*d);uv.push((t.end-t.start)*i/n/tile,spring+(j<=steps/2?j:steps-j)*Math.PI/steps*(.65+e*.5)/tile);if(i<n&&j<steps){const k=i*(steps+1)+j;ix.push(k,k+1,k+steps+1,k+1,k+steps+2,k+steps+1);}}
   if(i%3===0)ribs.push(p);if(i%8===0)lamps.push(p);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const mesh=new THREE.Mesh(g,shell);mesh.name='E45 physical tunnel vault';mesh.castShadow=!transparent;mesh.receiveShadow=true;roofs.add(mesh);
  // Side walls meet the same .59 m spring line used by physics and camera.
  for(const side of [-1,1]){
   const sideV=[],sideI=[],sideUV=[];for(let i=0;i<=n;i++){const p=track.sample(t.start+(t.end-t.start)*i/n),d=side*(.65+e);sideV.push(p.x+p.nx*d,p.z+(t.kind==='glass-tube'?-.32:-.045),p.y+p.ny*d,p.x+p.nx*d,p.z+.59,p.y+p.ny*d);const u=(t.end-t.start)*i/n/tile;sideUV.push(u,0,u,spring);if(i<n){const k=i*2;sideI.push(k,k+1,k+2,k+1,k+3,k+2);}}
   const wall=new THREE.BufferGeometry();wall.setAttribute('position',new THREE.Float32BufferAttribute(sideV,3));wall.setAttribute('uv',new THREE.Float32BufferAttribute(sideUV,2));wall.setIndex(sideI);wall.computeVertexNormals();roofs.add(new THREE.Mesh(wall,shell));
  }
  if(t.kind==='glass-tube'){
   const v=[],ix=[];for(let i=0;i<=n;i++){const p=track.sample(t.start+(t.end-t.start)*i/n);for(const side of [-1,1])v.push(p.x+p.nx*side*(.65+e),p.z-.32,p.y+p.ny*side*(.65+e));if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const floor=new THREE.Mesh(g,shell);floor.name='E49 sealed tube floor';roofs.add(floor);
  }
 }
 if(!ribs.length){shell.dispose();real?.ribs?.dispose();return roofs;}
 if(real&&!real.ribs)return roofs;
 const ribGeo=new THREE.BufferGeometry();ribGeo.setAttribute('position',new THREE.Float32BufferAttribute(portalVertices,3));ribGeo.setIndex(portalTriangles);ribGeo.computeVertexNormals();
 const ribMat=real?.ribs??new THREE.MeshStandardMaterial({color:theme==='playroom'?'#d85c3f':'#a7b3b7',metalness:theme==='playroom'?0:.55,roughness:.48});
 const inst=new THREE.InstancedMesh(ribGeo,ribMat,ribs.length),o=new THREE.Object3D();inst.name='E45 shelter structural ribs';
 ribs.forEach((p,i)=>{o.position.set(p.x,p.z-.017,p.y);o.rotation.set(0,-Math.atan2(p.ny,p.nx),0);o.scale.set((.65+e)/.65,1,1);o.updateMatrix();inst.setMatrixAt(i,o.matrix);});roofs.add(inst);
 if(real)return roofs;
 const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.012,.20),new THREE.MeshBasicMaterial({color:theme==='playroom'?'#ffe9b5':'#d7f0eb'}),lamps.length);lights.name='E45 shelter lamps';
 lamps.forEach((p,i)=>{o.position.set(p.x,p.z+1.17,p.y);o.scale.set(1,1,1);o.rotation.set(0,-Math.atan2(p.ty,p.tx),0);o.updateMatrix();lights.setMatrixAt(i,o.matrix);});roofs.add(lights);return roofs;
}
function addTidalWater(track,root,source,cx,w){
 const level=track.seaLevel,shore=track.shorelineY,far=track.bounds.maxY+13,step=.38,cols=Math.ceil((w+22)/step),rows=Math.ceil((far-shore)/step),samples=[];
 for(const tunnel of track.tunnels)for(let s=tunnel.start;s<=tunnel.end;s+=.2){const p=track.sample(s);if(p.z+1.24>level-.06)samples.push(p);}
 const positions=[],indices=[],uv=[];
 // Openings are outside the glass envelope only while its roof emerges from the
 // water. Fully submerged portions have a continuous water surface above them.
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const x0=cx-(w+22)/2+x*(w+22)/cols,y0=shore+y*(far-shore)/rows,x1=x0+(w+22)/cols,y1=y0+(far-shore)/rows;
  if(samples.some(p=>Math.hypot(p.x-(x0+x1)/2,p.y-(y0+y1)/2)<.65+(track.extraWidth??0)+.33))continue;
  const k=positions.length/3;positions.push(x0,level,y0,x0,level,y1,x1,level,y0,x1,level,y1);uv.push(x0/3,y0/3,x0/3,y1/3,x1/3,y0/3,x1/3,y1/3);indices.push(k,k+1,k+2,k+1,k+3,k+2);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const material=source.clone();material.transparent=true;material.opacity=.69;material.depthWrite=false;material.side=THREE.DoubleSide;material.forceSinglePass=true;
 material.onBeforeCompile=shader=>{shader.vertexShader='varying float tideZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntideZ=position.z;');shader.fragmentShader='varying float tideZ;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(${(far-5).toFixed(4)},${far.toFixed(4)},tideZ));\n#include <opaque_fragment>`);};material.customProgramCacheKey=()=> 'tidal49-'+far;
 // Reuse the owned normal texture but correct its metric tiling for this patch.
 const map=source.normalMap.clone();map.repeat.set(1,1);material.normalMap=map;
 const mesh=new THREE.Mesh(geo,material);mesh.name='E49 tide over sealed glass tubes';mesh.userData.seaLevel=level;root.add(mesh);
}
export function assemblePlaygroundWorld(track,source,groundMap,{compact=false,detailed=false}={}){
 if(!isPlaygroundWorld(track.theme))throw Error('Ambiente sconosciuto: '+track.theme);
 const root=new THREE.Group();root.name='Playground45 '+track.theme;const random=seeded(4508+(track.index??0)*113),b=track.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minY+b.maxY)/2,w=b.maxX-b.minX,d=b.maxY-b.minY,field=createLandscape(track),e=track.extraWidth??0;
 const marine=track.theme==='underwater',radius=Math.hypot(w/2,d/2)+2.4;
 const groundHeight=field.height;
 const groundGeo=new THREE.PlaneGeometry(w+22,d+22,32,32);groundGeo.rotateX(-Math.PI/2);const pos=groundGeo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i)+cx,y=pos.getZ(i)+cz;pos.setXYZ(i,x,marine?-1.65:groundHeight(x,y)-.025,y);}groundGeo.computeVertexNormals();
 groundMap.colorSpace=THREE.SRGBColorSpace;groundMap.wrapS=groundMap.wrapT=THREE.RepeatWrapping;const tile=track.theme==='playroom'?2:3;groundMap.repeat.set((w+22)/tile,(d+22)/tile);groundMap.anisotropy=4;
 const groundMat=new THREE.MeshStandardMaterial({map:groundMap,bumpMap:groundMap,bumpScale:track.theme==='playroom'?.0015:.009,roughness:track.theme==='playroom'?.6:.95});
 const ground=new THREE.Mesh(groundGeo,groundMat);ground.name='E45 detailed ground';ground.receiveShadow=true;root.add(ground);
 if(track.theme==='seaside')beachMaterial(groundMat,track);
 if(track.theme==='galleon')islandMaterial(groundMat,track);
 if(track.theme==='arcade'){groundMat.color.set('#536281');groundMat.roughness=.38;groundMat.bumpScale=.001;}
 if(track.theme==='paddock'){groundMat.color.set('#777c7d');groundMat.bumpScale=.002;}
 const look=worldLook(track.theme);if(look)groundMat.color.setRGB(...look.floor);if(look?.floorRoughness){groundMat.roughness=look.floorRoughness;realGround(groundMat,track.theme,w+22,d+22);}
 if(track.theme==='arcade'&&!look?.floorRoughness){groundMat.roughness=.22;groundMat.metalness=.25;}
 if(track.theme==='underwater'&&!look?.floorRoughness)groundMat.roughness=.8;
 if(groundMat.roughness<.75)softGlint63(groundMat,.20);
 // The perimeter owns its finish: only the distant floor becomes transparent.
 const apronMat=groundMat.clone();apronMat.onBeforeCompile=groundMat.onBeforeCompile;apronMat.customProgramCacheKey=groundMat.customProgramCacheKey;
 root.add(playgroundApron(track,dissolveAtHorizon(apronMat,track),groundHeight));
 if(look?.floorRoughness)root.add(realScatter(track,{compact}));
 if(marine){
  const deck=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.14,48),new THREE.MeshStandardMaterial({color:'#b4cfd0',metalness:.12,roughness:.42}));deck.position.set(cx,-.09,cz);deck.name='E45 dry observatory foundation';if(look?.floorRoughness){deck.material.color.setRGB(...look.floor);deck.material.metalness=0;realGround(deck.material,track.theme,radius*2,radius*2);}deck.receiveShadow=true;root.add(deck);
  const glass=new THREE.Mesh(new THREE.SphereGeometry(radius,32,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#aad9df',metalness:.04,roughness:.12,transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(cx,0,cz);glass.name='E45 continuous dry acrylic observatory';root.add(glass);
  const frameGeo=new THREE.TorusGeometry(radius,.028,5,48,Math.PI),frameMat=new THREE.MeshStandardMaterial({color:'#c6d6d3',metalness:.65,roughness:.3});
  for(let i=0;i<6;i++){const frame=new THREE.Mesh(frameGeo,frameMat);frame.position.set(cx,0,cz);frame.rotation.y=i*Math.PI/6;frame.name='E45 observatory pressure rib';root.add(frame);}
 }
 if(track.theme==='seaside'||track.theme==='galleon'){
  const pixels=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=x*Math.PI/16,v=y*Math.PI/16;pixels.set([128+Math.round(20*Math.sin(u)+9*Math.cos(v*2)),128+Math.round(17*Math.cos(v)+7*Math.sin(u*2)),252,255],(y*64+x)*4);}
  const normalMap=new THREE.DataTexture(pixels,64,64);normalMap.wrapS=normalMap.wrapT=THREE.RepeatWrapping;normalMap.magFilter=THREE.LinearFilter;normalMap.minFilter=THREE.LinearMipmapLinearFilter;normalMap.generateMipmaps=true;normalMap.repeat.set((w+1046)/3,1024/3);normalMap.needsUpdate=true;
  const water=new THREE.Mesh(new THREE.PlaneGeometry(w+1046,1024),new THREE.MeshStandardMaterial({color:track.seaLevel!==undefined?'#2b98b4':'#2fb4cb',metalness:.15,roughness:.27,normalMap,normalScale:new THREE.Vector2(.16,.16)}));water.rotation.x=-Math.PI/2;water.position.set(cx,track.seaLevel??-.38,b.maxY+12.9+512);water.name='E45 sea beyond dry beach';if(track.theme==='galleon'){water.position.set(cx,-.22,cz);water.name='E49 lagoon around island';}root.add(water);
  if(track.seaLevel!==undefined)addTidalWater(track,root,water.material,cx,w);
  dissolveAtHorizon(water.material,track,{near:24,far:84,key:'water'});

 }
 const placements=[],byName=new Map(),templates=new Map(),sizes=new Map();source.updateMatrixWorld(true);
 for(const name of (detailed?[]:palettes[track.theme])){const model=source.getObjectByName('E45_'+name);if(!model)throw Error('Oggetto Blender mancante '+name);templates.set(name,model);sizes.set(name,new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()));}
 const max=!detailed&&palettes[track.theme].length?(compact?18:30):0;
 for(let attempt=0;attempt<1100&&placements.length<max;attempt++){
  const name=palettes[track.theme][placements.length%palettes[track.theme].length],model=templates.get(name),size=sizes.get(name);
  const scale=(name==='habitat'?1.25:name==='garden_bench'?1.2:name==='rowboat'?1.05:1)*(compact?.75+random()*.35:.8+random()*.55),footprint=Math.max(size.x,size.z)*scale*.55;
  let x,y;const tank=marine&&placements.length<3;
  if(marine&&!tank){const a=random()*Math.PI*2,r=radius+1+random()*4;x=cx+Math.cos(a)*r;y=cz+Math.sin(a)*r;}
  else if(attempt<max*12){
   // Start/curve anchors are attempted before background infill, so the first
   // chase frame already identifies the world and long laps retain near props.
   const fraction=placements.length<3?[.025,.14,.27][placements.length]:placements.length/max;
   const p=track.sample((fraction*track.length+Math.floor(attempt/max)*.37)%track.length),side=placements.length%2?-1:1,offset=(1.34+e+footprint+random()*.55)*side;x=p.x+p.nx*offset;y=p.y+p.ny*offset;
  }else{x=b.minX-3+random()*(w+6);y=b.minY-3+random()*(d+6);}
  if(field.distance(x,y)<1.12+e+footprint||placements.some(p=>Math.hypot(p.x-x,p.y-y)<p.footprint+footprint+.15))continue;
  const p={name,x,y,z:marine&&!tank?-1.55:groundHeight(x,y),scale,angle:random()*Math.PI*2,footprint,tank,height:size.y*scale+.16};if(name==='fish')p.z=.7+random()*1.8;
  placements.push(p);if(!byName.has(name))byName.set(name,[]);byName.get(name).push(p);
 }
 const animated=[],object=new THREE.Object3D(),materials=new Set();let triangles=0;
 const shadowSites=placements.filter(p=>p.name!=='fish'),shadowPixels=new Uint8Array(32*32*4);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),a=Math.max(0,1-r*r)**2;shadowPixels.set([255,255,255,Math.round(a*65)],(y*32+x)*4);}
 const shadowMap=new THREE.DataTexture(shadowPixels,32,32);shadowMap.minFilter=shadowMap.magFilter=THREE.LinearFilter;shadowMap.needsUpdate=true;
 const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:shadowMap,color:'#18262b',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),shadowSites.length);shadows.name='E45 soft contact shadows';
 shadowSites.forEach((p,i)=>{const groundY=marine?(p.tank?-.019:-1.649):groundHeight(p.x,p.y)-.024;object.position.set(p.x,groundY,p.y);object.rotation.set(0,p.angle,0);object.scale.set(p.footprint*2.35,1,p.footprint*1.95);object.updateMatrix();shadows.setMatrixAt(i,object.matrix);});root.add(shadows);
 const tanks=placements.filter(p=>p.tank);
 if(tanks.length){
  const glass=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,24),new THREE.MeshStandardMaterial({color:'#69bfc8',roughness:.13,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide}),tanks.length);glass.name='E45 sealed aquarium display tanks';
  const bases=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,.04,24),new THREE.MeshStandardMaterial({color:'#c7d4d0',metalness:.25,roughness:.38}),tanks.length);bases.name='E45 dry aquarium display bases';
  tanks.forEach((p,i)=>{object.position.set(p.x,p.z+p.height/2,p.y);object.rotation.set(0,0,0);object.scale.set(p.footprint+.08,p.height,p.footprint+.08);object.updateMatrix();glass.setMatrixAt(i,object.matrix);object.position.y=p.z+.005;object.scale.y=1;object.updateMatrix();bases.setMatrixAt(i,object.matrix);});root.add(glass,bases);
 }

 for(const [name,list] of byName){
  templates.get(name).traverse(mesh=>{if(!mesh.isMesh)return;
   const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);const inst=new THREE.InstancedMesh(geometry,mesh.material,list.length);inst.name='E45 '+name+' instances';inst.castShadow=!compact;inst.receiveShadow=true;
   list.forEach((p,i)=>{object.position.set(p.x,p.z,p.y);object.rotation.set(0,p.angle,0);object.scale.setScalar(p.scale);object.updateMatrix();inst.setMatrixAt(i,object.matrix);});root.add(inst);materials.add(mesh.material);triangles+=(geometry.index?.count??geometry.attributes.position.count)/3*list.length;if(name==='fish')animated.push({mesh:inst,list});
  });
 }
 // Geometry has been baked into owned instance buffers; only finish materials
 // transfer ownership. Unused source buffers/materials must not remain resident.
 const originalMaterials=new Set();source.traverse(o=>{for(const m of [].concat(o.material??[]))originalMaterials.add(m);});freeTree(source,{materials:false});source.clear();templates.clear();byName.clear();for(const m of originalMaterials)if(!materials.has(m))m.dispose();
 const roofs=covers(track,root);addPlaygroundLandmarks(track,root,{detailed});root.userData.playground45=true;root.userData.placements=placements;root.userData.propTriangles=triangles;root.userData.compact=compact;
 let time=0,disposed=false;const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 return {root,roofs,groundHeight,update(dt,view,running){roofs.visible=!['top','iso'].includes(view);if(!running||reduced||disposed)return;time+=Math.min(.1,dt);for(const {mesh,list}of animated){list.forEach((p,i)=>{object.position.set(p.x+Math.sin(time*.23+i)*.22,p.z+Math.sin(time*.48+i)*.06,p.y);object.rotation.set(0,p.angle+Math.cos(time*.23+i)*.08,0);object.scale.setScalar(p.scale);object.updateMatrix();mesh.setMatrixAt(i,object.matrix);});mesh.instanceMatrix.needsUpdate=true;}},destroy(){if(disposed)return;disposed=true;freeTree(root);root.clear();}};
}
export async function createPlaygroundWorld(track,{compact=false,onProgress=()=>{}}={}){
 let loaded=0;onProgress({loaded,total:4,detail:'Scenografia '+track.theme});
 const jobs=[createWorldDetail51(track,{compact}),new THREE.TextureLoader().loadAsync(asset('ground-'+({arcade:'orbital',paddock:'orbital',galleon:'seaside'}[track.theme]??track.theme)+'.webp'))].map((p,i)=>p.then(value=>{onProgress({loaded:++loaded,total:4,detail:i?'Superficie ambiente':'Oggetti Blender51'});return value;}));
 // Animals join behind the loader, so nothing is compiled in the middle of a race.
 const [detail,texture,...alive]=await Promise.allSettled([...jobs,createLiving59(track,{compact}),createWalkers61(track,{compact})]),herds=alive.map(a=>a.value).filter(Boolean);
 if(detail.status==='rejected'||texture.status==='rejected'){if(detail.status==='fulfilled')detail.value.destroy();if(texture.status==='fulfilled')texture.value.dispose();for(const h of herds)h.destroy();throw(detail.status==='rejected'?detail.reason:texture.reason);}
 let world;try{world=assemblePlaygroundWorld(track,new THREE.Group(),texture.value,{compact,detailed:true});onProgress({loaded:3,total:4,detail:'Terreno e strutture'});world.root.add(detail.value.root);for(const h of herds)world.root.add(h.root);}catch(error){detail.value.destroy();for(const h of herds)h.destroy();texture.value.dispose();throw error;}
 const destroy=world.destroy,update=world.update;world.update=(dt,view,running,inTunnel)=>{detail.value.update(dt,view);for(const h of herds)h.update(dt,running);update(dt,view,running,inTunnel);};world.living=herds;world.destroy=()=>{for(const h of herds)h.destroy();detail.value.destroy();destroy();};world.detail51=detail.value;
 onProgress({loaded:4,total:4,detail:'Ambiente popolato pronto'});return world;
}
