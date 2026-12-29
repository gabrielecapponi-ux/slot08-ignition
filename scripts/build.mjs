import './version-assets.mjs';
import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist');
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
const publishFile=source=>{
 const relative=path.relative(root,source),name=path.basename(source);
 // Editable production sources stay in the repository; the browser uses the
 // final still and the optional short film, not intermediate render passes.
 if(relative.startsWith('assets/studio47/')&&!['menu-hero.webp','menu-reveal.mp4'].includes(name))return false;
 if(relative.startsWith('assets/studio51/')&&!['menu-hero.webp','menu-reveal.mp4'].includes(name))return false;
 // Every world has a newer pack; the old ones stay only as Blender sources.
 if(/^assets\/worlds(?:51|52)\//.test(relative))return false;
 if(relative.startsWith('assets/materials51/'))return false;
 if(relative.startsWith('assets/workshop51/')&&!['parts.glb.gz','catalogue.webp'].includes(name))return false;
 if(relative.startsWith('motion/studio51/'))return false;
 if(relative.startsWith('assets/studio50/')&&!['menu-hero.webp','menu-reveal.mp4'].includes(name))return false;
 if(relative.startsWith('motion/studio47/'))return false;
 if(relative.startsWith('motion/studio50/'))return false;
 return !['worldkit.glb','scenery15.glb'].includes(name)&&!/^scenery15-.*\.png$/.test(name)&&!/^.*\.blend[12]?$/.test(name);
};
for(const name of ['index.html','manifest.webmanifest','version.json','sw.js','style.css','src','vendor','assets','motion','docs','README.md','QA.md','.nojekyll'])await cp(path.join(root,name),path.join(dist,name),{recursive:true,filter:publishFile});
console.log('Build complete: dist/ (static, offline, no runtime dependencies).');
