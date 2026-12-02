import * as THREE from 'three';

// A cast-concrete lining with metric joints and restrained mineral variation.
// This replaces the untextured, green shell without another texture or draw call.
export function tunnelSurface(theme){
 const warm=['desert','canyon'].includes(theme),marine=['coast','titan'].includes(theme);
 const material=new THREE.MeshStandardMaterial({color:marine?'#527d83':warm?'#a79378':'#a7a598',roughness:.92,side:THREE.DoubleSide});
 material.name='Weathered tunnel lining';
 if(marine)return material;
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 liningMetric;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nliningMetric=uv;');
  shader.fragmentShader=`varying vec2 liningMetric;
   float liningHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float liningNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(liningHash(i),liningHash(i+vec2(1.,0.)),f.x),mix(liningHash(i+vec2(0.,1.)),liningHash(i+vec2(1.)),f.x),f.y);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=liningMetric;
    float cement=liningNoise(p*6.8),fine=liningNoise(p*173.);
    float visiblePores=1.-smoothstep(.3,1.3,length(fwidth(p))*173.);
    float aggregate=smoothstep(.72,.93,fine)*visiblePores;
    float edge=min(fract(p.x/.72),1.-fract(p.x/.72))*.72;
    float joint=1.-smoothstep(.002,.009+fwidth(p.x),edge);
    float streak=pow(liningNoise(p*vec2(34.,1.1)),3.);
    diffuseColor.rgb*=.91+cement*.13-aggregate*.19-joint*.23-streak*.14;
   `);
 };
 material.customProgramCacheKey=()=> 'weathered-tunnel-v1';
 return material;
}
