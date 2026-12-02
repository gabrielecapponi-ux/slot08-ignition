import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {PhotographicLighting,photographicLightURL}=await import('../src/render/photographic-lighting.js');
const {HDRLoader}=await import('../vendor/addons/loaders/HDRLoader.js');
const {DataUtils}=await import('../vendor/three.module.js');

test('switching circuits and closing the game dispose late HDR requests without relighting the wrong track',async()=>{
  const pending=[],loader={loadAsync(url){return new Promise(resolve=>pending.push({url,resolve}));}};
  const texture=()=>({disposed:0,dispose(){this.disposed++;}});
  let ready=0;const lights=new PhotographicLighting(()=>ready++,loader);
  const forest=lights.setTrack('forest'),coast=lights.setTrack('coast');
  assert.equal(lights.setTrack('coast'),coast);
  const old=texture(),current=texture();pending[1].resolve(current);await coast;
  pending[0].resolve(old);await forest;
  assert.equal(lights.track,current);assert.equal(old.disposed,1);assert.equal(ready,1);
  const studio=lights.prepareStudio();assert.equal(lights.prepareStudio(),studio);
  lights.destroy();const late=texture();pending[2].resolve(late);await studio;
  assert.equal(current.disposed,1);assert.equal(late.disposed,1);assert.equal(ready,1);
});

test('missing HDRs and fictional circuits keep the existing lighting fallback usable',async()=>{
  let calls=0;const lights=new PhotographicLighting(()=>calls++,{loadAsync:()=>Promise.resolve({dispose(){}})});
  await lights.setTrack('forest');assert.equal(calls,1);
  await lights.setTrack('orion');assert.equal(lights.track,null);
  assert.equal(photographicLightURL('orion'),null);lights.destroy();
});

test('all packaged HDR environments decode with the shipped Three loader and retain scene-linear radiance',async()=>{
  const root=new URL('../assets/lighting/',import.meta.url);
  const manifest=JSON.parse(await readFile(new URL('sources.json',root)));
  assert.equal(manifest.assets.length,8);
  for(const entry of manifest.assets){
    const bytes=await readFile(new URL(entry.file,root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
    const texture=new HDRLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    assert.equal(texture.width,1024);assert.equal(texture.height,512);
    let peak=0;
    for(let i=0;i<texture.data.length;i+=4){
      for(let c=0;c<3;c++){const value=DataUtils.fromHalfFloat(texture.data[i+c]);assert.ok(Number.isFinite(value));peak=Math.max(peak,value);}
    }
    assert.ok(Math.abs(peak-entry.verifiedLinearPeak)<entry.verifiedLinearPeak*.01,entry.theme+' HDR differs from the Blender roundtrip');
    if(entry.theme==='forest'||entry.theme==='studio')assert.ok(peak>10,'reflection highlights were clamped to display white');
  }
});
