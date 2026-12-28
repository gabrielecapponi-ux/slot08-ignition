// Walking routes for the animals of every career circuit.
//   node scripts/nav61.mjs <compiled scripts/nav61.cpp>
// The obstacles are the real ones: road, pit lane, every prop of both quality
// tiers, corner crates and the built landmarks. Recast finds where an animal
// fits; Detour walks it around things. The game only follows the result.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
register('./three-test-loader.mjs',import.meta.url);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:8,height:8,close(){}});globalThis.ProgressEvent??=class{constructor(t,v){Object.assign(this,v);}};
const THREE=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {createTrack}=await import('../src/track/catalog.js'),{WORLDS61}=await import('../src/render/walkers61.js'),{assembleWorldDetail51}=await import('../src/render/world-detail51.js');
const {createLandscape}=await import('../src/track/landscape.js'),{stackSites61}=await import('../src/physics/solid61.js'),{obstacles61}=await import('./obstacles61.mjs');
const {CAREER_COURSES}=await import('../src/track/career50.js');
let text='';const packs=new Map();
const pack=async file=>{if(!packs.has(file))packs.set(file,Uint8Array.from(gunzipSync(await readFile(new URL('../assets/'+file,import.meta.url)))));return(await new GLTFLoader().parseAsync(packs.get(file).buffer,'')).scene;};
for(const course of CAREER_COURSES){
 const entry=WORLDS61[course.playground];if(!entry)continue;
 const track=createTrack(0,{lanes:4,career:course.id}),polys=await obstacles61(track,{pack,assembleWorldDetail51,createLandscape,stackSites61,THREE}),b=track.bounds,m=track.theme==='underwater'?9:5,seen=[];
 const cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,r=Math.hypot((b.maxX-b.minX)/2,(b.maxY-b.minY)/2)+2.4;
 if(track.theme==='underwater')for(let i=0;i<120;i++){const a=i/120*Math.PI*2;seen.push(cx+Math.cos(a)*(r+1.6),cy+Math.sin(a)*(r+1.6));}
 else for(let s=0;s<track.length;s+=.5){const p=track.sample(s);if(Math.abs(p.z)>.6)continue;for(const side of[-1,1]){const d=1.6+(track.extraWidth??0);seen.push(p.x+p.nx*d*side,p.y+p.ny*d*side);}}
 text+=['C',course.id,course.id*977+61,b.minX-m,b.minY-m,b.maxX+m,b.maxY+m,entry.reduce((n,e)=>n+e.count,0),polys.length].join(' ')+'\n';
 for(const p of polys)text+='P '+p.length/2+' '+p.map(v=>v.toFixed(3)).join(' ')+'\n';text+='A '+seen.length/2+' '+seen.map(v=>v.toFixed(2)).join(' ')+'\n';
}
const run=spawnSync(process.argv[2],{input:text,encoding:'utf8',maxBuffer:1<<28});console.error(run.stderr);if(run.status)process.exit(run.status??1);
const routes={};for(const line of run.stdout.trim().split('\n')){const [,id,,...v]=line.split(' ');(routes[id]??=[]).push(v.map(Number));}
await mkdir(new URL('../assets/nav61/',import.meta.url),{recursive:true});await writeFile(new URL('../assets/nav61/routes.json',import.meta.url),JSON.stringify(routes));
console.log(Object.keys(routes).length,'circuiti',Object.values(routes).flat().length,'percorsi');
