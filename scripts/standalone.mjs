import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

// Compress from the exact raw source at packaging time; a stale sibling .gz
// must never put an older chassis in the offline edition.
export function encodeStandaloneAsset(bytes,mime,{compress=false}={}){
 const payload=compress?gzipSync(bytes,{level:9}):bytes;
 return 'data:'+(compress?'application/gzip':mime)+';base64,'+payload.toString('base64');
}
export function embedStandaloneAsset(source,name,dataURI){
 const needle=[...source.matchAll(/new URL\('\.\.\/\.\.\/assets\/([^'?]+)(?:\?v=[\d.]+)?',\s*import\.meta\.url\)\.href/g)]
  .find(match=>match[1]===name)?.[0];
 if(!needle)throw new Error('Missing standalone asset reference: '+name);
 return source.replace(needle,JSON.stringify(dataURI));
}

/** Every asset still addressed next to its module is read from one shared shelf.
 * A Blob module has no folder: without this the page stops at its first picture. */
export function embedRemaining(source,folders=new Set()){
 return source.replace(/new URL\((['"])\.\.\/\.\.\/assets\/((?:(?!import\.meta)[\s\S])*?),\s*import\.meta\.url\)\.href/g,(match,quote,rest)=>{
  folders.add(rest.split(/[/'"]/)[0]);return 'slot08File('+quote+'../../assets/'+rest+')';});
}

export function embedStandaloneHTMLAsset(html,name,dataURI){
 return html.replaceAll('="assets/'+name+'"','="'+dataURI+'"');
}

export async function buildStandalone(){
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const modules={};
const files=async dir=>{for(const entry of await fs.readdir(path.join(root,dir),{withFileTypes:true})){const p=path.posix.join(dir,entry.name);if(entry.isDirectory())await files(p);else if(p.endsWith('.js'))modules[p]=await fs.readFile(path.join(root,p),'utf8');}};
await files('src');await files('vendor');
// Packaged data URLs have no HTTP cache. Normalize release tags before matching
// dynamic asset families, so a new web release cannot break the offline build.
for(const name of Object.keys(modules))modules[name]=modules[name].replace(/(\.(?:webp|json|glb(?:\.gz)?))\?v=\d+(?:\.\d+)*/g,'$1');
const packAsset=async(name,mime,options)=>encodeStandaloneAsset(await fs.readFile(path.join(root,'assets',name)),mime,options);
for(const [module,name,mime,compress=false] of [
 ...Array.from({length:9},(_,i)=>['src/render/vehicle-models.js','fleet-'+i+'.glb','model/gltf-binary',true]),
 ['src/render/vehicle-models.js','race-gt.glb','model/gltf-binary',true],
 ['src/render/road-surface.js','track-carbon.webp','image/webp'],
 ['src/render/race-livery.js','liveries48/race-decals.webp','image/webp'],
 ['src/render/preview-reference.js','workshop49/catalogue.webp','image/webp'],
 ['src/render/preview-reference.js','workshop51/catalogue.webp','image/webp'],
 ['src/render/preview-reference.js','fleet-catalog.webp','image/webp'],
 ['src/render/circuit-scenery.js','circuit/facilities.webp','image/webp'],
 ['src/render/circuit-scenery-webgl.js','circuit/pine-needles.webp','image/webp'],
 ['src/render/world.js','biomes/caldera.webp','image/webp'],
 ['src/render/diorama-surface.js','trackside-pbr.webp','image/webp'],
 ['src/render/diorama-surface.js','diorama-surface.webp','image/webp'],
 ['src/render/impact.js','impact-spark.png','image/png'],
 ['src/ui/paddock47.js','studio53/menu-reveal.mp4','video/mp4'],
 ['src/render/scene3d.js','club-light.webp','image/webp']
]){
 modules[module]=embedStandaloneAsset(modules[module]??'',name,await packAsset(name,mime,{compress}));
}
// A Blob URL has no relative asset directory. Embed the available variants
// keyed exactly as the game requests them (biome, surface or tuned chassis).
async function embedVariants(module,folder,expression,lookup,accept,mime='image/webp',symbol='embeddedVariants'){
 const names=(await fs.readdir(path.join(root,'assets',folder),{recursive:true})).filter(accept);
 const images=Object.fromEntries(await Promise.all(names.map(async name=>
   [name,await packAsset(folder+'/'+name,typeof mime==='function'?mime(name):mime)])));
 const source=modules[module];
 if(!names.length||!source.includes(expression))throw new Error('Missing standalone variants for '+module);
 modules[module]='const '+symbol+'='+JSON.stringify(images)+';\n'+source.replace(expression,symbol+'['+lookup+']');
}
await embedVariants('src/render/vehicle-models.js','mobile-fleet',
 "new URL('../../assets/mobile-fleet/fleet-'+id+'.glb.gz',import.meta.url).href","'fleet-'+id+'.glb.gz'",name=>name.endsWith('.glb.gz'),'application/gzip');
await embedVariants('src/render/race-turntable.js','race-fleet',
 "new URL('../../assets/race-fleet/fleet-'+sheet+'.webp',import.meta.url).href","'fleet-'+sheet+'.webp'",name=>/^fleet-[\w-]+\.webp$/.test(name));
await embedVariants('src/ui/loading.js','loading',
 "new URL('../../assets/loading/'+stage+'.webp',import.meta.url).href","stage+'.webp'",name=>name.endsWith('.webp'));
await embedVariants('src/ui/motion59.js','motion59',
 "new URL('../../assets/motion59/'+id+'.mp4',import.meta.url).href","id+'.mp4'",name=>/^[a-z]+\.mp4$/.test(name),'video/mp4');
await embedVariants('src/render/preview-reference.js','garage49',
 "new URL('../../assets/garage49/'+key+'.webp',import.meta.url).href","key+'.webp'",name=>name.endsWith('.webp'));
await embedVariants('src/render/photographic-lighting.js','lighting',
 "new URL('../../assets/lighting/'+(compact?'mobile/':'')+theme+'.hdr',import.meta.url).href","(compact?'mobile/':'')+theme+'.hdr'",name=>name.endsWith('.hdr'),'image/vnd.radiance');
await embedVariants('src/render/asset-kit.js','',
 "new URL('../../assets/'+file,import.meta.url).href","file.split('?')[0]",
 name=>['worldkit.glb.gz','parts.glb.gz','workshop49/parts.glb.gz','workshop51/parts.glb.gz','diorama.glb.gz','scenery15.glb.gz','mobile-gantry.glb','botanical.glb','mobile/scene.glb.gz'].includes(name),'application/octet-stream');
await embedVariants('src/render/world-detail51.js','',
 "new URL('../../assets/'+file+'.glb.gz',import.meta.url).href","file+'.glb.gz'",name=>/^worlds56\/[a-z]+(?:-mobile)?\.glb\.gz$/.test(name)||/^worlds59\/[a-z]+(?:-mobile)?\.glb\.gz$/.test(name),'application/gzip','embeddedProps51');
// The offline edition already requires native gzip for every asset kit. Reuse
// the same compressed bytes for a retry instead of embedding another ~37MB of
// raw world GLBs. The web edition retains its uncompressed HTTP fallback.
const rawWorldReference="new URL('../../assets/'+plain+'.glb',import.meta.url).href";
if(!modules['src/render/world-detail51.js'].includes(rawWorldReference))throw Error('Missing world fallback reference');
modules['src/render/world-detail51.js']=modules['src/render/world-detail51.js']
 .replace(rawWorldReference,"embeddedProps51[file+'.glb.gz']")
 .replace('new GLTFLoader().loadAsync(raw)','parseCompressedKit(await (await fetch(raw)).arrayBuffer())');
await embedVariants('src/render/living59.js','living59',
 "new URL('../../assets/living59/'+kind+'.glb.gz',import.meta.url).href","kind+'.glb.gz'",name=>/^[a-z_]+\.glb\.gz$/.test(name),'application/gzip','embeddedLiving59');
{const file='src/render/living59.js',plain="new URL('../../assets/living59/'+kind+'.glb',import.meta.url).href";if(!modules[file].includes(plain))throw Error('Missing living fallback reference');modules[file]=modules[file].replace(plain,"embeddedLiving59[kind+'.glb.gz']");}
await embedVariants('src/render/solid61.js','effects61',
 "new URL('../../assets/effects61/'+name+'.webp',import.meta.url).href","name+'.webp'",name=>/^cassa-[a-z-]+\.webp$/.test(name),'image/webp','embeddedCrates61');
await embedVariants('src/render/effekseer61.js','effects61',
 "new URL('../../assets/effects61/'+name,import.meta.url).href","name",name=>/^[a-z]+\/(?:[a-z]+\.efkefc|Textures?\/[\w]+\.png)$/.test(name),name=>name.endsWith('.png')?'image/png':'application/octet-stream','embeddedEffects61');
// The particle engine tells a picture from a film by its last letters.
{const file='src/render/effekseer61.js',plain='embeddedEffects61[name]';if(!modules[file].includes(plain))throw Error('Missing particle pictures');modules[file]=modules[file].replace(plain,"embeddedEffects61[name]+(name.endsWith('.png')?'#.png':'')");}
modules['src/render/walkers61.js']=embedStandaloneAsset(modules['src/render/walkers61.js'],'nav61/routes.json',await packAsset('nav61/routes.json','application/json'));
{const file='src/render/effekseer61.js',wasm="new URL('../../vendor/effekseer/effekseer.wasm',import.meta.url).href";if(!modules[file].includes(wasm))throw Error('Missing effects engine reference');modules[file]=modules[file].replace(wasm,JSON.stringify(encodeStandaloneAsset(await fs.readFile(path.join(root,'vendor/effekseer/effekseer.wasm')),'application/wasm')));}
await embedVariants('src/render/shelter56.js','real56',
 "new URL('../../assets/real56/'+name+'.webp',import.meta.url).href","name+'.webp'",name=>/^[a-z]+\.webp$/.test(name),'image/webp','embeddedReal56');
await embedVariants('src/render/terrain-scans.js','biomes/ground',
 "new URL('../../assets/biomes/ground/'+name+'.webp',import.meta.url).href","name+'.webp'",name=>name.endsWith('.webp'));
await embedVariants('src/track/photo-biomes.js','biomes',
 "new URL('../../assets/biomes/' + folder + file + '.webp', import.meta.url).href","folder+file+'.webp'",
 name=>/^(?:mobile\/)?(?:location-(?:forest|alpine|coast|harbor|canyon|desert|night)|moon|space)\.webp$/.test(name));
await embedVariants('src/render/playground-world.js','environments45',
 "new URL('../../assets/environments45/'+name,import.meta.url).href","name",
 name=>/^(?:props\.glb(?:\.gz)?|ground-[a-z]+\.webp)$/.test(name),name=>name.endsWith('.webp')?'image/webp':name.endsWith('.gz')?'application/gzip':'model/gltf-binary');
await embedVariants('src/track/photo-biomes.js','environments45',
 "new URL('../../assets/environments45/'+(compact?'mobile/':'')+theme+'.webp',import.meta.url).href","(compact?'mobile/':'')+theme+'.webp'",
 name=>/^(?:mobile\/)?(?:playroom|garden|seaside|orbital|underwater)\.webp$/.test(name),'image/webp','embeddedWorlds45');
await embedVariants('src/render/world-look53.js','environments53',
 "new URL('../../assets/environments53/'+(compact?'mobile/':'')+theme+'.webp',import.meta.url).href","(compact?'mobile/':'')+theme+'.webp'",
 name=>/^(?:mobile\/)?(?!studio)[a-z]+\.webp$/.test(name),'image/webp','embeddedWorlds53');
await embedVariants('src/render/world-look53.js','environments53',
 "new URL('../../assets/environments53/'+(compact?'mobile/':'')+'studio.webp',import.meta.url).href","(compact?'mobile/':'')+'studio.webp'",
 name=>/^(?:mobile\/)?studio\.webp$/.test(name),'image/webp','embeddedStudio53');
await embedVariants('src/ui/arcade53.js','story53',
 "new URL('../../assets/story53/'+id+'.webp',import.meta.url).href","id+'.webp'",name=>name.endsWith('.webp')&&!name.startsWith('.'),'image/webp','embeddedStory53');
await embedVariants('src/track/playgrounds.js','environments53/cards',
 "new URL('../../assets/environments53/cards/'+id+'.webp',import.meta.url).href","id+'.webp'",name=>name.endsWith('.webp')&&!name.startsWith('.'),'image/webp','embeddedCards53');
await embedVariants('src/track/photo-biomes.js','environments46',
 "new URL('../../assets/environments46/'+(compact?'mobile/':'')+'garden.webp',import.meta.url).href","(compact?'mobile/':'')+'garden.webp'",
 name=>/^(?:mobile\/)?garden\.webp$/.test(name),'image/webp','embeddedGarden46');
// Whatever no line above packed by hand: pictures, films, sounds. One copy each.
const shelf=new Set(),shelved={};
for(const name of Object.keys(modules))if(name.startsWith('src/'))modules[name]=embedRemaining(modules[name],shelf);
const shelfTypes={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.mp3':'audio/mpeg','.json':'application/json','.glb':'model/gltf-binary','.gz':'application/octet-stream'};
for(const folder of shelf){
 // The full models are already inside, compressed; this family is their web twin.
 if(folder==='mesh61')continue;
 for(const name of await fs.readdir(path.join(root,'assets',folder),{recursive:true})){
  const mime=shelfTypes[path.extname(name)];if(!mime||path.basename(name).startsWith('.'))continue;
  shelved[folder+'/'+name]=await packAsset(folder+'/'+name,mime);
 }
}
const startAtlas=await packAsset('grid-signal.png','image/png');
modules['src/main.js']=modules['src/main.js'].replace("new URL('../assets/grid-signal.png',import.meta.url)",JSON.stringify(startAtlas));
for(const [name,source] of Object.entries(modules))if(name.startsWith('src/')&&/new URL\(\s*['"]\.\./.test(source.replace(/online\?new URL\([^)]*\)/g,'')))throw new Error('Asset outside the offline copy: '+name);
let html=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace('href="assets/grid-signal.png"','href="'+startAtlas+'"');
const mimeTypes={'.woff':'font/woff','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const cssAssets=new Map();
async function embeddedStyle(file){
 let css=await fs.readFile(path.join(root,file),'utf8');
 for(const match of [...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)]){
  if(/^(?:data:|https?:|#)/.test(match[2]))continue;
  const asset=path.posix.normalize(path.posix.join(path.posix.dirname(file),match[2].split(/[?#]/)[0]));
  const name=asset.slice('assets/'.length),mime=mimeTypes[path.extname(name)];
  if(!asset.startsWith('assets/')||!mime)throw new Error('Unsupported stylesheet asset: '+asset);
  if(!cssAssets.has(name))cssAssets.set(name,await packAsset(name,mime));
  css=css.replace(match[0],()=> 'url("'+cssAssets.get(name)+'")');
 }
 return css;
}
const css=await embeddedStyle('style.css');
const poster='data:image/webp;base64,'+(await fs.readFile(path.join(root,'assets/poster.webp'))).toString('base64');
const readme='data:text/plain;base64,'+Buffer.from(await fs.readFile(path.join(root,'README.md'),'utf8')).toString('base64');
html=html.replace('<link rel="manifest" href="manifest.webmanifest">','').replace('href="assets/app-icon.png"','href="'+await packAsset('app-icon.png','image/png')+'"');
html=html.replace('href="./"','href="#"').replace('src="assets/club-cover.webp"','src="'+await packAsset('club-cover.webp','image/webp')+'"');
html=embedStandaloneHTMLAsset(html,'studio53/menu-hero.webp',await packAsset('studio53/menu-hero.webp','image/webp'));
html=html.replace(/<link rel="stylesheet" href="style\.css(?:\?v=[^"]*)?">/,`<style>${css}</style>`).replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace('src="assets/poster.webp"',`src="${poster}"`).replace('href="README.md"',`href="${readme}" download="SLOT08_README.txt"`);
for(const match of [...html.matchAll(/<link rel="stylesheet" href="(src\/ui\/[^"?]+\.css)(?:\?v=[^"]*)?">/g)]){
 const style=await embeddedStyle(match[1]);
 html=html.replace(match[0],()=>`<style>${style}</style>`);
}
// Build Blob ES modules in dependency order. Original module scopes are preserved;
// this is packaging, not a second implementation or a string-eval module loader.
const boot=`
const sources=${JSON.stringify(modules).replaceAll('</','<\\/')};
const urls={};
function resolve(id,spec){
 if(spec==='three')return 'vendor/three.module.js';
 if(spec.startsWith('three/addons/'))return 'vendor/addons/'+spec.slice(13);
 const parts=(id.slice(0,id.lastIndexOf('/')+1)+spec).split('/'),out=[];
 for(const p of parts){if(p==='..')out.pop();else if(p!=='.'&&p)out.push(p);}return out.join('/');
}
function compile(id){
 if(urls[id])return urls[id];
 if(!sources[id])throw new Error('Missing module '+id);
 const source=sources[id].replace(/(^(?:import|export)\\s+(?:\\{[^}]*\\}|\\*\\s*(?:as\\s+\\w+\\s*)?|\\w+)\\s+from\\s*|import\\s*\\(\\s*)(['"])([^'"]+)\\2/gm,(match,prefix,quote,spec)=>/^(?:\\.|three(?:$|\\/))/.test(spec)?prefix+quote+compile(resolve(id,spec))+quote:match);
 urls[id]=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));return urls[id];
}
await import(compile('src/boot.js'));
`;
const shelfScript=`const slot08Shelf=${JSON.stringify(shelved)};
globalThis.slot08File=path=>{const name=path.replace('../../assets/','').replace(/\\?.*$/,'');if(!slot08Shelf[name])console.warn('Non incluso nella copia fuori rete: '+name);return slot08Shelf[name]??'data:,';};`;
html=html.replace(/<script type="module" src="src\/(?:main|boot)\.js(?:\?v=[^"]*)?"><\/script>/,()=>`<script>${shelfScript}</script><script type="module">${boot}</script>`);
await fs.writeFile(path.join(root,'SLOT08.html'),html);
console.log(`Standalone ready: SLOT08.html (${Buffer.byteLength(html)} bytes, all assets embedded).`);

}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildStandalone();
