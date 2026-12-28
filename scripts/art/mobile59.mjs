// node scripts/art/mobile59.mjs <gltfpack> <work dir> <world...>: phone version of
// the six worlds of version 59. Every object is reduced on its own to the same
// budget (meshoptimizer), from the full model: no second bake, no torn surfaces.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const [,,tool,work,...worlds]=process.argv,FULL=5800;
const at=n=>fileURLToPath(new URL('../../assets/worlds59/'+n,import.meta.url));
const open=b=>{const n=b.readUInt32LE(12);return{j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};};
const pack=(j,parts)=>{let size=0;const out=[];j.bufferViews.forEach((v,k)=>{const pad=(4-size%4)%4;out.push(Buffer.alloc(pad),parts[k]);v.byteOffset=size+pad;v.byteLength=parts[k].length;v.buffer=0;size=v.byteOffset+parts[k].length;});
 const tail=(4-size%4)%4;out.push(Buffer.alloc(tail));size+=tail;j.buffers=[{byteLength:size}];
 const text=Buffer.from(JSON.stringify(j)),json=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]),head=Buffer.alloc(20),mid=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+size,8);head.writeUInt32LE(json.length,12);head.write('JSON',16);mid.writeUInt32LE(size,0);mid.write('BIN\0',4);return Buffer.concat([head,json,mid,...out]);};
const view=(d,k)=>{const v=d.j.bufferViews[k],o=v.byteOffset||0;return d.bin.subarray(o,o+v.byteLength);};
const triangles=(j,m)=>m.primitives.reduce((t,p)=>t+j.accessors[p.indices].count/3,0);
for(const world of worlds){
 const GOAL=world==='underwater'?4550:FULL,LIMIT=GOAL*1.09;
 const full=open(gunzipSync(readFileSync(at(world+'.glb.gz')))),out={...structuredClone(full.j),meshes:[],accessors:[],bufferViews:[],nodes:[],extensionsUsed:full.j.extensionsUsed?.filter(e=>e==='EXT_texture_webp')},parts=[],report=[];
 out.nodes=structuredClone(full.j.nodes);
 full.j.nodes.forEach((node,index)=>{
  if(node.mesh==null)return;
  const file=path.join(work,world+'-'+index),mesh=full.j.meshes[node.mesh],lone={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:node.name,mesh:0}],materials:[{name:'M'}],accessors:[],bufferViews:[]},bytes=[];
  const take=k=>{const a={...full.j.accessors[k]};bytes.push(view(full,a.bufferView));lone.bufferViews.push({...full.j.bufferViews[a.bufferView]});a.bufferView=bytes.length-1;lone.accessors.push(a);return bytes.length-1;};
  lone.meshes=[{name:mesh.name,primitives:mesh.primitives.map(p=>({attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,take(v)])),indices:take(p.indices),material:0}))}];
  writeFileSync(file+'.glb',pack(lone,bytes));
  const all=triangles(full.j,mesh);let share=Math.min(1,GOAL/all),best=null;
  for(const [error] of [['0.03'],['0.06']]){for(let n=0;n<3;n++){
    execFileSync(tool,['-i',file+'.glb','-o',file+'-si.glb','-noq','-kn','-km','-ke','-kv','-si',share.toFixed(4),'-se',error]);
    best=open(readFileSync(file+'-si.glb'));const got=triangles(best.j,best.j.meshes[0]);if(got<=LIMIT||n===2)break;share*=.9*GOAL/got;if(share<.02)break;}
   if(triangles(best.j,best.j.meshes[0])<=LIMIT)break;share=Math.min(1,GOAL/all);}
  const got=triangles(best.j,best.j.meshes[0]);report.push(node.name.replace('W51_','')+' '+got);
  const bring=k=>{const a={...best.j.accessors[k]};const v=best.j.bufferViews[a.bufferView],stride=v.byteStride,kind={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]*{5121:1,5123:2,5125:4,5126:4,5120:1,5122:2}[a.componentType],src=view(best,a.bufferView),step=stride||kind,from=a.byteOffset||0,flat=Buffer.alloc(kind*a.count);
   for(let i=0;i<a.count;i++)src.copy(flat,i*kind,from+i*step,from+i*step+kind);delete a.byteOffset;parts.push(flat);out.bufferViews.push({target:v.target});a.bufferView=parts.length-1;out.accessors.push(a);return out.accessors.length-1;};
  out.meshes.push({name:mesh.name,primitives:best.j.meshes[0].primitives.map((p,i)=>({attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,bring(v)])),indices:bring(p.indices),material:mesh.primitives[Math.min(i,mesh.primitives.length-1)].material}))});
  out.nodes[index].mesh=out.meshes.length-1;
 });
 (full.j.images||[]).forEach((image,k)=>{const file=path.join(work,world+'-img'+k);writeFileSync(file+'.webp',view(full,image.bufferView));
  const [w,h]=execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=p=0',file+'.webp']).toString().trim().split(',').map(Number);
  execFileSync('cwebp',['-quiet','-q','66','-resize',w/2,h/2,file+'.webp','-o',file+'-m.webp']);parts.push(readFileSync(file+'-m.webp'));out.bufferViews.push({});out.images[k].bufferView=parts.length-1;});
 const bytes=pack(out,parts);writeFileSync(at(world+'-mobile.glb'),bytes);writeFileSync(at(world+'-mobile.glb.gz'),gzipSync(bytes,{level:9}));
 console.log(world,(bytes.length/1e6).toFixed(2)+' MB',report.join(' '));
}
