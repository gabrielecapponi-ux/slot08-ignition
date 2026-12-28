import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {partPhoto61,PHOTO_PARTS61} from '../src/render/part-photos61.js';
import {HARDWARE49} from '../src/game/hardware49.js';
const at=n=>new URL('../assets/'+n,import.meta.url);
test('every mechanical stage and tyre has its studio photograph, large and small',async()=>{
 for(const key of PHOTO_PARTS61){assert.equal(HARDWARE49[key].families.length,7);const seen=new Set([0,5,10,15,20,25,30].map(l=>partPhoto61({upgrades:{[key]:l}},key)));assert.equal(seen.size,7);assert.equal(partPhoto61({upgrades:{[key]:7}},key),key+'-2');
  for(const id of seen){assert.ok((await stat(at('parts61/'+id+'.webp'))).size>30000,id);assert.ok((await stat(at('parts61/small/'+id+'.webp'))).size<60000,id);}}
 for(let t=0;t<6;t++)await stat(at('parts61/'+partPhoto61({appearance:{tyres:t}},'tyres')+'.webp'));
 assert.equal(partPhoto61({},'wing'),null);
});
test('effects, crates, engines and licences travel together',async()=>{
 for(const n of['scudo','scossa','anello','fuochi']){const raw=await readFile(at('effects61/'+n+'/'+n+'.efkefc'));
  for(const m of raw.toString('utf16le').matchAll(/Textures?\/[\w]+\.png/g))await stat(at('effects61/'+n+'/'+m[0]));for(const m of raw.subarray(1).toString('utf16le').matchAll(/Textures?\/[\w]+\.png/g))await stat(at('effects61/'+n+'/'+m[0]));}
 for(const n of['cassa-legno','cassa-metallo'])for(const k of['','-n'])await stat(at('effects61/'+n+k+'.webp'));
 for(const f of['jolt/LICENSE','effekseer/LICENSE','effekseer/effekseer.wasm','meshopt/LICENSE.md','noise/LICENSE'])await stat(new URL('../vendor/'+f,import.meta.url));
});
