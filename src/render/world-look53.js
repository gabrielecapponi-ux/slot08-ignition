import * as THREE from 'three';
import {realLook,realPanoramaURL} from './real-look55.js';

// One place for the visual identity of the eight career worlds: racing surface,
// kerbs, painted lines, light balance and the 180-degree panorama strip.
// floor = linear gain that brings the ground photo to the panorama's floor.
// horizon = fraction of the strip below the line where the real floor ends.
export const WORLD_LOOK=Object.freeze({
 playroom:{deck:'#a6abb4',line:'#ffffff',kerb:['#ff3527','#ffffff'],shoulder:'#2478ff',horizon:.3283,degrees:31.34,ground:'#cea391',haze:'#e8d6c8',zenith:'#86aac5',floor:[1.15,1.22,1.6],sun:1.12,ambient:1.35,glow:0},
 garden:{deck:'#a4a7a3',line:'#ffffff',kerb:['#ff3f8e','#fff6dc'],shoulder:'#2fa84a',horizon:.2497,degrees:39.55,ground:'#719028',haze:'#a9c977',zenith:'#2e9df2',floor:[1.05,1.1,.8],sun:1.2,ambient:1.3,glow:0},
 seaside:{deck:'#adb4b9',line:'#ffffff',kerb:['#ff6a13','#ffffff'],shoulder:'#10b2d6',horizon:.3294,degrees:29.98,ground:'#51c0d1',haze:'#a8e2ea',zenith:'#0176e1',floor:[1.35,1.4,1.85],sun:1.25,ambient:1.3,glow:0},
 orbital:{deck:'#b3bacb',line:'#7df0ff',kerb:['#00cfff','#f3f7ff'],shoulder:'#4b5dff',horizon:.27,degrees:36.58,ground:'#9ea0a7',haze:'#8f95ad',zenith:'#222661',floor:[1.45,1.42,1.5],sun:1.25,ambient:1.2,glow:.55},
 underwater:{deck:'#a7b6bb',line:'#fff3b0',kerb:['#ffab00','#effffb'],shoulder:'#0aa894',horizon:.246,degrees:40.15,ground:'#caddda',haze:'#bfe6ea',zenith:'#50cdf0',floor:[1.45,1.3,1.9],sun:1.15,ambient:1.35,glow:0},
 arcade:{deck:'#9b99b0',line:'#33e6ff',kerb:['#ff1f96','#1fe0ff'],shoulder:'#6a1cff',horizon:.2952,degrees:36.49,ground:'#27288a',haze:'#2a2470',zenith:'#0b0c26',floor:[.32,.38,1.5],sun:.95,ambient:1.2,glow:.9},
 paddock:{deck:'#a2a4a8',line:'#ffffff',kerb:['#ed1000','#ffffff'],shoulder:'#1f56e0',horizon:.268,degrees:36.85,ground:'#c4bebd',haze:'#cfd8de',zenith:'#259df2',floor:[1.35,1.28,1.24],sun:1.25,ambient:1.25,glow:0},
 galleon:{deck:'#b5a698',line:'#fff0c2',kerb:['#e0391e','#ffe19a'],shoulder:'#b0561a',horizon:.3294,degrees:29.98,ground:'#719c8f',haze:'#f0b98a',zenith:'#7e98c0',floor:[1.32,1.06,1.05],sun:1.25,ambient:1.2,glow:0}
});
export const worldLook=theme=>realLook(theme)?{...WORLD_LOOK[theme],...realLook(theme)}:WORLD_LOOK[theme]??null;
// The atelier shares the dome: two photographed walls around the turntable.
export const STUDIO_LOOK=Object.freeze({horizon:0.4791,degrees:39.55,ground:'#0b1230',haze:'#0b1230',zenith:'#070b1c'});
export const studioPanoramaURL=({compact=false}={})=>new URL('../../assets/environments53/'+(compact?'mobile/':'')+'studio.webp?v=56.0.0',import.meta.url).href;
export const panoramaURL=(theme,{compact=false}={})=>realPanoramaURL(theme,{compact})??(WORLD_LOOK[theme]?new URL('../../assets/environments53/'+(compact?'mobile/':'')+theme+'.webp?v=56.0.0',import.meta.url).href:null);

// Khronos Neutral keeps every car colour recognisable but looks flat under a
// bright sky. A vibrance lift acts mostly on dull colours, so already saturated
// paint is never clipped; a shallow S-curve restores depth in the shadows.
const VIVID=`vec3 CustomToneMapping( vec3 color ) {
 color=NeutralToneMapping(color);
 float grey=dot(color,vec3(.2126,.7152,.0722));
 float chroma=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 color=mix(vec3(grey),color,1.+.28*(1.-chroma));
 color=saturate(color);
 return mix(color,color*color*(3.-2.*color),.16);
}`;
export function installVividTone(chunks=THREE.ShaderChunk){
 const stock='vec3 CustomToneMapping( vec3 color ) { return color; }';
 if(chunks.tonemapping_pars_fragment.includes(stock))chunks.tonemapping_pars_fragment=chunks.tonemapping_pars_fragment.replace(stock,VIVID);
 return chunks.tonemapping_pars_fragment.includes('NeutralToneMapping(color)')?THREE.CustomToneMapping:THREE.NeutralToneMapping;
}

// The strip covers 180 degrees and repeats once. Mapping it to a dome instead
// of an equirectangular cube gives about four times the visible detail on a
// phone with less memory, because nothing is spent on the sky's poles.
export function domeGeometry(look,{radius=300,columns=96}={}){
 const levels=[-90,-40,-20,-10,-5,-2,0,3,7,12,18,25,33,45,65,90],position=[],uv=[],lift=[],index=[];
 for(const degrees of levels){
  const e=degrees*Math.PI/180;
  for(let i=0;i<=columns;i++){
   const a=i/columns*Math.PI*2;
   position.push(Math.cos(a)*Math.cos(e)*radius,Math.sin(e)*radius,Math.sin(a)*Math.cos(e)*radius);
   uv.push(i/columns*2,look.horizon+(degrees+1.1)/(look.degrees*1.12));lift.push(degrees);
  }
 }
 for(let r=0;r<levels.length-1;r++)for(let i=0;i<columns;i++){const a=r*(columns+1)+i,b=a+columns+1;index.push(a,b,a+1,a+1,b,b+1);}
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(index);return geometry;
}
export class PanoramaDome{
 constructor(theme,look,texture){
  this.look=look;texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=true;
  this.texture=texture;this.color=new THREE.Color(look.haze);
  this.material=new THREE.ShaderMaterial({name:'Panorama '+theme,side:THREE.DoubleSide,depthWrite:false,depthTest:false,toneMapped:false,fog:false,
   uniforms:{strip:{value:texture},zenith:{value:new THREE.Color(look.zenith)},ground:{value:new THREE.Color(look.ground)},tint:{value:new THREE.Color('#ffffff')},grey:{value:0}},
   vertexShader:'varying vec2 stripUV;void main(){stripUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 stripUV;uniform sampler2D strip;uniform vec3 zenith,ground,tint;uniform float grey;
    void main(){
     vec3 c=texture2D(strip,vec2(stripUV.x,clamp(stripUV.y,.004,.996))).rgb;
     c=mix(c,zenith,smoothstep(.90,1.30,stripUV.y));
     c=mix(c,ground,smoothstep(.06,-.10,stripUV.y));
     c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),grey)*tint;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`});
  this.mesh=new THREE.Mesh(domeGeometry(look),this.material);
  this.mesh.name='Panorama 53';this.mesh.frustumCulled=false;this.mesh.renderOrder=-1000;
 }
 weather(kind){
  const [tint,grey]={rain:['#8c99a8',.55],snow:['#d9e4ee',.35]}[kind]??['#ffffff',0];
  this.material.uniforms.tint.value.set(tint);this.material.uniforms.grey.value=grey;
 }
 /** Night or sunset over the same photographed place. */
 mood(m){this.lit=null;this.material.uniforms.tint.value.set(m.dome).multiplyScalar(m.domeGain??1);this.material.uniforms.grey.value=Math.max(m.domeGrey,this.material.uniforms.grey.value);}
 dark(k){this.lit??=this.material.uniforms.tint.value.clone();this.material.uniforms.tint.value.copy(this.lit).multiplyScalar(1-.9*k);}
 update(camera,visible){this.mesh.visible=visible;if(visible)this.mesh.position.copy(camera.position);}
 destroy(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.material.dispose();this.texture.dispose();}
}

// The real floor dissolves into the photographed one instead of ending in a
// hard line. Existing shader edits (shoreline, island edge) are preserved.
export function dissolveAtHorizon(material,track,{near=12,far=44,key='floor'}={}){
 const b=track.bounds,previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.()??'';
 const center=[(b.minX+b.maxX)/2,(b.minY+b.maxY)/2].map(v=>v.toFixed(4)).join(','),half=[(b.maxX-b.minX)/2,(b.maxY-b.minY)/2].map(v=>v.toFixed(4)).join(',');
 material.transparent=true;material.forceSinglePass=true;
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);
  shader.vertexShader='varying vec2 floorPoint;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfloorPoint=(modelMatrix*vec4(transformed,1.)).xz;');
  shader.fragmentShader='varying vec2 floorPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`diffuseColor.a*=1.-smoothstep(${near.toFixed(1)},${far.toFixed(1)},length(max(abs(floorPoint-vec2(${center}))-vec2(${half}),0.)));\n#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>previousKey+'|horizon53-'+key+center+half;
 return material;
}
