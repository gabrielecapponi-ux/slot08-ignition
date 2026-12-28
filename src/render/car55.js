import * as THREE from 'three';
import {mirrorNear62} from './probe62.js';

// Used cars instead of showroom renders. scripts/art/bake-wear55.py measured,
// for every point of every body, how enclosed it is (x), how deep it sits in a
// panel gap (y) and how exposed its edge is (z). Dirt, chips and shade follow.
const wearURL=(id,compact)=>new URL('../../assets/real55/wear/'+id+(compact?'-m':'')+'.bin.gz',import.meta.url).href;
export function unpackWear(buffer){
 const view=new DataView(buffer),count=view.getUint32(0,true),parts=[];let at=4+count*4;
 for(let i=0;i<count;i++){const n=view.getUint32(4+i*4,true);parts.push(new Uint8Array(buffer,at,n*4));at+=n*4;}
 if(at!==buffer.byteLength)throw Error('Usura non valida');
 return parts;
}
/** Adds the measured wear to a freshly loaded car. A failure only means a clean car. */
export async function loadWear(asset,id,compact){
 if(typeof DecompressionStream==='undefined')return false;
 try{
  const response=await fetch(wearURL(id,compact));if(!response.ok)return false;
  const parts=unpackWear(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const order=new Map();let n=0;asset.parser.json.meshes.forEach((mesh,m)=>mesh.primitives.forEach((_,p)=>order.set(m+':'+p,n++)));
  let done=0;
  asset.scene.traverse(node=>{
   const link=node.isMesh&&asset.parser.associations.get(node);if(!link)return;
   const data=parts[order.get(link.meshes+':'+(link.primitives??0))];
   if(data?.length!==node.geometry.attributes.position.count*4)return;
   node.geometry.setAttribute('wear',new THREE.BufferAttribute(data,4,true));done++;
  });
  return done>0;
 }catch{return false;}
}

// r: soft blotches, g: fine grit, b: hairline scratches, a: spatter and chips.
let grime=null;
export function grimeTexture(){
 if(grime)return grime;
 const n=512,data=new Uint8Array(n*n*4);let s=5501;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 const noise=cells=>{const g=Float32Array.from({length:cells*cells},rnd),out=new Float32Array(n*n);
  for(let y=0;y<n;y++){const v=y/n*cells,j=Math.floor(v),b=(v-j)**2*(3-2*(v-j));for(let x=0;x<n;x++){const u=x/n*cells,i=Math.floor(u),a=(u-i)**2*(3-2*(u-i)),k=(p,q)=>g[(q%cells)*cells+p%cells];out[y*n+x]=(k(i,j)*(1-a)+k(i+1,j)*a)*(1-b)+(k(i,j+1)*(1-a)+k(i+1,j+1)*a)*b;}}return out;};
 const [a,b,c,d,e]=[5,11,23,64,170].map(noise);
 const scratch=new Float32Array(n*n);
 for(let i=0;i<230;i++){let x=rnd()*n,y=rnd()*n,t=(rnd()-.5)*1.1+(rnd()<.18?1.5:0);const long=18+rnd()**3*190,power=.25+rnd()*.75,bend=(rnd()-.5)*.006;
  for(let k=0;k<long;k++){const q=(Math.floor(y+n*4)%n)*n+Math.floor(x+n*4)%n;scratch[q]=Math.max(scratch[q],power*Math.sin(Math.PI*k/long));x+=Math.cos(t);y+=Math.sin(t);t+=bend;}}
 const spots=new Float32Array(n*n);
 for(let i=0;i<620;i++){const x=rnd()*n,y=rnd()*n,r=.8+rnd()**4*5;for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){const h=Math.max(0,1-Math.hypot(u,v)/r);if(h){const q=((Math.floor(y)+v+n)%n)*n+(Math.floor(x)+u+n)%n;spots[q]=Math.max(spots[q],Math.min(1,h*2));}}}
 for(let i=0;i<n*n;i++){data[i*4]=255*Math.min(1,Math.max(0,(a[i]*.5+b[i]*.3+c[i]*.2-.22)*1.75));data[i*4+1]=255*(d[i]*.45+e[i]*.55);data[i*4+2]=255*scratch[i];data[i*4+3]=255*spots[i];}
 grime=new THREE.DataTexture(data,n,n);grime.name='Sporco e graffi 55';grime.wrapS=grime.wrapT=THREE.RepeatWrapping;grime.generateMipmaps=true;grime.minFilter=THREE.LinearMipmapLinearFilter;grime.magFilter=THREE.LinearFilter;grime.anisotropy=4;grime.needsUpdate=true;return grime;
}
// How each surface ages. dust, scuff, chip: strengths. flop: paint darkens as it turns away.
const AGE={paint:[.20,.22,.22,.42],decal:[.18,.2,0,.2],glass:[.10,.10,0,0],trim:[.40,.2,0,0],metal:[.16,.25,0,0],rubber:[.38,0,0,0],lens:[.06,.1,0,0]};
const kindOf=name=>/^MAT_lime_enamel/.test(name)?'paint':/^MAT_(factory_livery|tail55)/.test(name)?'decal':/^MAT_smoked_glass/.test(name)?'glass':/lens|headlamp/.test(name)?'lens':/vulcanized_rubber|tyre/i.test(name)?'rubber':/aluminium|steel|rotor|alloy|anthracite/i.test(name)?'metal':/^MAT_/.test(name)?'trim':null;
const VERTEX=`attribute vec4 wear;varying vec4 aged;varying vec3 agedAt,agedUp;\n`;
const SAMPLE=`uniform sampler2D grimeMap;uniform vec4 ageing;uniform float ageSeed;
 varying vec4 aged;varying vec3 agedAt,agedUp;
 float filmDust,filmChip,filmScuff;\n`;
const aged=new WeakSet();
function age(material,kind){
 if(aged.has(material))return;aged.add(material);
 const previous=Object.prototype.hasOwnProperty.call(material,'onBeforeCompile')?material.onBeforeCompile:null,key=previous?material.customProgramCacheKey():'';
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);
  // Wheel motion clones an aged material together with its hook.
  if(shader.uniforms.grimeMap)return;
  shader.uniforms.grimeMap={value:grimeTexture()};shader.uniforms.ageing={value:new THREE.Vector4(...AGE[kind])};shader.uniforms.ageSeed={value:this.userData.ageSeed??0};
  shader.vertexShader=VERTEX+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\naged=wear;agedAt=position;agedUp=normal;');
  let f=SAMPLE+shader.fragmentShader;
  f=f.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 side=pow(abs(normalize(agedUp)),vec3(5.));side/=side.x+side.y+side.z;
   vec3 spot=agedAt*8.5+ageSeed;
   vec4 grit=texture2D(grimeMap,spot.zy)*side.x+texture2D(grimeMap,spot.xz)*side.y+texture2D(grimeMap,spot.xy)*side.z;
   vec4 fine=texture2D(grimeMap,agedAt.xz*31.+ageSeed)*side.y+texture2D(grimeMap,agedAt.xy*31.+ageSeed)*side.z+texture2D(grimeMap,agedAt.zy*31.)*side.x;
   // Road dirt: sills, the wake of both wheels, the tail, and what settles on top.
   float low=smoothstep(.046,.012,agedAt.y);
   float wake=max(smoothstep(.052,.0,abs(agedAt.x-.055)),smoothstep(.045,.0,abs(agedAt.x+.135)))*smoothstep(.055,.018,agedAt.y);
   float tail=smoothstep(-.105,-.150,agedAt.x)*.55,top=max(0.,agedUp.y)*.16;
   filmDust=clamp((low*.85+wake*.7+tail+top+aged.y*.55)*(.18+1.35*grit.r)+grit.a*.30*(low+tail+wake),0.,1.)*(.55+.75*fine.g)*ageing.x;
   filmScuff=(grit.b+.6*fine.b*step(.45,grit.r))*ageing.y;
   float nose=smoothstep(.095,.150,agedAt.x)*(1.-low);
   filmChip=ageing.z*clamp(smoothstep(.62,.80,aged.z*.60+grit.g*.30+fine.g*.22)+step(.72,fine.a)*nose,0.,1.);
   diffuseColor.rgb*=1.-.80*aged.y;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.31),filmChip*.85);
   diffuseColor.rgb+=filmScuff*.05;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.122,.094)*(.7+.6*fine.g),clamp(filmDust*.82,0.,.9));`);
  f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(clamp(roughnessFactor+filmScuff*.25+filmChip*.4+(fine.g-.5)*.06,0.,1.),.95,min(1.,filmDust*1.3));`);
  // Metallic flakes live under the lacquer: the pigment sparkles, the clear
  // coat above stays a smooth mirror. They dissolve before they can flicker.
  if(kind==='paint')f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 at60=agedAt*6200.;float seen=1.-smoothstep(.5,2.4,length(fwidth(at60)));
    if(seen>.01){vec3 id=floor(at60);vec3 rnd=fract(sin(vec3(dot(id,vec3(12.99,78.23,37.72)),dot(id,vec3(39.35,11.14,83.16)),dot(id,vec3(73.16,52.24,9.15))))*43758.5453)-.5;normal=normalize(normal+rnd*.20*seen);}}`);
  f=f.replace('#include <lights_physical_fragment>',`
   diffuseColor.rgb*=1.-ageing.w*pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.2);
   #include <lights_physical_fragment>
   #ifdef USE_CLEARCOAT
    // Two coats of show lacquer (index 1.7): 6.7% straight on, a full mirror at the edge.
    material.clearcoatF0=vec3(.067);
    material.clearcoat*=1.-min(1.,filmDust*1.5+filmChip+aged.y*.7);
    material.clearcoatRoughness=min(1.,material.clearcoatRoughness+filmScuff*.34+grit.r*.05+filmDust*.4);
   #endif`);
  f=f.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float open=1.-.92*aged.x,shine=mix(open*open,1.,.12)*(1.-.75*aged.y);
   reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=shine;
   reflectedLight.directDiffuse*=1.-.45*aged.y;reflectedLight.directSpecular*=1.-.7*aged.y;
   #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect*=shine;clearcoatSpecularDirect*=1.-.7*aged.y;
   #endif`);
  if(kind==='glass')f=f.replace('#include <opaque_fragment>','diffuseColor.a=max(diffuseColor.a,clamp(filmDust*1.1+filmScuff*.12,0.,.9));\n#include <opaque_fragment>');
  shader.fragmentShader=f;if(kind!=='rubber')mirrorNear62(shader);
 };
 material.customProgramCacheKey=()=>key+'|aged62b-'+kind;material.needsUpdate=true;
}
/** Real pigments: strong, but never as pure as a screen primary. */
export function realPigment(color){
 const hsl={};color.getHSL(hsl,THREE.SRGBColorSpace);
 if(hsl.s>.15)color.setHSL(hsl.h,hsl.s*.98,hsl.l*.84,THREE.SRGBColorSpace);
 return color;
}
export function paintValues(m,strength=1){
 m.roughness=.30;m.metalness=.46;m.clearcoat=1;m.clearcoatRoughness=.012;m.envMapIntensity=strength;m.specularIntensity=.8;return m;
}
export function ageCar(root,seed=0){
 root.traverse(node=>{for(const m of [node.material].flat().filter(Boolean)){
  if(!m.isMeshStandardMaterial)continue;
  const kind=kindOf(m.name);if(!kind)continue;
  if(kind==='paint'||kind==='decal')m.userData.ageSeed=seed*.37;
  age(m,kind);
 }});
 return root;
}

// A dented, dusty plate riveted to the tail, laid on the real bodywork.
const plates=new Map(),spots=new WeakMap();
function plateTexture(text){
 if(plates.has(text))return plates.get(text);
 const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
 x.fillStyle='#cfccc2';x.fillRect(0,0,256,64);x.fillStyle='#23417f';x.fillRect(0,0,24,64);x.strokeStyle='#33332f';x.lineWidth=3;x.strokeRect(2,2,252,60);
 x.fillStyle='#1b1b1b';x.font='bold 45px "Arial Narrow",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,140,35,206);
 x.globalAlpha=.30;for(let i=0;i<150;i++){const a=(i*73)%256,b=(i*i*31)%64;x.fillStyle=i%3?'#5a4a38':'#8a8272';x.fillRect(a,b,1+(i%5),1+(i%3));}
 const g=x.createLinearGradient(0,20,0,64);g.addColorStop(0,'rgba(74,60,44,0)');g.addColorStop(1,'rgba(74,60,44,.9)');x.globalAlpha=.75;x.fillStyle=g;x.fillRect(0,0,256,64);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;plates.set(text,t);return t;
}
export function plateSpot(source){
 if(spots.has(source))return spots.get(source);
 source.updateMatrixWorld(true);const panels=[];source.traverse(o=>{if(o.isMesh&&/^MAT_(lime_enamel|carbon|rubber_trim)/.test(o.material.name))panels.push(o);});
 const ray=new THREE.Raycaster(),way=new THREE.Vector3(1,0,0),from=new THREE.Vector3();let best=null;
 for(let y=.022;y<=.050;y+=.004){
  const hits=[];for(const z of [-.017,0,.017])for(const h of [0,.0085]){from.set(-.4,y+h,z);const hit=(ray.set(from,way),ray.intersectObjects(panels,false)[0]);if(hit)hits.push(hit.point.x);}
  if(hits.length<6)continue;
  const back=Math.min(...hits),lean=(hits[1]+hits[3]+hits[5]-hits[0]-hits[2]-hits[4])/3,flat=Math.max(...hits)-back;
  if(back>-.08)continue;const score=flat+Math.abs(y-.034)*.10;if(!best||score<best.score)best={score,x:back-.0006,y:y+.00425,lean:THREE.MathUtils.clamp(Math.atan2(lean,.0085),-.5,.5)};
 }
 spots.set(source,best);return best;
}
export function addPlate(root,source,car){
 if(typeof document==='undefined')return null;
 const at=plateSpot(source);if(!at)return null;
 const code=['SL 008 TA','GT 217 RK','LM 332 PX','TR 471 VS','RS 636 HF','DK 769 WR','TG 880 AP','PR 912 ZN','EV 995 QD'][car.chassis??0]??'SL 008 TA';
 const g=new THREE.BoxGeometry(.036,.0088,.0007);
 const m=new THREE.MeshStandardMaterial({name:'Targa 55',map:plateTexture(code),roughness:.55,metalness:.1}),plate=new THREE.Mesh(g,m);
 plate.name='Targa posteriore';plate.position.set(at.x,at.y,0);plate.rotation.set(0,-Math.PI/2,0);plate.rotation.order='YXZ';plate.rotation.x=at.lean;
 plate.userData.ownGeometry=plate.userData.ownMaterial=true;root.add(plate);return plate;
}
