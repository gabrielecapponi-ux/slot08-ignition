// Pixel/ownership report of every current real kit state, with no GPU context.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
register('./three-test-loader.mjs',import.meta.url);
const {AssetKit,parseCompressedKit}=await import('../src/render/asset-kit.js');
const {benchView}=await import('../src/render/part-bench.js');
const bytes=await readFile(process.argv[2]??new URL('../assets/workshop49/parts.glb.gz',import.meta.url)),kit=new AssetKit().ingest(await parseCompressedKit(bytes));kit.useWorkshopParts();
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
let disposed=0;const geos=new Set();for(const root of kit.items.values())root.traverse(n=>{if(n.isMesh)geos.add(n.geometry);});geos.forEach(g=>g.addEventListener('dispose',()=>disposed++));
const width=256,height=192,records=[],groups=[],familyPixels=new Map();
for(const [kind,keys,first,last] of [['mechanical',['motor','grip','brake','brush','gearing','diffuser'],0,30],['exterior',['wing','wheels','hood','aero','lights','exhaust'],1,10]]){
 for(const key of keys){
  const hashes=new Set();let minPixels=Infinity,maxMilliseconds=0;
  for(let level=first;level<=last;level++){
   let pixels;const c={width,height,getContext:()=>({clearRect(){},createImageData:()=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(image){pixels=image.data;}})};
   const car={chassis:0,appearance:kind==='exterior'?{[key]:level}:{},upgrades:kind==='mechanical'?{[key]:level}:{}};
   const start=performance.now(),result=benchView(c,{kit},car,key),milliseconds=performance.now()-start;
   if(result.status!=='ready'||result.pixels<100)throw Error(key+'/'+level+' empty');
   let actual=0,left=width,top=height,right=0,bottom=0;
   for(let p=0;p<width*height;p++)if(pixels[p*4+3]){actual++;const x=p%width,y=Math.floor(p/width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   if(actual!==result.pixels||left<1||top<1||right>=width-1||bottom>=height-1)throw Error(key+'/'+level+' clipped/mismatched');
   if(kind==='mechanical'&&[0,3,8,13,18,23,28].includes(level))familyPixels.set(key+'/'+level,pixels.slice());
   const hash=sha(pixels);hashes.add(hash);minPixels=Math.min(minPixels,actual);maxMilliseconds=Math.max(maxMilliseconds,milliseconds);
   records.push({kind,key,level,pixels:actual,coverage:actual/(width*height),bounds:[left,top,right,bottom],milliseconds:Number(milliseconds.toFixed(3)),sha256:hash});
  }
  if(hashes.size!==last-first+1)throw Error(key+' duplicate images');
  groups.push({kind,key,states:last-first+1,uniqueImages:hashes.size,minPixels,maxMilliseconds:Number(maxMilliseconds.toFixed(3))});
 }
}
if(disposed)throw Error('Shared geometry disposed by macro');
const differences=[];for(const key of ['motor','grip','brake','brush','gearing','diffuser']){const levels=[0,3,8,13,18,23,28];for(let i=1;i<levels.length;i++){const a=familyPixels.get(key+'/'+levels[i-1]),b=familyPixels.get(key+'/'+levels[i]);let union=0,mask=0,changed=0;for(let j=0;j<a.length;j+=4){if(a[j+3]||b[j+3])union++;if(!!a[j+3]!==!!b[j+3])mask++;if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])+Math.abs(a[j+3]-b[j+3])>60)changed++;}differences.push({key,from:levels[i-1],to:levels[i],silhouetteDifference:mask/union,pixelDifference:changed/union});}}
const times=records.map(r=>r.milliseconds).sort((a,b)=>a-b),report={generator:'scripts/probe-parts49.mjs',source:process.argv[2]??'assets/workshop49/parts.glb.gz',sourceSHA256:sha(bytes),rasterSHA256:sha(await readFile(new URL('../src/render/software-raster.js',import.meta.url))),dimensions:[width,height],renderer:'CPU vertex-lighting preview with depth-tested alpha and limited cavity occlusion; no path tracing',states:records.length,uniqueImages:new Set(records.map(r=>r.sha256)).size,sharedGeometryDisposed:disposed,medianMilliseconds:times[Math.floor(times.length/2)],p95Milliseconds:times[Math.floor(times.length*.95)],groups,familyDifferences:differences,records};
await writeFile(new URL('../docs/parts49-render-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');kit.destroy();
console.log(JSON.stringify({familyDifferences:differences,states:report.states,uniqueImages:report.uniqueImages,medianMilliseconds:report.medianMilliseconds,p95Milliseconds:report.p95Milliseconds,sharedGeometryDisposed:report.sharedGeometryDisposed}));
