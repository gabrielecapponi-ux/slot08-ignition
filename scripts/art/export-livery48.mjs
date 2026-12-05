import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {register} from 'node:module';
register('../three-test-loader.mjs',import.meta.url);
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {sidewallPrint}=await import('../../src/render/sidewall.js');
const {raceLiveryGeometry}=await import('../../src/render/race-livery.js');
const dir=process.argv[2]??'/tmp/slot08-fleet48-stage',ids=(process.argv[3]??'0,1,2,3,4,5,6,7,8').split(',').map(Number);
await mkdir(dir+'/liveries48',{recursive:true});
for(const id of ids){
 const data=await readFile(dir+'/fleet-'+id+'.glb'),gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const root=gltf.scene.getObjectByName('CAR_GT');root.removeFromParent();root.updateMatrixWorld(true);
 sidewallPrint(root,true);const tyre=root.getObjectByName('GT_tyre_pad_print'),tyreAttributes=Object.fromEntries(Object.entries(tyre.geometry.attributes).map(([k,a])=>[k,Array.from(a.array)]));
 const geo=raceLiveryGeometry(root,id,0),attributes=Object.fromEntries(Object.entries(geo.attributes).map(([k,a])=>[k,Array.from(a.array)]));
 await writeFile(dir+'/liveries48/fleet-'+id+'.json',JSON.stringify({tyreAttributes,coordinates:'glTF Y up, metres',attributes,triangles:geo.attributes.position.count/3,atlas:'assets/liveries48/race-decals.webp'}));
 console.log(JSON.stringify({id,triangles:geo.attributes.position.count/3}));
}
