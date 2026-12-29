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
 // What the picture can mirror, Lens55 mirrors. The photographed sky only fills the rest, dimly: a black road stays black.
 material.color.set(look.deck);material.metalness=0;material.roughness=wet?.55:.98;material.envMapIntensity=wet?.55:.26;material.specularIntensity=.75;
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
   diffuseColor.rgb*=1.-trackWet*.45;
   // A lacquered film set, not a road: the photograph stays as a breath of grain
   // under a dark coat, and the tyres leave a duller, slightly warm line on it.
   float coat63=varnish*(1.-trackWet*.4);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.0125,.0132,.0165),diffuseColor.rgb,.13)+vec3(.010,.0095,.009)*dust,.86*coat63);`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(roughness-.10*smoothstep(.08,.26,scan.g),.56,rubber*.75);
   roughnessFactor=mix(roughnessFactor,.16,trackWet*(.35+.65*smoothstep(.07,.12,patches)));
   // Sealed asphalt: the driven line is polished, damp pools collect in the low
   // patches and the dusty edges stay dull. Lens55 reads this as a mirror mask.
   // The film of moisture thins out over metres, never along the edge of a stone.
   vec2 road62=vNormalMapUv*${TILE};float film62=cloud62(road62*1.3)*.55+cloud62(road62*3.4+7.1)*.30+cloud62(road62*9.+3.7)*.15;
   float pool60=smoothstep(.34,.72,film62);
   glossy60=clamp(mix(varnish*(.42+.14*rubber+.34*pool60),.66+.34*pool60,trackWet),0.,1.)*(1.-.60*dust)*(1.-.22*smoothstep(.10,.30,scan.g));
   // Dry lacquer is a mirror too: hairline scratches along the lap and the matt
   // breath of the tyres are what tells it from glass.
   float hair63=(cloud62(vec2(road62.x*420.,road62.y*2.6))*.6+cloud62(vec2(road62.x*170.+9.,road62.y*1.1))*.4)*close62;
   float haze63=.22*rubber+.42*dust+.20*smoothstep(.42,.78,film62)+.16*smoothstep(.55,.9,hair63);
   glossy60=mix(glossy60,clamp(.97-haze63,.18,.97),coat63*.92);
   roughnessFactor=mix(roughnessFactor,mix(.36,.075,glossy60),max(coat63*.92,min(1.,glossy60*1.15)));
   diffuseColor.rgb*=1.-.45*glossy60*(1.-coat63);`)
  // Varnish fills the pores: a polished patch is flatter than bare stones.
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n   normal=normalize(mix(normal,nonPerturbedNormal,mix(min(.94,glossy60*1.2),.965,coat63)));')
  .replace('#include <dithering_fragment>','#include <dithering_fragment>\n   gl_FragColor.a=1.-.92*glossy60;')
   // Banked, looping and inverted decks see the lit floor instead of the ceiling.
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   // Two endless tubes of light on the rails: irradiance h/(d^2+h^2), as measured
   // from a real strip, so the stones near the rail glow in its colour.
   float dl62=vMapUv.x*2.*half62+.05,dr62=(1.-vMapUv.x)*2.*half62+.05;
   // The sun leaves a long soft trace on lacquer, never a white pool.
   {vec3 s=reflectedLight.directSpecular;float top=max(s.r,max(s.g,s.b));reflectedLight.directSpecular=s*mix(1./(1.+2.6*top),.34/(1.+1.1*top),coat63);}
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(tubeA62*.0576/(dl62*dl62+.0576)+tubeB62*.0576/(dr62*dr62+.0576));
   float upright=inverseTransformDirection(normal,viewMatrix).y;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.90,.78)*mix(1.15,.42,coat63)*smoothstep(.97,.25,upright);`);
 };
 material.customProgramCacheKey=()=>'asphalt63d';material.name='Asfalto fotografato 55';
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
 material.map=null;material.roughness=.34;material.emissiveIntensity=0;
 return weather(material,'kerb63',`
   vec2 at=worldPoint.xz+worldPoint.y*.7;
   float fine=texture2D(grit,at*3.4).g,wide=texture2D(grit,at.yx*.62+.4).g;
   float chip=smoothstep(.150,.205,fine*.55+wide*.75),soot=smoothstep(.115,.055,wide);
   diffuseColor.rgb*=.88+.25*fine;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.14),chip*.03);
   diffuseColor.rgb*=1.-.10*soot;`,'roughnessFactor=mix(roughnessFactor,.62,max(soot*.7,chip*.35));');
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
  if(m.name==='Acciaio nero e giallo smaltato'){m.map=null;m.color.set('#ffffff');m.metalness=0;m.roughness=.20;m.clearcoat=0;m.envMapIntensity=1.1;m.specularIntensity=1;m.defines={...m.defines,USE_UV:''};
   const [one,two,base]=(look.rail??['#c8140f','#eeeae2','#0d2c86']).map(c=>new THREE.Color(c)),ink=c=>`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
   weather(m,'rail63'+(look.rail??[]).join(''),`
    // Race lacquer: blocks above, one deep colour below, a fine line between.
    float step63=vUv.x*3.6,edge63=fwidth(step63)*1.2+.006,which=abs(fract(step63*.5)-.5)*2.;
    vec3 blocks=mix(${ink(one)},${ink(two)},smoothstep(.5-edge63,.5+edge63,which));
    float up63=vUv.y,soft63=fwidth(up63)+.01;vec3 low63=mix(${ink(base)},vec3(.80),smoothstep(.36-soft63,.36,up63));
    diffuseColor.rgb*=.80*mix(low63,blocks,smoothstep(.43-soft63,.43,up63));
    float run=worldPoint.x*.7+worldPoint.z*.7;
    float fine=texture2D(grit,vec2(run*1.9,worldPoint.y*3.1)).g,wide=texture2D(grit,vec2(run*.23,worldPoint.y*.42)).g,drip=texture2D(grit,vec2(run*2.6,worldPoint.y*.16)).g;
    float scuff=smoothstep(.10,.045,texture2D(grit,vec2(run*.31,worldPoint.y*7.)).g);
    float rust=smoothstep(.150,.215,drip*.6+wide*.7);
    diffuseColor.rgb*=.94+.35*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),scuff*.16+rust*.04);`,
    'roughnessFactor=mix(roughnessFactor,.45,max(rust*.25,scuff*.4));');}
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
/** Against a low lamp steel and varnished boards throw the whole beam into the lens.
 * The glint keeps its shape but never grows past `ceiling`: the car stays readable. */
export function softGlint63(material,ceiling){
 const own=Object.prototype.hasOwnProperty.call(material,'onBeforeCompile')?material.onBeforeCompile:null,key=own?material.customProgramCacheKey():'';
 material.onBeforeCompile=function(shader,renderer){own?.call(this,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 g63=reflectedLight.directSpecular;reflectedLight.directSpecular=g63/(1.+max(g63.r,max(g63.g,g63.b))/${ceiling.toFixed(3)});}`);};
 material.customProgramCacheKey=()=>key+'|glint63-'+ceiling;material.needsUpdate=true;return material;
}
export function realConductor(material){
 material.color.set('#a9a8a6');material.roughness=.36;material.anisotropy=0;material.envMapIntensity=.42;return softGlint63(material,.34);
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
