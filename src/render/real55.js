import * as THREE from 'three';
import {worldLook} from './world-look53.js';
import {moodFor} from './mood54.js';

export {REAL,realLook,realPanoramaURL} from './real-look55.js';
const urls={photo:new URL('../../assets/real55/asphalt.webp',import.meta.url).href,normal:new URL('../../assets/real55/asphalt-normal.webp',import.meta.url).href};
function load(url,colour,done){
 const t=new THREE.TextureLoader().load(url,done,undefined,done);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(colour)t.colorSpace=THREE.SRGBColorSpace;return t;
}
// The photograph shows about seventy centimetres of road; a 4.5 m car is .3 long.
// One tile therefore spans .135: stones the size of a fingertip, not of a wheel.
const TILE=.135,LAP=1.48,WIDE=.48/TILE;
const tubeColours62=(track,look)=>worldLook(track.theme)?.tubes??worldLook(track.theme)?.kerb;
/** Light the two neon tubes really pour on the road, zero where there are none. */
export function neonLight62(track,look){
 const power=moodFor(track)?.neon??look.mood?.neon??0,names=tubeColours62(track,look);
 return [0,1].map(i=>{const c=new THREE.Color(power&&names?names[i]:0);const peak=Math.max(c.r,c.g,c.b,.001);return c.multiplyScalar(power*3.4/peak);});
}
/** Photographed asphalt with rubber on the driven line and dust at the edges. */
export function realAsphalt(material,track,look){
 if(typeof Image==='undefined')return material;
 const wet=track.weather==='rain'?1:0;let photo,normal;
 const ready=Promise.all([new Promise(r=>{photo=load(urls.photo,true,r);}),new Promise(r=>{normal=load(urls.normal,false,r);})]);
 const before=material.userData.ready;material.userData.ready=Promise.all([before,ready]);
 material.normalMap=normal;normal.channel=0;normal.repeat.set(track.width/TILE,LAP/TILE);material.normalScale.set(.38,.38);
 material.anisotropyMap=null;material.anisotropy=0;material.clearcoat=wet?.8:0;material.clearcoatRoughnessMap=null;material.clearcoatRoughness=.12;
 material.color.set(look.deck);material.metalness=0;material.roughness=wet?.55:.98;material.envMapIntensity=wet?.95:.8;material.specularIntensity=.75;
 material.onBeforeCompile=shader=>{
  shader.uniforms.asphaltPhoto={value:photo};shader.uniforms.trackWet={value:wet};shader.uniforms.varnish={value:look.gloss??1};
  const tube=neonLight62(track,look);shader.uniforms.tubeA62={value:tube[0]};shader.uniforms.tubeB62={value:tube[1]};shader.uniforms.half62={value:track.width/2};
  shader.fragmentShader='uniform sampler2D asphaltPhoto;\nuniform float trackWet,varnish,half62;uniform vec3 tubeA62,tubeB62;\nfloat glossy60=0.;\nfloat hash62(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}\nfloat cloud62(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash62(i),hash62(i+vec2(1.,0.)),f.x),mix(hash62(i+vec2(0.,1.)),hash62(i+vec2(1.,1.)),f.x),f.y);}\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 stone=vNormalMapUv/${WIDE.toFixed(4)};
   vec3 scan=texture2D(asphaltPhoto,vNormalMapUv).rgb;
   // Far away the stones melt into the tone of the road instead of flickering.
   float close62=1.-smoothstep(.10,.55,length(fwidth(vNormalMapUv)));scan=mix(vec3(dot(scan,vec3(.34)))*vec3(1.,1.,1.02),scan,.35+.65*close62);
   // A second, larger and turned sample hides the repeat of the tile.
   float broad=texture2D(asphaltPhoto,vec2(stone.y,-stone.x)*.173+.31).g,patches=texture2D(asphaltPhoto,stone*.061+.17).g;
   scan*=.83+1.35*broad;
   float wear=1.-texture2D(map,vMapUv).g*1.12;                      // tyres' own path
   float rubber=clamp(wear*1.9+(patches-.09)*2.2,0.,1.);
   float side=abs(vMapUv.x-.5)*2.;
   float dust=smoothstep(.62,1.,side+(broad-.09)*2.6)*(1.-rubber);
   diffuseColor.rgb*=mix(scan,scan*vec3(.46,.455,.46),rubber*.85);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.088,.080),dust*.34);
   diffuseColor.rgb*=1.-trackWet*.45;`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(roughness-.10*smoothstep(.08,.26,scan.g),.56,rubber*.75);
   roughnessFactor=mix(roughnessFactor,.16,trackWet*(.35+.65*smoothstep(.07,.12,patches)));
   // Sealed asphalt: the driven line is polished, damp pools collect in the low
   // patches and the dusty edges stay dull. Lens55 reads this as a mirror mask.
   // The film of moisture thins out over metres, never along the edge of a stone.
   vec2 road62=vNormalMapUv*${TILE};float film62=cloud62(road62*1.3)*.55+cloud62(road62*3.4+7.1)*.30+cloud62(road62*9.+3.7)*.15;
   float pool60=smoothstep(.34,.72,film62);
   glossy60=clamp(mix(varnish*(.42+.14*rubber+.34*pool60),.66+.34*pool60,trackWet),0.,1.)*(1.-.60*dust)*(1.-.22*smoothstep(.10,.30,scan.g));
   roughnessFactor=mix(roughnessFactor,.10,min(1.,glossy60*1.15));
   diffuseColor.rgb*=1.-.45*glossy60;`)
  // Varnish fills the pores: a polished patch is flatter than bare stones.
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n   normal=normalize(mix(normal,nonPerturbedNormal,min(.94,glossy60*1.2)));')
  .replace('#include <dithering_fragment>','#include <dithering_fragment>\n   gl_FragColor.a=1.-.92*glossy60;')
   // Banked, looping and inverted decks see the lit floor instead of the ceiling.
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   // Two endless tubes of light on the rails: irradiance h/(d^2+h^2), as measured
   // from a real strip, so the stones near the rail glow in its colour.
   float dl62=vMapUv.x*2.*half62+.05,dr62=(1.-vMapUv.x)*2.*half62+.05;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(tubeA62*.0576/(dl62*dl62+.0576)+tubeB62*.0576/(dr62*dr62+.0576));
   float upright=inverseTransformDirection(normal,viewMatrix).y;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.90,.78)*1.15*smoothstep(.97,.25,upright);`);
 };
 material.customProgramCacheKey=()=>'asphalt62b';material.name='Asfalto fotografato 55';
 material.addEventListener('dispose',()=>{photo.dispose();normal.dispose();});material.needsUpdate=true;return material;
}
const WORLD_POINT=`#include <project_vertex>
   vec4 worldSpot=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    worldSpot=instanceMatrix*worldSpot;
   #endif
   worldPoint=(modelMatrix*worldSpot).xyz;`;
/** Adds the photographed grit, addressed by real position, to any material. */
function weather(material,key,colour,rough=''){
 if(typeof Image==='undefined')return material;
 const photo=load(urls.photo,true);
 material.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:photo};
  shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',WORLD_POINT);
  shader.fragmentShader='varying vec3 worldPoint;\nuniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+colour).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough);
 };
 material.customProgramCacheKey=()=>key;material.addEventListener('dispose',()=>photo.dispose());material.needsUpdate=true;return material;
}
/** Painted concrete that has been driven over: chips, tyre marks and grime. */
export function realKerb(material){
 material.map=null;material.roughness=.88;material.emissiveIntensity=0;
 return weather(material,'kerb55b',`
   vec2 at=worldPoint.xz+worldPoint.y*.7;
   float fine=texture2D(grit,at*3.4).g,wide=texture2D(grit,at.yx*.62+.4).g;
   float chip=smoothstep(.150,.205,fine*.55+wide*.75),soot=smoothstep(.115,.055,wide);
   diffuseColor.rgb*=.92+.8*fine;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.215,.19)*(.8+1.6*fine),chip*.52);
   diffuseColor.rgb*=1.-.50*soot;`);
}
/** Road paint: thin, dusty, and gone wherever the stones stick out. */
export function realMarking(material,wear=1){
 material.roughness=.86;material.emissiveIntensity=0;material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
 return weather(material,'marking55-'+wear,`
   float fine=texture2D(grit,worldPoint.xz*2.08).g,wide=texture2D(grit,worldPoint.zx*.47+.2).g;
   if(fine*.60+wide*.75>${(.205-.045*wear).toFixed(4)})discard;
   diffuseColor.rgb=mix(diffuseColor.rgb*.62,vec3(.085,.075,.062),smoothstep(.055,.13,wide)*.45+smoothstep(.075,.045,wide)*.40);`);
}
/** The pit lane is laid with the same stones as the race track, less worn. */
export function realPit(material){
 material.color.set('#b9bcc2');material.roughness=.9;material.metalness=0;material.envMapIntensity=.55;
 return weather(material,'pit59',`
   vec3 bed=texture2D(grit,worldPoint.xz*2.08).rgb;float broad=texture2D(grit,worldPoint.zx*.36+.31).g,stain=texture2D(grit,worldPoint.xz*.13+.17).g;
   diffuseColor.rgb*=bed*(.78+2.6*broad);diffuseColor.rgb*=1.-.45*smoothstep(.10,.055,stain);`);
}
/** Under the deck: pressed steel trays with ribs, seams and rivets. */
export function realUnderside(material){
 material.color.set('#a9b0b5');material.metalness=.6;material.roughness=.42;material.envMapIntensity=1.1;material.defines={...material.defines,USE_UV:''};material.userData.along=true;
 return weather(material,'under60',`
   float fine=texture2D(grit,vec2(vUv.x*1.4,vUv.y*1.9)).g,wide=texture2D(grit,vec2(vUv.x*.35,vUv.y*.41)).g;
   float rib=abs(fract(vUv.y/.16)-.5)*2.,tray=abs(fract(vUv.y/.96)-.5)*2.,rim=abs(vUv.x-.5)*2.;
   float seam=smoothstep(.975,.992,tray);
   float rivet=smoothstep(.30,.18,length(vec2(fract(vUv.x*12.)-.5,(1.-tray)*6.4-.7)));
   diffuseColor.rgb*=(.62+.45*smoothstep(.15,.55,rib))*(.97+.16*fine);
   diffuseColor.rgb*=(1.-.75*seam)*(1.+.35*rivet);
   diffuseColor.rgb*=mix(1.,.55,smoothstep(.10,.05,wide))*(1.-.35*smoothstep(.9,1.,rim));`,
   'roughnessFactor=clamp(roughnessFactor+(fine-.1)*.35+seam*.3,.2,1.);');
}
/** Galvanised steel with tyre scuffs, dried mud and the first rust. */
export function realRail(root,look){
 const done=new Set();
 root.traverse(node=>{for(const m of [node.material].flat().filter(Boolean)){
  if(done.has(m))continue;done.add(m);
  if(m.name==='Acciaio nero e giallo smaltato'){m.map=null;m.color.set('#c4cace');m.metalness=.88;m.roughness=.30;m.clearcoat=0;m.envMapIntensity=1.25;
   weather(m,'rail59',`
    float run=worldPoint.x*.7+worldPoint.z*.7;
    float fine=texture2D(grit,vec2(run*1.9,worldPoint.y*3.1)).g,wide=texture2D(grit,vec2(run*.23,worldPoint.y*.42)).g,drip=texture2D(grit,vec2(run*2.6,worldPoint.y*.16)).g;
    float scuff=smoothstep(.10,.045,texture2D(grit,vec2(run*.31,worldPoint.y*7.)).g);
    float rust=smoothstep(.150,.215,drip*.6+wide*.7);
    diffuseColor.rgb*=.90+.75*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.043,.042),scuff*.20);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.175,.072,.028)*(.6+3.*fine),rust*.07);`,
    'roughnessFactor=mix(roughnessFactor,.55,max(rust*.5,scuff*.6));');}
  else if(m.name==='Rifrangenti ambra'){m.color.set('#ff8a1c');m.emissiveIntensity=.35;m.roughness=.45;m.clearcoat=.3;}
  else if(m.name==='Acciaio zincato satinato'){m.roughness=.52;m.metalness=.7;}
  else if(m.name==='Montanti in acciaio grafite'){m.roughness=.68;m.metalness=.45;}
 }});
 return root;
}
const GROUNDS={playroom:{name:'oak',size:2.3},garden:{name:'grass',size:1.7,relief:1.1},seaside:{name:'sand',size:1.9,relief:.9},orbital:{name:'regolith',size:2.6,relief:1.1},underwater:{name:'sand',size:2.4,relief:.9},arcade:{name:'carpet',size:2.4,relief:.7},paddock:{name:'concrete',size:3.1},galleon:{name:'sand',size:2.1,relief:.9}};
/** The photographed floor of the room, at its true plank size. */
export function realGround(material,theme,width,depth){
 const g=GROUNDS[theme];if(!g||typeof Image==='undefined')return material;
 const at=(file,colour)=>{const t=load(new URL('../../assets/real55/'+file+'.webp',import.meta.url).href,colour);t.repeat.set(width/g.size,depth/g.size);return t;};
 material.map=at(g.name,true);material.normalMap=at(g.name+'-normal',false);material.normalScale=new THREE.Vector2(1,1).multiplyScalar(g.relief??.45);material.bumpMap=null;material.metalness=0;material.envMapIntensity=.9;return material;
}
/** Brushed copper-steel strips that have carried a thousand races. */
export function realConductor(material){
 material.color.set('#c9c6c0');material.roughness=.34;material.anisotropy=0;material.envMapIntensity=1.35;return material;
}
/** The room itself becomes the light seen in paint and glass: the strip is
 * unrolled on a sphere and its lamp and windows get their real brightness. */
export function roomEnvironment(image,look){
 const fine=typeof matchMedia==='undefined'||!matchMedia('(pointer: coarse)').matches,w=fine?1024:512,h=w/2,sw=w,sh=Math.round(sw*image.height/image.width),c=document.createElement('canvas');c.width=sw;c.height=sh;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,sw,sh);const src=x.getImageData(0,0,sw,sh).data,data=new Uint16Array(w*h*4),half=THREE.DataUtils.toHalfFloat;
 const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
 for(let y=0;y<h;y++){
  const degrees=((y+.5)/h-.5)*180,v=look.horizon+degrees/look.degrees,row=Math.min(sh-1,Math.max(0,Math.round((1-v)*sh))),fade=Math.max(.35,1-Math.max(0,Math.abs(v-.5)-.5)*1.2);
  for(let i=0;i<w;i++){
   const u=((i+.5)/w*2-1+2)%1,k=(row*sw+Math.min(sw-1,Math.floor(u*sw)))*4,r=linear(src[k]),g=linear(src[k+1]),b=linear(src[k+2]),peak=Math.max(r,g,b),gain=fade*(1+14*peak*peak),o=(y*w+i)*4,grey=.30*(r*.21+g*.72+b*.07);
   // A camera's white balance never lets a window dye the whole set blue.
   data[o]=half((r*.7+grey)*gain);data[o+1]=half((g*.7+grey)*gain);data[o+2]=half((b*.7+grey)*gain);data[o+3]=half(1);
  }
 }
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t;
}
