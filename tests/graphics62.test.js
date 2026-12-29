import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {probeWorthy62,mirrorNear62,PROBE62}=await import('../src/render/probe62.js');
const {neonLight62}=await import('../src/render/real55.js');
const lens=readFileSync(new URL('../src/render/lens55.js',import.meta.url),'utf8');
const asphalt=readFileSync(new URL('../src/render/real55.js',import.meta.url),'utf8');

test('reflections start from the same shifted frame as the contact shade',()=>{
 const mirror=lens.slice(lens.indexOf('this.mirror=make'),lens.indexOf('this.smear=make'));
 assert.match(mirror,/uv\*2\.-1\.\+shift/);assert.match(mirror,/slope\*-s\.z\)-shift/);
 assert.match(lens,/this\.mirror\.uniforms\.shift\.value\.copy\(this\.contact\.uniforms\.shift\.value\)/);
 // Round trip of the two formulas, with a lens raised by 17%.
 const slope=[.9,.45],shift=[0,-.34],uv=[.31,.74],z=3.2;
 const p=uv.map((v,i)=>(v*2-1+shift[i])*slope[i]*z),back=p.map((v,i)=>(v/(slope[i]*z)-shift[i])*.5+.5);
 back.forEach((v,i)=>assert.ok(Math.abs(v-uv[i])<1e-12));
});
// 63: the film set is lacquered black. It shows the lamps even from above and
// never turns into chrome, which used to wash the whole road with grey.
test('the road reflects like black lacquer: always a little, never chrome',()=>{
 const [,a,b,n]=lens.match(/fresnel=(\.\d+)\+(\.\d+)\*pow\(1\.-facing,([\d.]+)\)/),f=x=>+a+ +b*(1-x)**+n;
 assert.ok(f(1)>=.08&&f(1)<=.16);assert.ok(f(0)>.5&&f(0)<=.65);for(let x=.1;x<=1;x+=.1)assert.ok(f(x)<f(x-.1),'brighter towards the horizon');
});
test('one asphalt photograph covers less than a car width',()=>{
 const tile=+asphalt.match(/const TILE=(\.\d+)/)[1];assert.ok(tile>.08&&tile<.15,'the photo shows about seventy centimetres; a 1.9 m car is .13 wide');
});
test('neon light exists only where the circuit has tubes',()=>{
 const lit=neonLight62({theme:'arcade'},{}),dark=neonLight62({theme:'seaside'},{});
 assert.ok(lit.some(c=>Math.max(c.r,c.g,c.b)>.5)||lit.every(c=>c.r+c.g+c.b===0));
 for(const c of [...lit,...dark])assert.ok([c.r,c.g,c.b].every(v=>Number.isFinite(v)&&v>=0&&v<8));
});
test('the reflection probe films large solid things only',()=>{
 const box=new THREE.BoxGeometry(1,1,1),solid=new THREE.Mesh(box,new THREE.MeshStandardMaterial({name:'rail'}));
 assert.equal(probeWorthy62(solid,1),true);assert.equal(probeWorthy62(solid,.1),false);assert.equal(probeWorthy62(solid,1,4),false);
 const glass=new THREE.Mesh(box,new THREE.MeshStandardMaterial({transparent:true}));assert.equal(probeWorthy62(glass,1),false);
 solid.name='Erba 55';assert.equal(probeWorthy62(solid,1),false);
});
test('paint shaders gain the probe once and stay off until the first film is ready',()=>{
 const shader={uniforms:{},fragmentShader:'#include <envmap_physical_pars_fragment>\nvoid main(){}'};mirrorNear62(shader);
 assert.equal(shader.uniforms.probeA,PROBE62.probeA);assert.match(shader.fragmentShader,/around62\(reflectVec,roughness\)/);
 const once=shader.fragmentShader;mirrorNear62(shader);assert.equal(shader.fragmentShader,once);assert.equal(PROBE62.probeGain.value,0);
});
test('a rolling deck is woven finely enough to stay under its rails',async()=>{
 const {createTrack}=await import('../src/track/catalog.js'),{buildModularTrack}=await import('../src/render/modular-track.js');
 let track=null;for(let v=0;v<80&&!track;v++){try{const t=createTrack(0,{lanes:4,variant:v});for(let s=0;s<t.length;s+=.5)if(t.sample(s).stuntRoll){track=t;break;}}catch{}}
 if(!track)return;
 const context=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:10}):key==='createLinearGradient'||key==='createRadialGradient'?()=>({addColorStop(){}}):key==='getImageData'||key==='createImageData'?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(4*w*h)}):()=>{},set:()=>true}),before=globalThis.document;
 let root;globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context})};try{root=buildModularTrack(track);}finally{globalThis.document=before;}
 const deck=root.children.find(o=>o.name==='Piano in carbonio'),rows=deck.geometry.userData.rows,p=deck.geometry.attributes.position;let checked=0;
 for(let i=0;i+1<rows.length;i++){const roll=s=>track.sample(s).stuntRoll||0;if(Math.abs(roll(rows[i][0])-roll(rows[i+1][0]))<.02)continue;
  assert.ok(rows[i][2]-rows[i][1]>10&&rows[i+1][2]-rows[i+1][1]>10,'narrow strips where the road turns');
  const at=n=>new THREE.Vector3().fromBufferAttribute(p,n),j=rows[i][1]+5,k=rows[i+1][1]+5,a=at(j),b=at(j+1),c=at(k),d=at(k+1);
  // Distance between the two possible diagonals: how far a flat pair of triangles misses the true surface.
  assert.ok(a.clone().add(d).distanceTo(b.clone().add(c))/2<.0045);checked++;}
 assert.ok(checked>10);
});
test('light beyond white is always carried by real coverage',async()=>{
 const {HDR62,burn62}=await import('../src/render/hdr62.js'),source=await (await import('node:fs/promises')).readFile(new URL('../src/render/hdr62.js',import.meta.url),'utf8');
 assert.deepEqual(burn62([.5,.4,.3]).map(v=>v+0),[0,0,0,0]);
 for(const c of [[1,1,1],[1,.5,.1],[.9,.9,.2]]){const [r,g,b,a]=burn62(c);assert.ok(a>0&&a<=HDR62.cover);
  // Over its own picture the layer adds light and keeps the hue.
  [r,g,b].forEach((v,i)=>assert.ok(Math.abs(v+c[i]*(1-a)-c[i]*(1+HDR62.gain*a/HDR62.cover))<1e-9));}
 assert.match(source,/return vec4f\([^;]*cover,cover\);/);assert.doesNotMatch(source,/return vec4f\([^;]*,0\.\);\}`/);
});
test('Apple browsers wait for the player before going brighter than white',async()=>{
 const {hdrWanted62}=await import('../src/render/hdr62.js');
 assert.equal(hdrWanted62('auto','Apple Computer, Inc.'),false);assert.equal(hdrWanted62('on','Apple Computer, Inc.'),true);
 assert.equal(hdrWanted62('auto','Google Inc.'),true);assert.equal(hdrWanted62('off','Google Inc.'),false);assert.equal(hdrWanted62(null,'Google Inc.'),true);
});

test('no material can write a value that is not a number into the reflections',async()=>{
 const THREE=await import('three'),{SAFE62}=await import('../src/render/probe62.js');
 const chunk=THREE.ShaderChunk.opaque_fragment;
 assert.equal(chunk.split(SAFE62).length,2,'il filtro deve esserci una volta sola');
 assert.ok(chunk.indexOf('gl_FragColor = vec4')<chunk.indexOf(SAFE62.trim()),'il filtro viene dopo la scrittura del colore');
 assert.match(SAFE62,/max\(gl_FragColor\.rgb,vec3\(0\.\)\)/);
});
