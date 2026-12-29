import './helpers/textures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
import {encodeStandaloneAsset,embedStandaloneAsset,embedStandaloneHTMLAsset} from '../scripts/standalone.mjs';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {VehicleModels}=await import('../src/render/vehicle-models.js');
const moduleURL=new URL('../src/render/vehicle-models.js',import.meta.url),original=await readFile(moduleURL,'utf8');
let packed=original;
const bytes=[],urls=[];
for(let id=0;id<9;id++){
 let file=new URL('../assets/fleet-'+id+'.glb',import.meta.url);
 if(process.env.FLEET_PACK_DIR)for(const dir of process.env.FLEET_PACK_DIR.split(':')){const staged=dir+'/fleet-'+id+'.glb';try{await access(staged);file=staged;break;}catch{}}
 bytes[id]=await readFile(file);urls[id]=encodeStandaloneAsset(bytes[id],'model/gltf-binary',{compress:true});
 packed=embedStandaloneAsset(packed,'fleet-'+id+'.glb',urls[id]);
}
packed=embedStandaloneAsset(packed,'race-gt.glb',encodeStandaloneAsset(await readFile(new URL('../assets/race-gt.glb',import.meta.url)),'model/gltf-binary',{compress:true}));
// Import the real packaged loader without writing SLOT08.html or constructing a
// browser. Only module URLs are resolved as the standalone compiler also does.
packed=packed.replace(/from (['"])(\.\/[^'"]+)\1/g,(match,quote,spec)=>'from '+quote+new URL(spec,moduleURL).href+quote);
const {VehicleModels:OfflineModels}=await import('data:text/javascript;base64,'+Buffer.from(packed).toString('base64'));
function geometryHash(root){const h=createHash('sha256');root.traverse(n=>{if(n.isMesh){h.update(n.name);for(const attr of [n.geometry.attributes.position,n.geometry.index])if(attr)h.update(Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength));}});return h.digest('hex');}
const rawRoot=async id=>(await new GLTFLoader().parseAsync(bytes[id].buffer.slice(bytes[id].byteOffset,bytes[id].byteOffset+bytes[id].byteLength),'')).scene.getObjectByName('CAR_GT');

test('standalone embeds only gzip full models and browser-compatible decoding reproduces all raw GLB bytes',async()=>{
 let raw=0,compressed=0;
 for(let id=0;id<9;id++){
  assert.ok(urls[id].startsWith('data:application/gzip;base64,'));
  const gzip=Buffer.from(urls[id].split(',')[1],'base64');
  const decoded=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  assert.deepEqual(Buffer.from(decoded),bytes[id],'chassis '+id+' must be lossless');raw+=bytes[id].length;compressed+=gzip.length;
 }
 assert.ok(compressed<raw*.8,'fleet compression should materially reduce the package');
 assert.equal(packed.includes('data:model/gltf-binary;base64,'),false,'no duplicate raw fleet data URL');
 assert.equal((packed.match(/data:application\/gzip;base64,/g)??[]).length,10,'nine chassis and the existing GT fallback only');
 assert.throws(()=>embedStandaloneAsset(original,'missing.glb','data:'),/Missing standalone asset reference/);
});

test('web full models still use ordinary GLB URLs while offline full models decode through the actual loader',async()=>{
 const web=new VehicleModels();let requested;
 web.loader.loadAsync=async url=>{requested=url;return{scene:{getObjectByName:()=>null,traverse(){}}};};
 await assert.rejects(web.read('https://example.test/fleet-8.glb?v=50.0.0'),/Carrozzeria mancante/);
 assert.equal(requested,'https://example.test/fleet-8.glb?v=50.0.0');web.destroy();
 const offline=new OfflineModels();const loaded=await offline.load(8),raw=await rawRoot(8);
 assert.ok(loaded);assert.equal(geometryHash(loaded),geometryHash(raw));assert.equal(offline.exact(0),undefined);assert.equal(offline.status(8),'ready');offline.destroy();
});

test('corrupt exact offline model remains unavailable until explicit retry and never substitutes chassis0',async()=>{
 const originalFetch=globalThis.fetch,originalWarn=console.warn;let fail=true;
 globalThis.fetch=async(url,...args)=>{if(url===urls[8]&&fail)throw new Error('deliberately unavailable chassis8');return originalFetch(url,...args);};console.warn=()=>{};
 const offline=new OfflineModels();
 try{
  await offline.loadMany([0,8]);assert.ok(offline.exact(0));assert.equal(offline.exact(8),undefined);assert.equal(offline.status(8),'error');
  assert.equal(offline.forChassis(8),undefined);fail=false;
  const restored=await offline.retry(8);assert.ok(restored);assert.notEqual(restored,offline.exact(0));assert.equal(geometryHash(restored),geometryHash(await rawRoot(8)));assert.equal(offline.status(8),'ready');
 }finally{offline.destroy();globalThis.fetch=originalFetch;console.warn=originalWarn;}
});

test('offline full-car decodes are serial and queued work stops when the fleet is disposed',async()=>{
 const offline=new OfflineModels();let active=0,peak=0,calls=0;
 const read=offline.read.bind(offline);offline.read=async(...args)=>{active++;peak=Math.max(peak,active);calls++;try{return await read(...args);}finally{active--;}};
 const roots=await offline.loadMany([0,1,1,2]);assert.equal(roots.length,3);assert.equal(calls,3);assert.equal(peak,1);
 const pending=offline.loadMany([3,4,5]);offline.destroy();await pending;assert.equal(calls,3);assert.equal(offline.templates.size,0);
});


test('current studio 53 introduction embeds both the hero src and video poster before boot',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),uri='data:image/webp;base64,diagnostic';
 assert.match(html,/src="assets\/studio53\/menu-hero\.webp"/);assert.match(html,/poster="assets\/studio53\/menu-hero\.webp"/);
 const embedded=embedStandaloneHTMLAsset(html,'studio53/menu-hero.webp',uri);
 assert.equal(embedded.includes('="assets/studio53/menu-hero.webp"'),false);assert.ok(embedded.includes('src="'+uri+'"'));assert.ok(embedded.includes('poster="'+uri+'"'));
});
