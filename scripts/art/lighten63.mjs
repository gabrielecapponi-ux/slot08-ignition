// node scripts/art/lighten63.mjs <from.glb> <to.glb> <phone|full>
// Lightens a car without denting it. The simplifier keeps a subset of the
// artist's own vertices, each with its own normal, so a reflection runs over the
// light body exactly as over the original. What nobody sees pays for the skin:
// each part has a tolerance in millimetres of a real car (4.4 m long) and in
// degrees of surface direction.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier as simplifier} from './meshopt_simplifier.mjs';
await simplifier.ready;
const [,,from,to,kind='phone']=process.argv,phone=kind==='phone',MM=.291/4400;
// [millimetres, degrees, most triangles]
const RULES=[
 [/^GT_(body|roof|LDoorRot|RDoorRot|Hatch)$/,phone?[.5,.6,26000]:[.1,.16,62000]],
 [/^GT_(glazing|BodyPanelsColor2|FrontMesh|BodyDoor.Color2)/,phone?[.6,.7,6000]:[.1,.15,30000]],
 [/^GT_(tail|Tail|headlight|optical|StopLamp|Winker|BodyHoodTopgrill|taillight)/,phone?[1.4,4,2000]:[.4,1.2,10000]],
 [/^GT_wheel_spoke|^GT_alloy_barrel|^GT_alloy_hub/,phone?[2.5,7,6500]:[.8,3,24000]],
 [/^GT_tyre$/,phone?[2.5,5,5000]:[.8,2,16000]],
 [/^GT_(alloy_disc|brake_caliper)/,phone?[7,20,1000]:[2,7,5000]],
 [/Wiper/,phone?[6,25,420]:[2,9,2400]],
 [/Mirror|wing|Gasket|trim|Trim|Handle|projector|tailpipe|locator/,phone?[2,6,900]:[.7,2.5,5000]],
 [/^GT_(Interior|cockpit|seat|dashboard|steering|Pedal|floor)/i,phone?[10,25,800]:[3,9,7000]],
 [/./,phone?[8,22,420]:[2.5,8,2400]]
];
const SKIN=/body|roof|Door|glazing|Hatch|Panels|tyre|wheel|barrel/;
const KIND={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},WIDTH={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const raw=readFileSync(from),n=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n);
const read=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=KIND[a.componentType],w=WIDTH[a.type],at=(v.byteOffset||0)+(a.byteOffset||0),out=new T(a.count*w);if(v.byteStride&&v.byteStride!==w*T.BYTES_PER_ELEMENT)throw Error('stride');new Uint8Array(out.buffer).set(bin.subarray(at,at+out.byteLength));return out;};
const accessors=[],views=[],chunks=[];let size=0;
const write=(data,type,target,extra={})=>{const pad=(4-size%4)%4;chunks.push(Buffer.alloc(pad),Buffer.from(data.buffer,data.byteOffset,data.byteLength));size+=pad;views.push({buffer:0,byteOffset:size,byteLength:data.byteLength,target});size+=data.byteLength;accessors.push({bufferView:views.length-1,componentType:data instanceof Float32Array?5126:data instanceof Uint16Array?5123:5125,count:data.length/WIDTH[type],type,...extra});return accessors.length-1;};
// Trade marks of a real maker never enter the game: the emblem at the tail, the
// lettering on the deck, the nose badge, the shields and the yellow hub caps.
const MARKS=[[-.1412,-.1386,.0555,.0630,.0030],[-.1224,-.1149,.0610,.0673,.0076],[.1600,.1646,.0400,.0426,.0020]];
const branded=doc.materials.some(m=>/Ferrari/i.test(m.name));let cut=0;
if(branded){
 const metal=doc.materials.findIndex(m=>m.name==='MAT_forged_aluminium'),gone=new Set(doc.nodes.flatMap((x,i)=>/GT_factory_badges/.test(x.name)?[i]:[]));
 for(const x of doc.nodes)if(x.children)x.children=x.children.filter(i=>!gone.has(i));
 for(const x of doc.nodes)if(gone.has(doc.nodes.indexOf(x)))delete x.mesh;
 for(const m of doc.meshes)for(const q of m.primitives)if(/Ferrari/i.test(doc.materials[q.material].name))q.material=metal;
 doc.materials.forEach((m,i)=>{if(/Ferrari/i.test(m.name))m.name='MAT_unused_'+i;});
 // Removing the empty nodes for good keeps the scene free of ghosts.
 const keep=doc.nodes.map((_,i)=>i).filter(i=>!gone.has(i)),at=new Map(keep.map((a,b)=>[a,b])),meshes=[...new Set(keep.map(i=>doc.nodes[i].mesh).filter(m=>m!=null))].sort((a,b)=>a-b);
 doc.nodes=keep.map(i=>doc.nodes[i]);for(const x of doc.nodes){if(x.children)x.children=x.children.map(i=>at.get(i));if(x.mesh!=null)x.mesh=meshes.indexOf(x.mesh);}
 for(const sc of doc.scenes)sc.nodes=sc.nodes.map(i=>at.get(i));doc.meshes=meshes.map(i=>doc.meshes[i]);
}
let before=0,after=0;const rows=[];
for(const mesh of doc.meshes){
 const [mm,deg,most]=RULES.find(([r])=>r.test(mesh.name.replace(/_compact$/,'')))[1];const total=mesh.primitives.reduce((s,p)=>s+doc.accessors[p.indices].count/3,0);let mine=0;
 for(const p of mesh.primitives){
  let index=Uint32Array.from(read(p.indices)),position=read(p.attributes.POSITION),normal=read(p.attributes.NORMAL);
  if(branded&&/reflector/.test(mesh.name)){const all=index.length;index=index.filter((_,i)=>{const t=i-i%3,c=[0,1,2].map(k=>(position[index[t]*3+k]+position[index[t+1]*3+k]+position[index[t+2]*3+k])/3);return !MARKS.some(m=>c[0]>m[0]&&c[0]<m[1]&&c[1]>m[2]&&c[1]<m[3]&&Math.abs(c[2])<m[4]);});cut+=(all-index.length)/3;}
  const count=index.length;before+=count/3;
  const extent=simplifier.getScale(position,3),error=mm*MM/extent,weight=error/(deg*Math.PI/180),limit=Math.max(1,most*count/3/total)|0;
  // Pruning drops loose specks, but a wheel is made of loose spokes: only take it
  // when nearly all of the part survives. Whole parts never disappear.
  const tyre=/tyre|wheel_spoke/.test(mesh.name)?['Permissive']:[];
  const pass=(target,e,flags=tyre)=>simplifier.simplifyWithAttributes(index,position,3,normal,3,[weight,weight,weight],null,target*3,e,flags)[0];
  let out=pass(0,error);
  if(out.length/3>limit)out=pass(limit,1);
  if(out.length/3>limit*1.15){const trimmed=pass(limit,mm*MM*6/extent,['Prune']);if(trimmed.length/3>limit*.6)out=trimmed;}
  if(out.length/3>limit*1.15){const [loose]=simplifier.simplifySloppy(index,position,3,null,limit*3,1);if(!SKIN.test(mesh.name)&&loose.length/3>limit*.5)out=loose;}
  if(!out.length)out=index;
  const [remap,unique]=simplifier.compactMesh(out),P=new Float32Array(unique*3),N=new Float32Array(unique*3);
  remap.forEach((b,a)=>{if(b===0xffffffff||b<0)return;for(let k=0;k<3;k++){P[b*3+k]=Math.round(position[a*3+k]*1e5)/1e5;N[b*3+k]=normal[a*3+k];}});
  // Rounding can flatten a sliver or lay two faces on each other: one stays.
  {const faces=new Set(),kept=[];for(let t=0;t<out.length;t+=3){const ids=[out[t],out[t+1],out[t+2]],v=ids.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]),u=[0,1,2].map(k=>v[1][k]-v[0][k]),w=[0,1,2].map(k=>v[2][k]-v[0][k]);
   if((u[1]*w[2]-u[2]*w[1])**2+(u[2]*w[0]-u[0]*w[2])**2+(u[0]*w[1]-u[1]*w[0])**2<=1e-24)continue;const key=v.map(q=>q.map(c=>Math.round(c*1e5)).join()).sort().join('|');if(faces.has(key))continue;faces.add(key);kept.push(...ids);}if(kept.length)out=Uint32Array.from(kept);}
  // A point left on a folded edge may look away from the face it now shades, and
  // would sparkle: there, and only there, the surface decides.
  const S=new Float64Array(unique*3);for(let t=0;t<out.length;t+=3){const [a,b,c]=[out[t]*3,out[t+1]*3,out[t+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k]),f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of [a,b,c])for(let k=0;k<3;k++)S[i+k]+=f[k];}
  for(let i=0;i<unique*3;i+=3){const l=Math.hypot(S[i],S[i+1],S[i+2]),m=Math.hypot(N[i],N[i+1],N[i+2])||1;for(let k=0;k<3;k++)N[i+k]/=m;if(l>1e-14&&(N[i]*S[i]+N[i+1]*S[i+1]+N[i+2]*S[i+2])/l<.15)for(let k=0;k<3;k++)N[i+k]=S[i+k]/l;}
  const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];P.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v);});
  p.attributes={POSITION:write(P,'VEC3',34962,{min,max}),NORMAL:write(N,'VEC3',34962)};p.indices=write(unique<65536?Uint16Array.from(out):Uint32Array.from(out),'SCALAR',34963);mine+=out.length/3;
 }
 after+=mine;rows.push([mesh.name,total,mine]);
}
doc.accessors=accessors;doc.bufferViews=views;const tail=(4-size%4)%4;chunks.push(Buffer.alloc(tail));size+=tail;doc.buffers=[{byteLength:size}];
const text=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]),head=Buffer.alloc(20),mid=Buffer.alloc(8);
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+size,8);head.writeUInt32LE(json.length,12);head.write('JSON',16);mid.writeUInt32LE(size,0);mid.write('BIN\0',4);
writeFileSync(to,Buffer.concat([head,json,mid,...chunks]));
if(branded)console.log('marchi tolti:',cut,'triangoli');
console.log(kind,from.split('/').pop(),before,'→',after,(28+json.length+size)/1e6|0,'MB',rows.sort((a,b)=>b[2]-a[2]).slice(0,9).map(r=>r[0].slice(3)+' '+r[1]+'→'+r[2]).join(', '));
