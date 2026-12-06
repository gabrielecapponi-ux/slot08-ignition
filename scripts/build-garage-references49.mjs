// Deterministic CPU stills of the real workshop49 GLB. No new model or WebGL context.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {register} from 'node:module';
register('./three-test-loader.mjs',import.meta.url);
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {benchView}=await import('../src/render/part-bench.js');
const source=new URL('../assets/workshop49/parts.glb.gz',import.meta.url),bytes=await readFile(source);
const kit=new AssetKit().ingest(await parseCompressedKit(bytes));kit.useWorkshopParts();
const width=768,height=288,tileW=96,tileH=72,folder=new URL('../assets/garage49/',import.meta.url);await mkdir(folder,{recursive:true});
const categories=['motor','grip','brake','brush','gearing','diffuser'],selected=process.argv.slice(2);
if(selected.some(key=>!categories.includes(key)))throw new Error('Choose a mechanical category: '+categories.join(', '));
const records=selected.length?JSON.parse(await readFile(new URL('manifest.json',folder),'utf8')).files.filter(record=>!selected.includes(record.file.replace('.webp',''))):[];
for(const key of selected.length?[...new Set(selected)]:categories){
 const pixels=new Uint8ClampedArray(width*height*4);
 for(let level=0;level<=30;level++){
  let tile;const canvas={width:tileW,height:tileH,getContext:()=>({clearRect(){},createImageData:()=>({width:tileW,height:tileH,data:new Uint8ClampedArray(tileW*tileH*4)}),putImageData(image){tile=image.data;}})};
  const result=benchView(canvas,{kit},{chassis:0,appearance:{},upgrades:{[key]:level}},key);
  if(result.pixels<50)throw Error(key+' '+level+' empty');
  const x=(level%8)*tileW,y=Math.floor(level/8)*tileH;
  for(let row=0;row<tileH;row++)pixels.set(tile.subarray(row*tileW*4,(row+1)*tileW*4),((y+row)*width+x)*4);
 }
 const target=new URL(key+'.webp',folder),encoded=spawnSync('python3',['-c','import sys; from PIL import Image; Image.frombytes("RGBA",(int(sys.argv[1]),int(sys.argv[2])),sys.stdin.buffer.read()).save(sys.argv[3],format="WEBP",quality=88)',String(width),String(height),target.pathname],{input:Buffer.from(pixels),maxBuffer:1024*1024});
 if(encoded.status)throw Error(encoded.stderr.toString());
 const data=await readFile(target);records.push({file:key+'.webp',bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
kit.destroy();
records.sort((a,b)=>categories.indexOf(a.file.replace('.webp',''))-categories.indexOf(b.file.replace('.webp','')));
await writeFile(new URL('manifest.json',folder),JSON.stringify({source:'assets/workshop49/parts.glb.gz',sourceSHA256:createHash('sha256').update(bytes).digest('hex'),generator:'scripts/build-garage-references49.mjs',renderer:'CPU depth-tested smooth vertex shading; authored GLB49 levels, electrical brake controllers without cosmetic wheel pads',mounting:'src/render/assembly48.js',mountingSHA256:createHash('sha256').update(await readFile(new URL('../src/render/assembly48.js',import.meta.url))).digest('hex'),width,height,columns:8,rows:4,levels:[0,30],decodedBytesPerAtlas:width*height*4,files:records},null,2)+'\n');
console.log(JSON.stringify({totalBytes:records.reduce((n,r)=>n+r.bytes,0),records}));
