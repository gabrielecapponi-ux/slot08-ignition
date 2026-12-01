import * as THREE from 'three';
import { THEMES } from '../track/themes.js';
export { THEMES };
function seeded(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
export { skyTexture } from './atmosphere.js';
import { createLandscape } from '../track/landscape.js';
const TERRAIN_PHOTOS={
 grass:{diffuse:new URL('../../assets/terrain/leafy_grass_diff_1k.jpg',import.meta.url).href,normal:new URL('../../assets/terrain/leafy_grass_nor_gl_1k.jpg',import.meta.url).href,tile:1.2},
 sand:{diffuse:new URL('../../assets/terrain/aerial_beach_01_diff_1k.jpg',import.meta.url).href,normal:new URL('../../assets/terrain/aerial_beach_01_nor_gl_1k.jpg',import.meta.url).href,tile:4.5},
};
/** CC0 photographed ground from Poly Haven; provenance in assets/terrain/sources.json.
 * A failed/offline image leaves the lightweight generated fallback usable. */
function photographedGround(terrain,theme,width,depth){
 if(typeof Image==='undefined')return Promise.resolve(false);
 const source=['coast','harbor','canyon','desert'].includes(theme)?TERRAIN_PHOTOS.sand:TERRAIN_PHOTOS.grass;
 const material=terrain.material,loader=new THREE.TextureLoader();let disposed=false;
 material.addEventListener('dispose',()=>{disposed=true;});
 const setup=(texture,color)=>{texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(width/source.tile,depth/source.tile);texture.anisotropy=4;if(color)texture.colorSpace=THREE.SRGBColorSpace;return texture;};
 return Promise.allSettled([loader.loadAsync(source.diffuse),loader.loadAsync(source.normal)]).then(results=>{
  if(disposed){for(const result of results)if(result.status==='fulfilled')result.value.dispose();return false;}
  if(results[0].status!=='fulfilled'){if(results[1].status==='fulfilled')results[1].value.dispose();return false;}
  const fallback=material.map;material.map=setup(results[0].value,true);material.bumpMap=null;
  // Actual albedo already contains grass, earth and sand colours. Preserve only
  // gentle broad-scale light variation instead of multiplying it by green paint.
  const colors=terrain.geometry.attributes.color;
  for(let i=0;i<colors.count;i++){const light=.88+.12*(colors.getX(i)+colors.getY(i)+colors.getZ(i))/3;colors.setXYZ(i,light,light,light);}colors.needsUpdate=true;
  material.color.set(theme==='canyon'?'#e9bb98':theme==='night'?'#cad8e9':'#ffffff');
  if(results[1].status==='fulfilled'){
   material.normalMap=setup(results[1].value,false);material.normalScale.set(.38,.38);
   terrain.userData.ownedTextures=[material.normalMap];
  }
  material.needsUpdate=true;fallback.dispose();terrain.userData.photographedGround=true;return true;
 });
}
/** Small generated fallback, used until the local photographs finish decoding. */
function groundTexture(theme,seed){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d'),random=seeded(611+seed);
 const sandy=['desert','canyon','coast'].includes(theme);ctx.fillStyle=sandy?'#d8ceba':'#ccd0bc';ctx.fillRect(0,0,512,512);
 for(let i=0;i<12500;i++){
  const x=random()*512,y=random()*512,light=random(),size=.5+random()*2;
  ctx.fillStyle=light>.55?'rgba(255,255,239,.21)':'rgba(40,49,30,.17)';ctx.fillRect(x,y,size,sandy?size:size*2.6);
 }
 for(let i=0;i<130;i++){const x=random()*512,y=random()*512,r=2+random()*12;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(65,54,39,.09)');g.addColorStop(1,'rgba(65,54,39,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function waterTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#c8e0e5';ctx.fillRect(0,0,256,256);
 for(let y=0;y<256;y+=3){ctx.strokeStyle='rgba(255,255,255,'+(.04+.05*Math.sin(y*.61))+')';ctx.lineWidth=.8;ctx.beginPath();for(let x=0;x<=256;x+=4){const h=y+Math.sin(x*Math.PI/64+y*.2)*1.1;x?ctx.lineTo(x,h):ctx.moveTo(x,h);}ctx.stroke();}
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
export class MiniatureWorld {
 constructor(track,kit){this.track=track;this.root=new THREE.Group();this.animated=[];this.time=0;this.theme=THEMES[track.theme]??THEMES.forest;this.kit=kit;this.reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const b=track.bounds,random=seeded(808+track.index*113),width=b.maxX-b.minX,depth=b.maxY-b.minY;
  const field=createLandscape(track),cx=(b.maxX+b.minX)/2,cy=(b.maxY+b.minY)/2;
  const coastal=['harbor','coast'].includes(track.theme);
  // One continuous ground surface replaces the raised display plinth. Low
  // frequency ridges rise only beyond the complete road footprint.
  const extent=100,terrainWidth=width+extent,terrainDepth=depth+extent;
  const geometry=new THREE.PlaneGeometry(terrainWidth,terrainDepth,Math.ceil(terrainWidth/.85),Math.ceil(terrainDepth/.85));geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position,colors=[],baseColor=new THREE.Color(this.theme.ground),hillColor=new THREE.Color(this.theme.hill);
  baseColor.offsetHSL(0,.08,.025);hillColor.offsetHSL(0,.04,.015);
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const heightAt=(x,y)=>{
   const d=field.distance(x,y),edge=Math.max(Math.abs(x-cx)-width/2,Math.abs(y-cy)-depth/2);
   if(coastal){const shore=smooth((edge-1.2+Math.sin(x*.25+y*.17)*1.2)/5);return field.height(x,y)*(1-shore)-shore*1.7;}
   const distant=smooth((d-5)/5)*smooth((edge+3)/12);
   const ridge=Math.pow(Math.max(0,.55+Math.sin(x*.075+track.index)*.22+Math.cos(y*.098)*.2+Math.sin(x*.19-y*.12)*.1),1.8);
   return field.height(x,y)+distant*ridge*(track.theme==='alpine'?19:track.theme==='canyon'?13:7);
  };
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)+cx,y=pos.getZ(i)+cy,h=field.distance(x,y)<2?0:heightAt(x,y);pos.setXYZ(i,x,h-.016,y);
   const patch=.5+.25*Math.sin(x*.34+y*.12)+.25*Math.sin(x*.17-y*.29),d=field.distance(x,y);
   const c=baseColor.clone().lerp(hillColor,Math.min(.78,patch*.36+Math.max(0,h)*.035));
   if(track.theme==='alpine'&&h>9)c.lerp(new THREE.Color('#f4fbff'),smooth((h-9)/5));
   if(coastal)c.lerp(new THREE.Color('#ddc991'),smooth((d-3)/4)*.45);
   const grain=.96+Math.sin(x*3.9+y*2.8)*.035;c.multiplyScalar(grain);colors.push(c.r,c.g,c.b);
  }
  const texture=groundTexture(track.theme,track.index);texture.repeat.set(terrainWidth/3,terrainDepth/3);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const terrain=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,map:texture,bumpMap:texture,bumpScale:.018,roughness:.94}));
  terrain.name='Continuous landscape';terrain.userData.ownTexture=true;terrain.receiveShadow=true;this.root.add(terrain);this.terrainReady=photographedGround(terrain,track.theme,terrainWidth,terrainDepth);
  const points=field.samples,distance=field.distance;
  const groups=new Map();const add=(name,p)=>{const key=name.startsWith('ANIM_')?name:'PROP_'+name;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);};
  // Clusters keep buildings and trees clear of both decks of every crossing.
  const scenery={forest:['pine','oak','pine','boulder','fern','pine','oak','cabin'],alpine:['pine','boulder','pine','boulder','cabin'],harbor:['warehouse','crate','lighthouse','palm','bench','streetlamp'],coast:['palm','palm','boulder','cabin','flower','lighthouse'],canyon:['cactus','boulder','boulder','cactus'],desert:['cactus','boulder','cactus','boulder'],night:['warehouse','pine','crate','streetlamp','pine']}[track.theme]??['pine','boulder'];
  const occupied=[];let made=0;
  for(let attempt=0;attempt<2200&&made<Math.min(180,65+track.length*.55);attempt++){
   const x=b.minX-1.5+random()*(width+3),y=b.minY-1.5+random()*(depth+3),d=distance(x,y);if(d<1.15||d>7)continue;
   const type=scenery[Math.floor(random()*scenery.length)],scale=type==='fern'?.22+random()*.16:type==='flower'?.18+random()*.15:type==='boulder'?.4+random()*.8:.75+random()*.7;
   const size=(kit?.footprint('PROP_'+type)??.7)*scale;
   if(d<size+.6||occupied.some(p=>Math.hypot(p.x-x,p.y-y)<p.size+size+.12))continue;
   occupied.push({x,y,size});
   add(type==='bird'?'ANIM_bird':type,{x,y,z:field.height(x,y),scale,angle:random()*Math.PI*2});made++;
  }
  const o=new THREE.Object3D();
  // Open water meets a sloping, irregular shore; no rectangular display edges.
  if(coastal){
   const waterMap=waterTexture();waterMap.repeat.set(70,70);
   const water=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:this.theme.water,map:waterMap,bumpMap:waterMap,bumpScale:.035,roughness:.22,metalness:.15}));
   water.rotation.x=-Math.PI/2;water.position.set(cx,-.50,cy);water.userData.ownTexture=true;water.receiveShadow=true;this.root.add(water);this.waterMap=waterMap;
   if(kit)for(let i=0;i<3;i++)add('sailboat',{x:b.maxX+9+i*2.5,y:cy-3+i*3,z:-.48,angle:i*.7,scale:1.3});
  }
  // Deliberate roadside details: trees, wildlife and lamps are kept clear of every road deck.
  for(let s=2;s<track.length;s+=3.8){const p=track.sample(s),side=s%7<3.5?-1:1,x=p.x+p.nx*side*1.2,y=p.y+p.ny*side*1.2;
   if(distance(x,y)<1.05||occupied.some(q=>Math.hypot(q.x-x,q.y-y)<q.size+.25))continue;
   const type=['night','harbor'].includes(track.theme)?'streetlamp':track.theme==='forest'?(s%8<4?'fern':'mushroom'):track.theme==='alpine'?'boulder':track.theme==='desert'?'boulder':'flower';
   add(type,{x,y,z:field.height(x,y),angle:-Math.atan2(p.ty,p.tx),scale:type==='fern'?.28:type==='mushroom'?.18:.65});
  }
  // Fine instanced grass blades break the flat roadside silhouette without
  // adding a draw call per plant or casting thousands of small shadows.
  if(['forest','alpine','coast'].includes(track.theme)){
   const blades=[];
   for(let j=0;j<3;j++){const angle=j*Math.PI/3,dx=Math.cos(angle)*.003,dz=Math.sin(angle)*.003;blades.push(-dx,0,-dz,dx,0,dz,dx*2,.035+j*.007,dz*2);}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));geo.computeVertexNormals();
   const placements=[];
   for(let i=0;i<7000&&placements.length<1600;i++){const x=b.minX+random()*width,y=b.minY+random()*depth,d=distance(x,y);if(d<.85||d>2.8)continue;if(Math.sin(x*.9+y*.7)+Math.cos(y*1.4)<-.35)continue;placements.push({x,y});}
   const grass=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:track.theme==='alpine'?'#96b36a':'#819a40',roughness:.95,side:THREE.DoubleSide}),placements.length);
   placements.forEach((p,i)=>{o.position.set(p.x,distance(p.x,p.y)<2?-.01:field.height(p.x,p.y)-.01,p.y);o.rotation.set(0,random()*Math.PI,0);o.scale.setScalar(.55+random()*.6);o.updateMatrix();grass.setMatrixAt(i,o.matrix);grass.setColorAt(i,new THREE.Color().setHSL(.18+random()*.065,.25+random()*.18,.52+random()*.18));});
   grass.receiveShadow=true;this.root.add(grass);
  }
  // Portals are editable Blender models; the curved roof is swept along the same slot path.
  for(const tunnel of track.tunnels){for(const s of [tunnel.start,tunnel.end]){const p=track.sample(s);add('tunnel_portal',{x:p.x,y:p.y,z:p.z+.075,angle:-Math.atan2(p.ty,p.tx)});}}
  if(kit){for(const [name,list]of groups)kit.instance(name,list,this.root);
   const wind=groups.get('PROP_windmill')??[];for(const p of wind.slice(0,4)){const rotor=kit.clone('ANIM_rotor');rotor.position.set(p.x-Math.sin(p.angle)*.19*p.scale,(p.z??0)+p.scale*1.45,p.y-Math.cos(p.angle)*.19*p.scale);rotor.rotation.order='YXZ';rotor.rotation.y=p.angle;rotor.scale.setScalar(p.scale);this.root.add(rotor);this.animated.push({root:rotor,type:'rotor'});}
   const near=points[Math.floor(points.length*.16)];
   for(let i=0;i<3;i++){const bird=kit.clone('ANIM_bird');bird.scale.setScalar(.5);this.root.add(bird);this.animated.push({root:bird,type:'bird',x:near.x,y:near.y,phase:i*2.1});}
  }
  this.roofs=new THREE.Group();this.root.add(this.roofs);this.roofMat=new THREE.MeshStandardMaterial({color:track.theme==='night'?'#364968':this.theme.hill,roughness:.78,side:THREE.DoubleSide,transparent:true,opacity:1});
  const lamps=[];
  for(const tunnel of track.tunnels){const v=[],indices=[],n=Math.ceil((tunnel.end-tunnel.start)/.18),steps=16;
   for(let i=0;i<=n;i++){const p=track.sample(tunnel.start+(tunnel.end-tunnel.start)*i/n);for(let j=0;j<=steps;j++){const a=j/steps*Math.PI,d=Math.cos(a)*.65;v.push(p.x+p.nx*d,p.z+.59+Math.sin(a)*.65,p.y+p.ny*d);if(i<n&&j<steps){const k=i*(steps+1)+j;indices.push(k,k+1,k+steps+1,k+1,k+steps+2,k+steps+1);}}if(i%8===0)lamps.push(p);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();const roof=new THREE.Mesh(g,this.roofMat);roof.castShadow=true;roof.receiveShadow=true;this.roofs.add(roof);
   const shellV=[],shellI=[];for(let i=0;i<=n;i++){const p=track.sample(tunnel.start+(tunnel.end-tunnel.start)*i/n),radius=.72+.35*Math.sin(Math.PI*i/n);for(let j=0;j<=steps;j++){const a=j/steps*Math.PI,d=Math.cos(a)*radius;shellV.push(p.x+p.nx*d,p.z+.59+Math.sin(a)*radius,p.y+p.ny*d);if(i<n&&j<steps){const k=i*(steps+1)+j;shellI.push(k,k+1,k+steps+1,k+1,k+steps+2,k+steps+1);}}}
   const shellGeo=new THREE.BufferGeometry();shellGeo.setAttribute('position',new THREE.Float32BufferAttribute(shellV,3));shellGeo.setIndex(shellI);shellGeo.computeVertexNormals();const shell=new THREE.Mesh(shellGeo,this.roofMat);shell.castShadow=true;shell.receiveShadow=true;this.roofs.add(shell);
   for(const side of [-1,1]){const sideV=[];for(let i=0;i<=n;i++){const p=track.sample(tunnel.start+(tunnel.end-tunnel.start)*i/n);for(const z of [.07,.59])sideV.push(p.x+p.nx*side*.65,p.z+z,p.y+p.ny*side*.65);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sideV,3));const idx=[];for(let i=0;i<n;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}g.setIndex(idx);g.computeVertexNormals();this.root.add(new THREE.Mesh(g,this.roofMat));}
  }
  const light=new THREE.InstancedMesh(new THREE.BoxGeometry(.065,.012,.38),new THREE.MeshStandardMaterial({color:'#d7ffff',emissive:'#8be1e7',emissiveIntensity:1.5}),lamps.length);lamps.forEach((p,i)=>{o.position.set(p.x,p.z+1.16,p.y);o.scale.set(1,1,1);o.rotation.set(0,-Math.atan2(p.ty,p.tx),0);o.updateMatrix();light.setMatrixAt(i,o.matrix);});this.root.add(light);
 }
 update(dt,mode,active){if(active&&!this.reduced.matches)this.time+=dt;const t=this.time;if(this.waterMap){this.waterMap.offset.set(t*.003,t*.0015);}this.roofMat.opacity=['top','iso'].includes(mode)?.24:1;this.roofMat.depthWrite=this.roofMat.opacity===1;
  for(const a of this.animated){if(a.type==='rotor')a.root.rotation.z=t*.65;else if(a.type==='animal'){a.root.position.set(a.x+Math.sin(t*.7+a.phase)*.13,(a.z??0)+Math.abs(Math.sin(t*2+a.phase))*.012,a.y);}else{const r=1.4+a.phase*.22;a.root.position.set(a.x+Math.cos(t*.22+a.phase)*r,2.5+Math.sin(t+a.phase)*.15,a.y+Math.sin(t*.22+a.phase)*r);a.root.rotation.set(0,-t*.22-a.phase+Math.PI/2,.12*Math.sin(t*3+a.phase));}}
 }
}
