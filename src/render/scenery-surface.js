import * as THREE from 'three';
import {sceneryPalette} from './circuit-scenery-models.js';

// Facilities keep one draw per finish. Metric coordinates survive instancing and
// non-uniform part scale, so concrete pores do not stretch across a whole wall.
const vertexVaryings=`varying vec3 facilityMetric;
varying vec3 facilityLocal;
varying vec3 facilityFace;\n`;
const surfaceFunctions=`${vertexVaryings}
float facilityHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float facilityNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(facilityHash(i),facilityHash(i+vec2(1.,0.)),f.x),
    mix(facilityHash(i+vec2(0.,1.)),facilityHash(i+vec2(1.)),f.x),f.y);
}
`;
const surfaceCoordinates=`
  vec2 facilityP=facilityFace.x>.5?facilityMetric.zy:
    (facilityFace.y>.5?facilityMetric.xz:facilityMetric.xy);
  vec2 facilityUv=(facilityFace.x>.5?facilityLocal.zy:
    (facilityFace.y>.5?facilityLocal.xz:facilityLocal.xy))+.5;
  float facilityEdge=min(min(facilityUv.x,1.-facilityUv.x),min(facilityUv.y,1.-facilityUv.y));
  float facilityVertical=1.-facilityFace.y;
  float facilityFoot=(1.-smoothstep(.0,.22,facilityUv.y))*facilityVertical;
  float facilityRoughness=0.;
  float facilityRelief=0.;
`;
const finishes={
  steps:`
    // Cast concrete: broad cement variation, aggregate, and rain washed risers.
    float cement=facilityNoise(facilityP*7.7);
    float aggregate=facilityNoise(facilityP*145.);
    float resolvable=1.-smoothstep(.35,1.4,length(fwidth(facilityP))*145.);
    float pores=smoothstep(.70,.89,aggregate)*resolvable;
    float runoff=pow(facilityNoise(facilityP*vec2(54.,2.8)),3.)*facilityFoot;
    float ledge=(1.-smoothstep(.012,.065,facilityEdge))*.025;
    diffuseColor.rgb*=1.+(cement-.5)*.11-pores*.12-runoff*.15-ledge;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.82,.80,.72),facilityFoot*.15);
    facilityRoughness=(cement-.5)*.07+pores*.04;
    facilityRelief=(aggregate-.5)*.00023*resolvable;
  `,
  paint:`
    // Powder coat stays dielectric. Dirt gathers below panels, not uniformly.
    float runoff=pow(facilityNoise(facilityP*vec2(47.,3.)),3.);
    float dulling=facilityNoise(facilityP*12.);
    diffuseColor.rgb*=1.-facilityFoot*(.035+runoff*.15)+(dulling-.5)*.025;
    facilityRoughness=facilityFoot*.10+(dulling-.5)*.045;
  `,
  metal:`
    // Galvanized spangle changes reflection width, without painted black specks.
    float spangle=facilityNoise(facilityP*80.);
    float resolvable=1.-smoothstep(.4,1.7,length(fwidth(facilityP))*80.);
    float brushing=facilityNoise(facilityP*vec2(150.,7.));
    diffuseColor.rgb*=1.+(spangle-.5)*.08*resolvable-facilityFoot*.045;
    facilityRoughness=(spangle-.5)*.15*resolvable+(brushing-.5)*.055+facilityFoot*.06;
  `,
  glass:`
    // The booth has an opaque shell behind its windows: backed glazing gives
    // real Fresnel reflections without a fake transparent view into that shell.
    float seal=1.-smoothstep(.012,.038,facilityEdge);
    float dust=facilityFoot*.08;
    diffuseColor.rgb*=1.-seal*.54-dust;
    facilityRoughness=seal*.27+dust;
  `,
  seats:`
    float wear=facilityNoise(facilityP*18.);
    diffuseColor.rgb*=1.-facilityFoot*.045+(wear-.5)*.025;
    facilityRoughness=(wear-.5)*.055+facilityFoot*.06;
  `
};

export function sceneryMaterial(finish){
  const [color,metalness,roughness]=sceneryPalette[finish];
  const material=finish==='window'
    ?new THREE.MeshPhysicalMaterial({color:'#'+color,metalness:0,roughness,ior:1.5,clearcoat:1,clearcoatRoughness:.065,envMapIntensity:1.1})
    :new THREE.MeshStandardMaterial({color:'#'+color,metalness,roughness});
  material.name='Facility '+finish;
  if(finish==='lamp'){material.emissive.set('#ffe3a3');material.emissiveIntensity=.58;}
  const kind=finish==='steps'?'steps':finish==='window'?'glass':
    ['galvanized','roof'].includes(finish)?'metal':
    ['paint','blue','red','frame'].includes(finish)?'paint':finish==='seats'?'seats':null;
  if(!kind)return material;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=vertexVaryings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      facilityLocal=position;facilityFace=abs(normal);
      vec3 facilityScale=vec3(1.);
      #ifdef USE_INSTANCING
        facilityScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif
      facilityMetric=position*facilityScale;
    `);
    shader.fragmentShader=surfaceFunctions+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>\n${surfaceCoordinates}${finishes[kind]}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+facilityRoughness,.06,1.);
      `);
    if(kind==='steps')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Small, antialiased cement relief in view space; no extra map or pass.
      vec3 facilityDx=dFdx(-vViewPosition),facilityDy=dFdy(-vViewPosition);
      vec3 facilityRx=cross(facilityDy,normal),facilityRy=cross(normal,facilityDx);
      float facilityDet=dot(facilityDx,facilityRx);
      vec3 facilityGradient=sign(facilityDet)*(dFdx(facilityRelief)*facilityRx+dFdy(facilityRelief)*facilityRy);
      normal=normalize(max(abs(facilityDet),1.e-10)*normal-facilityGradient);
    `);
  };
  material.customProgramCacheKey=()=>`facility-surface-v1-${kind}`;
  return material;
}
