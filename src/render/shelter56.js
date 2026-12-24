import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Tunnels, bridges and signs of the two worlds rebuilt from photographs: a
// cardboard box to race through, real hardbacks, a neglected greenhouse.
const WORLDS=['playroom','garden'];
export const photoWorld56=theme=>WORLDS.includes(theme);
const url=name=>new URL('../../assets/real56/'+name+'.webp?v=56.0.0',import.meta.url).href;
export function photo56(name){
 if(typeof Image==='undefined')return null;
 const t=new THREE.TextureLoader().load(url(name));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
function finish(name,photo,settings={}){const map=photo56(photo);return new THREE.MeshStandardMaterial({name,roughness:.92,metalness:0,envMapIntensity:.6,...settings,...(map?{map}:{})});}

/** Finishes of a covered stretch; its walls carry metric texture coordinates. */
export function shelterFinish56(theme){
 if(theme==='playroom')return{tile:1.25,
  shell:finish('Cartone ondulato 56','cardboard',{side:THREE.DoubleSide,color:'#d9cfc2'}),
  ribs:null,lamps:false,opaque:true};
 return{tile:.72,
  shell:finish('Vetro della serra 56','glass',{side:THREE.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,roughness:.22,envMapIntensity:1.1}),
  ribs:worldPhoto(new THREE.MeshStandardMaterial({name:'Legno scrostato 56',color:'#cfcabd',roughness:.9,envMapIntensity:.6}),'paint',.55),lamps:false,opaque:false};
}
/** Wraps a photograph around any shape by its position in the room. */
export function worldPhoto(material,photo,tile){
 const map=photo56(photo);if(!map)return material;
 material.onBeforeCompile=shader=>{
  shader.uniforms.photo56={value:map};
  shader.vertexShader='varying vec3 at56;\nvarying vec3 face56;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 spot56=vec4(transformed,1.);vec3 turned56=objectNormal;
   #ifdef USE_INSTANCING
    spot56=instanceMatrix*spot56;turned56=mat3(instanceMatrix)*turned56;
   #endif
   at56=(modelMatrix*spot56).xyz;face56=mat3(modelMatrix)*turned56;`);
  shader.fragmentShader='varying vec3 at56;\nvarying vec3 face56;\nuniform sampler2D photo56;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n56=abs(normalize(face56));
   vec2 u56=n56.y>.7?at56.xz:(n56.x>n56.z?at56.yz:at56.yx);
   diffuseColor.rgb*=texture2D(photo56,u56/${tile.toFixed(3)}).rgb;`);
 };
 material.customProgramCacheKey=()=>'photo56-'+photo+tile;material.addEventListener('dispose',()=>map.dispose());return material;
}
/** One hardback: cloth on spine and boards, paper on the other three edges. */
function book(cloth,paper,row,w,h,d,matrix,spine=0){
 const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(),uv=g.attributes.uv,strip=v=>1-(row+1)/4+.008+v*(.25-.016);
 for(let i=0;i<36;i++){
  const face=Math.floor(i/6),u=uv.getX(i),v=uv.getY(i);
  if(face===2||face===3)uv.setXY(i,.14+u*.70,strip(.12+v*.76));
  else if(face===spine)uv.setXY(i,u,strip(v));
  else uv.setXY(i,u*(face<2?d:w)/.5,v*h/.32+row*.21);
 }
 const slice=(from,to)=>{const p=new THREE.BufferGeometry();for(const k of ['position','normal','uv']){const a=g.attributes[k];p.setAttribute(k,new THREE.BufferAttribute(a.array.slice(from*a.itemSize,to*a.itemSize),a.itemSize));}return p.applyMatrix4(matrix);};
 for(let face=0;face<6;face++)(face===2||face===3||face===spine?cloth:paper).push(slice(face*6,face*6+6));
 // The boards stand a little proud of the page block.
 for(const s of [-1,1]){const board=new THREE.BoxGeometry(w+.03,.016,d+.03).toNonIndexed(),q=board.attributes.uv;for(let i=0;i<36;i++)q.setXY(i,.14+q.getX(i)*.70,strip(.3+q.getY(i)*.4));board.translate(0,s*(h/2-.004),0);board.applyMatrix4(matrix);cloth.push(board);}
 g.dispose();
}
/** Two piles of old hardbacks carrying an atlas across the road. */
export function bookBridge56(track,landmark){
 const root=new THREE.Group();root.name='Ponte di libri 56';
 const p=track.sample((landmark.start+landmark.end)/2),half=.65+(track.extraWidth??0),length=landmark.end-landmark.start;
 const frame=new THREE.Matrix4().makeRotationY(-Math.atan2(p.ty,p.tx)).setPosition(p.x,p.z,p.y),o=new THREE.Object3D(),cloth=[],paper=[];
 let seed=71+(track.career?.id??0)*13;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const place=(x,y,z,turn,row,w,h,d,spine)=>{o.position.set(x,y,z);o.rotation.set(0,turn,0);o.updateMatrix();book(cloth,paper,row,w,h,d,frame.clone().multiply(o.matrix),spine);};
 for(const side of [-1,1])for(const pile of [-1,1]){
  let y=0,row=Math.floor(random()*4);
  while(y<1.17){const h=Math.min(1.225-y,.13+random()*.10);if(h<.05)break;const w=length*.47-random()*.16;
   place(pile*length*.25+(random()-.5)*.05,y+h/2,side*(half+.34+random()*.05),(random()-.5)*.05,row,w,h,.50+random()*.08,random()<.8?(pile<0?1:0):(side>0?5:4));y+=h;row=(row+1+Math.floor(random()*2))%4;}
 }
 // The atlas on top rests on both piles.
 place(0,1.305,0,.012,2,length*.98,.15,2*half+1.05,1);place(-length*.05,1.44,.03,-.05,0,length*.66,.11,2*half+.42,1);
 for(const [list,material]of [[cloth,finish('Tela dei libri 56','books',{roughness:.88})],[paper,finish('Pagine 56','pages',{roughness:.96,color:'#efe2c6'})]]){
  const g=mergeGeometries(list,false);list.forEach(x=>x.dispose());const m=new THREE.Mesh(g,material);m.name=material.name;m.castShadow=m.receiveShadow=true;root.add(m);
 }
 return root;
}
/** Chipped enamel plate that explains the road ahead. */
export function enamelSign56(route){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');if(!ctx?.fillText)return null;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 const draw=image=>{
  ctx.globalCompositeOperation='source-over';if(image)ctx.drawImage(image,0,0,512,512);else{ctx.fillStyle='#e8e4d6';ctx.fillRect(0,0,512,512);}
  ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.88;ctx.fillStyle=ctx.strokeStyle='#23211e';ctx.textAlign='center';ctx.font='700 58px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(route.lanes===1?'1 CORSIA':route.kind==='split'?'BIVIO':'2 CORSIE',256,446);
  ctx.lineWidth=20;ctx.lineCap='butt';ctx.lineJoin='round';
  const tips=new Set();for(const x of [116,206,306,396]){const to=route.lanes===1?256:x<256?198:314;ctx.beginPath();ctx.moveTo(x,372);ctx.bezierCurveTo(x,286,to,270,to,196);ctx.lineTo(to,132);ctx.stroke();tips.add(to);}
  for(const x of tips){ctx.beginPath();ctx.moveTo(x-34,142);ctx.lineTo(x,78);ctx.lineTo(x+34,142);ctx.closePath();ctx.fill();}
  ctx.globalAlpha=1;texture.needsUpdate=true;
 };
 draw(null);if(typeof Image!=='undefined'){const image=new Image();image.onload=()=>draw(image);image.src=url('sign');}
 return texture;
}
/** A scuffed leather football: twelve dark and twenty pale panels, sewn. */
export function leather56(){
 const g=(1+Math.sqrt(5))/2,n=Math.hypot(1,g),dark=[],pale=[];
 for(const a of [-1,1])for(const b of [-g,g])dark.push([0,a,b],[a,b,0],[b,0,a]);
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d(dark[i],dark[j])<2.1&&d(dark[j],dark[k])<2.1&&d(dark[i],dark[k])<2.1){const c=[0,1,2].map(m=>dark[i][m]+dark[j][m]+dark[k][m]),l=Math.hypot(...c);pale.push(c.map(v=>v/l));}}
 const vec=list=>list.map(p=>`vec3(${p.map(v=>v.toFixed(5)).join()})`).join();
 const m=new THREE.MeshStandardMaterial({name:'Cuoio cucito 56',roughness:.74,metalness:0,envMapIntensity:.7});
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 ball56;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nball56=position;');
  shader.fragmentShader=`varying vec3 ball56;
float grime56(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
float cloud56(vec3 p){vec3 f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
 return mix(mix(mix(grime56(p),grime56(p+e.yxx),f.x),mix(grime56(p+e.xyx),grime56(p+e.yyx),f.x),f.y),mix(mix(grime56(p+e.xxy),grime56(p+e.yxy),f.x),mix(grime56(p+e.xyy),grime56(p+e.yyy),f.x),f.y),f.z);}
`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 b56=normalize(ball56);float one56=-1.,two56=-1.,ink56=0.;
   vec3 d56[12]=vec3[12](${vec(dark.map(p=>p.map(v=>v/n)))});vec3 l56[20]=vec3[20](${vec(pale)});
   for(int i=0;i<12;i++){float q=dot(b56,d56[i])+.0165;if(q>one56){two56=one56;one56=q;ink56=1.;}else two56=max(two56,q);}
   for(int i=0;i<20;i++){float q=dot(b56,l56[i]);if(q>one56){two56=one56;one56=q;ink56=0.;}else two56=max(two56,q);}
   float dirt56=cloud56(b56*4.)*.6+cloud56(b56*13.)*.4;
   diffuseColor.rgb=mix(vec3(.60,.55,.46),vec3(.030,.028,.027),ink56)*(.62+.6*dirt56);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.07),smoothstep(.55,.85,dirt56)*.55);
   diffuseColor.rgb*=.30+.70*smoothstep(.0,.020,one56-two56);`);
 };
 m.customProgramCacheKey=()=>'leather56';return m;
}
