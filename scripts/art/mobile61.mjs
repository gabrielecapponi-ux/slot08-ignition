// node scripts/art/mobile61.mjs <gltfpack> <work dir>: phone version of the two
// photographed rooms. Same surfaces and colours as the full model, half the
// triangles (meshoptimizer) and half the picture size, instead of a new bake.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const [,,tool,work]=process.argv,at=n=>fileURLToPath(new URL('../../assets/worlds56/'+n,import.meta.url));
const open=b=>{const n=b.readUInt32LE(12);return{j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};};
for(const world of['playroom','garden']){
 const from=at(world+'.glb'),raw=path.join(work,world+'-si.glb');
 execFileSync(tool,['-i',from,'-o',raw,'-noq','-kn','-km','-ke','-kv','-si',world==='garden'?'0.42':'0.55','-se',world==='garden'?'0.04':'0.02']);
 const a=open(readFileSync(from)).j,{j,bin}=open(readFileSync(raw)),names=new Map(a.nodes.filter(n=>n.mesh!=null).map(n=>[n.name,a.meshes[n.mesh].name]));
 for(const n of j.nodes)if(n.mesh!=null&&names.has(n.name))j.meshes[n.mesh].name=names.get(n.name);
 const swap=new Map();
 (j.images||[]).forEach((im,k)=>{
  const v=j.bufferViews[im.bufferView],file=path.join(work,world+'-'+k),o=v.byteOffset||0;writeFileSync(file+'.webp',bin.subarray(o,o+v.byteLength));
  const [w,h]=execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','csv=p=0',file+'.webp']).toString().trim().split(',').map(Number);
  execFileSync('cwebp',['-quiet','-q','76','-resize',w/2,h/2,file+'.webp','-o',file+'-m.webp']);swap.set(im.bufferView,readFileSync(file+'-m.webp'));
 });
 let size=0;const parts=[];
 j.bufferViews.forEach((v,k)=>{const o=v.byteOffset||0,d=swap.get(k)??bin.subarray(o,o+v.byteLength),pad=(4-size%4)%4;parts.push(Buffer.alloc(pad),d);v.byteOffset=size+pad;v.byteLength=d.length;v.buffer=0;size=v.byteOffset+d.length;});
 const tail=(4-size%4)%4;parts.push(Buffer.alloc(tail));size+=tail;j.buffers=[{byteLength:size}];
 const text=Buffer.from(JSON.stringify(j)),json=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]),head=Buffer.alloc(20),mid=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+size,8);head.writeUInt32LE(json.length,12);head.write('JSON',16);mid.writeUInt32LE(size,0);mid.write('BIN\0',4);
 const out=Buffer.concat([head,json,mid,...parts]);writeFileSync(at(world+'-mobile.glb'),out);writeFileSync(at(world+'-mobile.glb.gz'),gzipSync(out,{level:9}));
 const tri=x=>x.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+x.accessors[p.indices].count/3,0),0);
 console.log(world,tri(a),'→',tri(j),'triangoli',(out.length/1e6).toFixed(2)+' MB',j.extensionsUsed?.join(' '),'nomi',j.meshes.map(m=>m.name).join(' '));
}
