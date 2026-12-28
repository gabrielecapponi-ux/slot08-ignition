// node scripts/art/meshopt61.mjs <gltfpack>: packs the nine bodies with
// meshoptimizer and gives back the mesh names, which the game reads.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const tool=process.argv[2],at=name=>fileURLToPath(new URL('../../assets/'+name,import.meta.url));
const parse=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
for(let id=0;id<9;id++){
 const from=at('fleet-'+id+'.glb'),to=at('mesh61/fleet-'+id+'.glb'),raw=to+'.tmp.glb';
 execFileSync(tool,['-i',from,'-o',raw,'-noq','-kn','-km','-ke','-kv','-cc']);
 const a=parse(readFileSync(from)),b=readFileSync(raw),d=parse(b),names=new Map(a.nodes.filter(n=>n.mesh!=null).map(n=>[n.name,a.meshes[n.mesh].name]));
 for(const n of d.nodes)if(n.mesh!=null&&names.has(n.name))d.meshes[n.mesh].name=names.get(n.name);
 const text=Buffer.from(JSON.stringify(d)),json=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]),rest=b.subarray(20+b.readUInt32LE(12)),head=Buffer.from(b.subarray(0,20));
 head.writeUInt32LE(20+json.length+rest.length,8);head.writeUInt32LE(json.length,12);writeFileSync(to,Buffer.concat([head,json,rest]));rmSync(raw);
 console.log(id,readFileSync(from).length,'→',readFileSync(to).length);
}
