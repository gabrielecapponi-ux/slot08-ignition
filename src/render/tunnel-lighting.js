import * as THREE from 'three';
import {mod,smootherstep,clamp} from '../core/math.js';
import {trackPoint} from './safety-rail.js';

// The outside weather is never altered by the listener's location. Only surfaces
// physically under a roof receive this bounded, baked approximation to shelter.
export function tunnelCover(track,distance){
 const s=mod(distance,track.length),t=track.tunnelAt?.(distance);
 if(!t)return 0;
 const inset=Math.min(s-t.start,t.end-s);
 return inset<1e-9?0:smootherstep(clamp(inset/.70,0,1));
}

const tunnelVolumes=new WeakMap();
// Match the .18 m sweep and inner arch in MiniatureWorld. This cached polyline
// approximation is used only for free crash bodies, whose race distance freezes.
// A small ceiling margin stays below the roof's faceted surface between ribs.
export function tunnelCoverAt(track,point){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.z))return 0;
 let volumes=tunnelVolumes.get(track);
 if(!volumes){
  const radius=.65+(track.extraWidth??0);
  volumes=(track.tunnels??[]).map(t=>{
   const steps=Math.max(1,Math.ceil((t.end-t.start)/.18)),samples=[];
   const box={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity,minZ:Infinity,maxZ:-Infinity};
   for(let i=0;i<=steps;i++){
    const s=t.start+(t.end-t.start)*i/steps,p=track.sample(s);samples.push({x:p.x,y:p.y,z:p.z,s});
    box.minX=Math.min(box.minX,p.x-radius);box.maxX=Math.max(box.maxX,p.x+radius);
    box.minY=Math.min(box.minY,p.y-radius);box.maxY=Math.max(box.maxY,p.y+radius);
    box.minZ=Math.min(box.minZ,p.z-.08);box.maxZ=Math.max(box.maxZ,p.z+1.24);
   }
   return{...t,radius,samples,box};
  });
  tunnelVolumes.set(track,volumes);
 }
 let cover=0;
 for(const {start,end,radius,samples,box} of volumes){
  if(point.x<box.minX||point.x>box.maxX||point.y<box.minY||point.y>box.maxY||point.z<box.minZ||point.z>box.maxZ)continue;
  let nearest=Infinity,floor=0,station=0;
  for(let i=1;i<samples.length;i++){
   const a=samples[i-1],b=samples[i],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
   if(len2<1e-10)continue;
   const px=point.x-a.x,py=point.y-a.y,u=clamp((px*dx+py*dy)/len2,0,1);
   const distance2=(px-dx*u)**2+(py-dy*u)**2;
   if(distance2<nearest){nearest=distance2;floor=a.z+(b.z-a.z)*u;station=a.s+(b.s-a.s)*u;}
  }
  const lateral=Math.sqrt(nearest);if(lateral>=radius)continue;
  const ceiling=floor+.59+.65*Math.sqrt(1-(lateral/radius)**2)-.015;
  if(point.z<floor-.08||point.z>=ceiling)continue;
  const portal=smootherstep(clamp(Math.min(station-start,end-station)/.70,0,1));
  const edge=smootherstep(clamp((radius-lateral)/.06,0,1));
  const roof=smootherstep(clamp((ceiling-point.z)/.06,0,1));
  cover=Math.max(cover,portal*edge*roof);
 }
 return cover;
}
// Shader bindings are runtime ownership state, not serializable material data:
// Material.clone() must never copy another car's shelter uniform.
const carShelterBindings=new WeakMap();
export function installCarShelter(root){
 const uniform=root.userData.shelter??={value:0},copies=new Map();
 root.traverse(node=>{
  const source=node.material;if(!node.isMesh||!source?.isMeshStandardMaterial)return;
  const binding=carShelterBindings.get(source);
  if(binding?.uniform===uniform){node.userData.ownMaterial=true;return;}
  let material=copies.get(source);
  if(!material){
   // A material already bound to another car is never ours to mutate, even if
   // a cloned mesh retained an ownMaterial flag in its userData.
   material=node.userData.ownMaterial&&!binding?source:source.clone();copies.set(source,material);
   const compile=binding?.compile??source.onBeforeCompile,key=binding?.key??source.customProgramCacheKey();
   material.onBeforeCompile=(shader,renderer)=>{compile.call(material,shader,renderer);
    // Also compose safely if a preceding transform hook already brought the
    // shelter layer with it. Bind this car's uniform without duplicating GLSL.
    if(!shader.uniforms.carShelter)shader.fragmentShader='uniform float carShelter;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
     'outgoingLight*=1.0-carShelter;\n#include <opaque_fragment>');
    shader.uniforms.carShelter=uniform;};
   material.customProgramCacheKey=()=>key+'|slot41-car-shelter';
   carShelterBindings.set(material,{uniform,compile,key});
  }
  node.material=material;node.userData.ownMaterial=true;
 });
}
export function tunnelShade(track){
 const positions=[],opacity=[],indices=[];
 for(const t of track.tunnels??[]){
  const rows=Math.max(2,Math.ceil((t.end-t.start)/.24)),base=positions.length/3;
  for(let i=0;i<=rows;i++){
   const distance=t.start+(t.end-t.start)*i/rows,p=track.sample(distance),cover=tunnelCover(track,distance);
   for(const side of [-1,0,1]){const q=trackPoint(p,side*track.width*.49,.0795);positions.push(q.x,q.y,q.z);opacity.push(cover*(side?.86:1));}
   if(i<rows)for(let j=0;j<2;j++){const a=base+i*3+j;indices.push(a,a+1,a+3,a+1,a+4,a+3);}
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('cover',new THREE.Float32BufferAttribute(opacity,1));geometry.setIndex(indices);geometry.computeBoundingSphere();
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  uniforms:{strength:{value:.40}},vertexShader:`attribute float cover;varying float shelter;void main(){shelter=cover;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float strength;varying float shelter;void main(){gl_FragColor=vec4(.012,.019,.024,shelter*strength);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Ombra sotto le gallerie';mesh.renderOrder=1;return mesh;
}
