// forge63.mjs <in.bin> <triangles> <error> <out.bin>: welded surface in, light surface out.
// in/out: u32 vertices, u32 indices, f32 xyz, f32 normals, u32 index
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier as M} from './meshopt_simplifier.mjs';
await M.ready;const b=readFileSync(process.argv[2]),n=b.readUInt32LE(0),m=b.readUInt32LE(4),buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const uv=process.argv[6]==='uv',w=uv?32:24,P=new Float32Array(buf,8,n*3),N=new Float32Array(buf,8+n*12,n*3),I=new Uint32Array(buf,8+n*w,m),U=uv?new Float32Array(buf,8+n*24,n*2):null;
// Skin coordinates count too: a point may leave only if the picture stays put.
const K=uv?5:3,Q=new Float32Array(n*K);for(let i=0;i<n;i++){Q.set(N.subarray(i*3,i*3+3),i*K);if(uv)Q.set(U.subarray(i*2,i*2+2),i*K+3);}
const [out,err]=M.simplifyWithAttributes(I,P,3,Q,K,uv?[.4,.4,.4,3,3]:[.55,.55,.55],null,Math.round(+process.argv[3])*3,+process.argv[4],['Prune']);
const map=new Int32Array(n).fill(-1),used=[];const J=out.map(i=>{if(map[i]<0){map[i]=used.length;used.push(i);}return map[i];});
const o=Buffer.alloc(8+used.length*w+J.length*4);o.writeUInt32LE(used.length,0);o.writeUInt32LE(J.length,4);used.forEach((v,i)=>{for(let k=0;k<3;k++){o.writeFloatLE(P[v*3+k],8+i*12+k*4);o.writeFloatLE(N[v*3+k],8+used.length*12+i*12+k*4);}});if(uv)used.forEach((v,i)=>{for(let k=0;k<2;k++)o.writeFloatLE(U[v*2+k],8+used.length*24+i*8+k*4);});J.forEach((v,i)=>o.writeUInt32LE(v,8+used.length*w+i*4));
writeFileSync(process.argv[5],o);console.log('SEMPLICE',I.length/3,'->',J.length/3,'errore',err.toFixed(5));
