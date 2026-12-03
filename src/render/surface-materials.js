import * as THREE from 'three';
import {surfaceFragments} from './surface-fragments.js';

// One absolute simulation-time uniform: animation never allocates or traverses
// the track, and is frozen by the caller when paused/reduced motion is enabled.
const surfaceClock={value:0};
export const SURFACE_RENDER_TYPES=['leaves','water','oil','ice','snow','damp','grit','dust','sand','rubber'];
export function setSurfaceTime(seconds){if(Number.isFinite(seconds))surfaceClock.value=seconds;}

const declarations=`varying vec2 vSurfaceUv;varying float vSurfacePhase;
uniform float surfaceClock;
float surfaceHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float iceFracture(vec2 p){
 vec2 cell=floor(p),local=fract(p);float first=8.0,second=8.0;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 stepCell=vec2(float(x),float(y));
  vec2 point=stepCell+vec2(surfaceHash(cell+stepCell),surfaceHash(cell+stepCell+vec2(17.0,9.0)))-local;
  float d=dot(point,point);if(d<first){second=first;first=d;}else if(d<second)second=d;
 }
 return 1.0-smoothstep(0.015,0.085,second-first);
}`;

export function surfaceMaterial(type,{wet=false}={}){
 const leaves=type==='leaves',water=['damp','water'].includes(type),oil=type==='oil',ice=['ice','snow'].includes(type),film=water||oil||ice;
 const material=film?new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,metalness:0,roughness:ice?.19:.075,
   clearcoat:1,clearcoatRoughness:ice?.13:.055,transparent:true,opacity:ice?.64:oil?.70:.58,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}):
   new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,metalness:0,roughness:leaves?(wet?.43:.72):.90,side:THREE.DoubleSide,forceSinglePass:true});
 material.name='Superficie reale / '+type;material.envMapIntensity=film?1.20:.8;
 material.onBeforeCompile=shader=>{
  shader.uniforms.surfaceClock=surfaceClock;
  shader.vertexShader='attribute float surfacePhase;varying vec2 vSurfaceUv;varying float vSurfacePhase;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSurfaceUv=uv;vSurfacePhase=surfacePhase;');
  shader.fragmentShader=declarations+'\n'+shader.fragmentShader;
  const leafColor=`float rib=1.0-smoothstep(.008,.025,abs(vSurfaceUv.y-.5));
   float veins=(1.0-smoothstep(.012,.065,abs(fract(vSurfaceUv.x*6.0-abs(vSurfaceUv.y-.5)*4.0)-.5)))*(1.0-smoothstep(.34,.48,abs(vSurfaceUv.y-.5)));
   float mottling=surfaceHash(floor(vSurfaceUv*41.0+vSurfacePhase*13.0));
   diffuseColor.rgb*=.82+.22*mottling+.28*rib+.14*veins;`;
  const iceColor=`float fractures=iceFracture(vSurfaceUv*5.2+vSurfacePhase*17.0);
   float frost=surfaceHash(floor(vSurfaceUv*93.0));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.95,.97),fractures*.72+frost*${type==='snow'?'.27':'.09'});
   diffuseColor.a=mix(diffuseColor.a,.92,fractures*.82);`;
  const filmColor=`float filmEdge=smoothstep(.40,.50,max(abs(vSurfaceUv.x-.5),abs(vSurfaceUv.y-.5)));
   diffuseColor.a*=1.0-filmEdge*.60;${oil?`
   float filmAngle=1.0-abs(dot(normalize(vViewPosition),normalize(vNormal)));
   vec3 interference=.5+.5*cos(vec3(0.0,2.1,4.2)+filmAngle*9.0+vSurfaceUv.x*5.0+sin(vSurfaceUv.y*7.0));
   diffuseColor.rgb=mix(diffuseColor.rgb,interference*.12,.16);`:''}`;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(leaves?leafColor:ice?iceColor:film?filmColor:''));
  if(water||oil){
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 surfaceDx=dFdx(-vViewPosition),surfaceDy=dFdy(-vViewPosition);
    vec2 uvDx=dFdx(vSurfaceUv),uvDy=dFdy(vSurfaceUv);
    vec3 surfaceT=normalize(surfaceDx*uvDy.y-surfaceDy*uvDx.y);
    vec3 surfaceB=normalize(-surfaceDx*uvDy.x+surfaceDy*uvDx.x);
    vec2 center=vec2(.34+vSurfacePhase*.28,.43);
    vec2 delta=vSurfaceUv-center;float radius=length(delta);
    float age=fract(surfaceClock*${water?'1.25':'.23'}+vSurfacePhase);
    float ringWave=sin((radius-age*.75)*76.0)*exp(-abs(radius-age*.75)*24.0)*(1.0-age);
    vec2 ripple=delta/max(radius,.015)*ringWave*${water?'.11':'.018'};
    ripple+=vec2(sin(vSurfaceUv.y*34.0+surfaceClock*2.7),cos(vSurfaceUv.x*27.0-surfaceClock*2.1))*.012;
    normal=normalize(normal+surfaceT*ripple.x+surfaceB*ripple.y);`);
  }
 };
 const program=leaves?'leaves':water?'water':oil?'oil':ice?type:'granular';
 material.customProgramCacheKey=()=> 'slot08-surface-v40-'+program;
 return material;
}

/** One merged patch per zone, shaped silhouettes and bank-aware contact height. */
export function surfaceMesh(track,zone){
 const vertices=[],colors=[],uv=[],phases=[],indices=[],tint=new THREE.Color();
 const wetLeaves=zone.type==='leaves'&&(track.weather==='rain'||zone.label?.includes('BAGNATE'));
 for(const fragment of surfaceFragments(track,zone)){
  const base=vertices.length/3,points=[fragment.center,...fragment.corners];
  tint.set(['water','damp'].includes(zone.type)?'#263033':zone.type==='oil'?'#161c20':zone.color).multiplyScalar(fragment.light);
  if(zone.type==='leaves'){tint.offsetHSL((fragment.phase-.5)*.045,-fragment.phase*.1,0);if(wetLeaves)tint.multiplyScalar(.68);}
  for(const p of points){vertices.push(p.x,p.z+.0785,p.y);colors.push(tint.r,tint.g,tint.b);uv.push(p.u,p.v);phases.push(fragment.phase);}
  for(let i=0;i<fragment.corners.length;i++)indices.push(base,base+i+1,base+(i+1)%fragment.corners.length+1);
  if(zone.type==='ice'){
   // Millimetre-thick fractured edges make ice a thin solid sheet rather than
   // a white painted snow patch. Side faces share the same draw/material.
   const bottom=vertices.length/3,n=fragment.corners.length;
   for(const p of fragment.corners){vertices.push(p.x,p.baseZ+.0786,p.y);colors.push(tint.r*.92,tint.g*.94,tint.b*.96);uv.push(p.u,p.v);phases.push(fragment.phase);}
   for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(base+i+1,bottom+i,base+j+1,base+j+1,bottom+i,bottom+j);}
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('surfacePhase',new THREE.Float32BufferAttribute(phases,1));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const mesh=new THREE.Mesh(geometry,surfaceMaterial(zone.type,{wet:wetLeaves}));mesh.name=zone.label;mesh.receiveShadow=true;return mesh;
}
