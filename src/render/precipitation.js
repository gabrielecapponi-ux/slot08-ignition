import * as THREE from 'three';
import {trackPoint} from './safety-rail.js';
import {createLandscape} from '../track/landscape.js';

// Fixed exposed impact sites, bounded geometry and one shader pass. A rain
// streak follows world gravity/wind, then becomes a ripple at that exact site.
export function precipitation(track){
 const kind=track.weather;
 if(!['rain','snow','sand'].includes(kind))return null;
 const field=createLandscape(track),points=[],corners=[],phases=[],normals=[],indices=[];
 const mobile=globalThis.matchMedia?.('(pointer: coarse)')?.matches;
 const budget=mobile?900:1800,spacing=Math.max(.095,track.length/budget);
 let seed=537+track.index;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let s=0;s<track.length&&phases.length<budget*4;s+=spacing){
  const p=track.sample(s);
  if(p.tunnel||p.stuntRoll||p.loopMetric||track.jump&&s>=track.jump.start&&s<=track.jump.start+track.jump.length)continue;
  const d=(random()-.5)*(track.width-.04),q=trackPoint(p,d,.082);
  if([...field.nearby(q.x,q.z)].some(v=>v.z>q.y+.22 && Math.hypot(v.x-q.x,v.y-q.z)<track.width*.52))continue;
  const up=new THREE.Vector3(p.nx*Math.sin(p.bank)-p.tx*p.grade,Math.cos(p.bank),p.ny*Math.sin(p.bank)-p.ty*p.grade).normalize();
  const i=phases.length,phase=random();
  for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   points.push(q.x,q.y,q.z);corners.push(x,y);phases.push(phase);normals.push(up.x,up.y,up.z);
  }
  indices.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 const geo=new THREE.BufferGeometry();
 for(const [key,data,n] of [['position',points,3],['corner',corners,2],['offsetPhase',phases,1],['upAxis',normals,3]])geo.setAttribute(key,new THREE.Float32BufferAttribute(data,n));
 geo.setIndex(indices);geo.computeBoundingSphere();if(geo.boundingSphere)geo.boundingSphere.radius+=2;
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,fog:true,
 uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),clock:{value:0},kind:{value:kind==='rain'?0:kind==='snow'?1:2}},
 vertexShader:`attribute vec2 corner;attribute float offsetPhase;attribute vec3 upAxis;
 uniform float clock,kind;varying vec2 uvDrop;varying float ring,life,variation;
 #include <fog_pars_vertex>
 void main(){
 float t=fract(offsetPhase+clock*(.82+.37*offsetPhase)*(kind<.5?2.45:kind<1.5?.49:1.3));
 ring=kind<.5?step(.83,t):0.0;life=ring>.5?(t-.83)/.17:t;variation=offsetPhase;
 vec3 p=position;uvDrop=corner;
 vec4 mvPosition;
 if(ring>.5){
  vec3 reference=abs(upAxis.z)>.9?vec3(1.,0.,0.):vec3(0.,0.,1.);
  vec3 tangent=normalize(cross(upAxis,reference));
  p+=(tangent*corner.x+cross(upAxis,tangent)*corner.y)*(.008+.050*life);
  mvPosition=modelViewMatrix*vec4(p,1.0);
 }else{
  float h=kind<.5?1.75*(1.-t/.83):kind<1.5?1.18*(1.-t):.04+.16*sin(3.14159*t);
  p+=vec3(kind>1.5?(t-.5)*.9:kind>.5?.08*sin(t*6.28+offsetPhase*23.):h*.14,h,kind<.5?h*.055:0.0);
  mvPosition=modelViewMatrix*vec4(p,1.0);
  if(kind<.5){
   vec3 fall=normalize((modelViewMatrix*vec4(.14,1.0,.055,0.0)).xyz);
   vec3 side=vec3(-fall.y,fall.x,0.0);side/=max(length(side),.01);
   mvPosition.xyz+=fall*corner.y*(.045+.035*offsetPhase)+side*corner.x*(.0012+.0008*offsetPhase);
  }else mvPosition.xy+=corner*.008;
 }
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,
 fragmentShader:`uniform float kind;varying vec2 uvDrop;varying float ring,life,variation;
 #include <fog_pars_fragment>
 void main(){
 float r=length(uvDrop),a;
 if(ring>.5){
  float ripple=1.0-smoothstep(.035,.14,abs(r-.72));
  float crown=(1.0-smoothstep(.025,.11,abs(r-.44)))*max(0.0,cos(atan(uvDrop.y,uvDrop.x)*7.0+variation*9.0));
  a=(ripple*.58+crown*(1.0-life)*.22)*(1.0-life);
 }else if(kind<.5){
  float taper=(1.0-smoothstep(.05,1.0,abs(uvDrop.x)))*(1.0-smoothstep(.50,1.0,abs(uvDrop.y)));
  a=taper*(.30+.24*variation);
 }else a=max(0.0,1.0-r*r)*.65;
 if(a<.015)discard;
 vec3 c=kind<.5?vec3(.69,.80,.87):kind<1.5?vec3(.94,.98,1.):vec3(.77,.60,.36);
 gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`});
 const mesh=new THREE.Mesh(geo,mat);mesh.name='Precipitazioni sulla carreggiata';mesh.renderOrder=2;return mesh;
}
