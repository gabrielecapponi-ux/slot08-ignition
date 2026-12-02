import * as THREE from 'three';
import {varyTerrainSampling} from './natural-surfaces.js';

/** A coarse continuation of the photographed terrain hides the old rectangular
 * display plinth. The racing terrain itself and its clearance field are unchanged. */
export function terrainFringe(track,field,material){
 const b=track.bounds,width=b.maxX-b.minX+9.6,depth=b.maxY-b.minY+9.6,cx=(b.maxX+b.minX)/2,cz=(b.maxY+b.minY)/2;
 const positions=[],colors=[],uv=[],indices=[],steps=32,count=steps*4,rings=[0,5,16,48,110];
 const rim=i=>{const side=Math.floor(i/steps),t=i%steps/steps;
  return side===0?[-width/2+t*width,-depth/2]:side===1?[width/2,-depth/2+t*depth]:side===2?[width/2-t*width,depth/2]:[-width/2,depth/2-t*depth];};
 for(let ring=0;ring<rings.length;ring++)for(let i=0;i<count;i++){
  const [rx,rz]=rim(i),angle=i/count*Math.PI*2,nx=rx/(width*.5),nz=rz/(depth*.5),norm=Math.hypot(nx,nz);
  const reach=rings[ring]*(1+.075*Math.sin(angle*5+track.index)+.055*Math.cos(angle*9));
  const x=cx+rx+nx/norm*reach,z=cz+rz+nz/norm*reach;
  const ground=field.height(x,z)-.016;
  const horizon=Math.min(1,ring/4),height=ground*(1-horizon*horizon)-.44*horizon*horizon;
  positions.push(x,height,z);uv.push((x-cx)/width+.5,.5-(z-cz)/depth);
  const variation=.95+.035*Math.sin(x*.17+z*.13);colors.push(variation,variation,variation);
  if(ring<rings.length-1){const a=ring*count+i,next=ring*count+(i+1)%count;indices.push(a,next,a+count,next,next+count,a+count);}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 // Only this distant continuation fades. The race terrain remains opaque and
 // keeps its normal fog/depth behavior. All texture images stay shared.
 const surface=material.clone();surface.name='Distant terrain transition';
 surface.fog=false;surface.transparent=true;surface.depthWrite=false;
 varyTerrainSampling(surface);
 const compile=surface.onBeforeCompile,key=surface.customProgramCacheKey();
 surface.onBeforeCompile=shader=>{
  compile(shader);
  shader.uniforms.fringeBounds={value:new THREE.Vector4(cx,cz,width*.5,depth*.5)};
  shader.vertexShader='varying vec2 fringeWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfringeWorld=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader='varying vec2 fringeWorld;uniform vec4 fringeBounds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 beyond=max(abs(fringeWorld-fringeBounds.xy)-fringeBounds.zw,vec2(0.));
    // Fade starts at least 20 metres beyond the racing landscape.
    diffuseColor.a*=1.-smoothstep(20.,90.,length(beyond));
   `);
 };
 surface.customProgramCacheKey=()=>key+'|distant-terrain-v1';
 const mesh=new THREE.Mesh(geometry,surface);mesh.name='Continuous terrain fringe';mesh.receiveShadow=true;
 // The photograph/normal maps arrive asynchronously after world construction.
 // Borrow their GPU textures; only the main terrain owns and disposes them.
 mesh.onBeforeRender=()=>{
  if(surface.map===material.map&&surface.normalMap===material.normalMap)return;
  for(const key of ['map','normalMap','roughnessMap','bumpMap'])surface[key]=material[key];
  surface.normalScale.copy(material.normalScale);surface.bumpScale=material.bumpScale;
  surface.roughness=material.roughness;surface.needsUpdate=true;
 };
 return mesh;
}
