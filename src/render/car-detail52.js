import * as THREE from 'three';

// Authored finish correction only: no meshes, pivots, colors or light emission
// are replaced. Each car owns its cloned finishes; fleet templates stay intact.
export function finishCarDetail52(root){
 const copies=new Map();let changed=0;
 root.traverse(node=>{
  if(!node.isMesh||Array.isArray(node.material))return;
  const source=node.material,name=source?.name??'';
  const alloy=/^(MAT_forged_aluminium|Forged alloy|Precision aluminium)/i.test(name),rotor=/^MAT_(rotor_steel|turned_rotor)/.test(name),lens=/^MAT_(optical_lens|tail_lens)/.test(name);
  if(!(alloy||rotor||lens)||source.userData.detailFinish52)return;
  let material=copies.get(source);if(!material){
   material=node.userData.ownMaterial?source:source.clone();material.userData.detailFinish52=true;
   if(alloy||rotor){
    material.metalness=alloy?.94:.90;material.roughness=alloy?.235:.34;
    if(material.isMeshPhysicalMaterial){material.clearcoat=alloy?.28:0;material.clearcoatRoughness=.19;}
    // The metre-based grain changes only roughness. Derivative attenuation
    // removes subpixel grain before it can sparkle on a distant rotating wheel.
    material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 finishPoint52;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinishPoint52=position;');
     shader.fragmentShader='varying vec3 finishPoint52;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 finishCell52=floor(finishPoint52*6200.);
      float finishGrain52=fract(sin(dot(mod(finishCell52,127.),vec3(19.19,7.37,31.31)))*1739.73);
      float finishFade52=1.-smoothstep(.35,1.4,length(fwidth(finishPoint52))*6200.);
      roughnessFactor=clamp(roughnessFactor+(finishGrain52-.5)*.065*finishFade52,.12,.65);`);
    };
    material.customProgramCacheKey=()=> 'slot-metal-detail52';
   }else{
    material.metalness=0;material.roughness=/tail/.test(name)?.16:.095;
    if(material.isMeshPhysicalMaterial){material.ior=1.5;material.clearcoat=.8;material.clearcoatRoughness=.055;}
   }
   copies.set(source,material);changed++;
  }
  node.material=material;node.userData.ownMaterial=true;
 });
 root.userData.detailFinish52=changed;return changed;
}

// Deterministic, seamless stochastic lacquer. A low-amplitude height field is
// smoothed before differentiation; mip filtering suppresses high-frequency
// orange peel at race distance. The renderer owns this single shared 64KiB map.
export function lacquerNormal52(){
 const size=128,height=new Float32Array(size*size),smooth=new Float32Array(size*size),data=new Uint8Array(size*size*4);
 let state=5208;for(let i=0;i<height.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;height[i]=state/4294967296;}
 const at=(a,x,y)=>a[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)smooth[y*size+x]=(at(height,x,y)*4+at(height,x-1,y)+at(height,x+1,y)+at(height,x,y-1)+at(height,x,y+1))/8;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(at(smooth,x+1,y)-at(smooth,x-1,y))*.18,dy=(at(smooth,x,y+1)-at(smooth,x,y-1))*.18,n=1/Math.hypot(dx,dy,1),i=(y*size+x)*4;
  data[i]=Math.round((.5-dx*n*.5)*255);data[i+1]=Math.round((.5-dy*n*.5)*255);data[i+2]=Math.round((.5+n*.5)*255);data[i+3]=255;
 }
 const map=new THREE.DataTexture(data,size,size);map.name='Slot08 stochastic lacquer52';map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(16,16);map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}
