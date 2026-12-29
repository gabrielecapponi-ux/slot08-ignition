import {prepareRaceLivery} from './race-livery.js';
import {parseCompressedKit,gltfLoader61} from './asset-kit.js';
import {finishTyres,finishPaint} from './paint-finish.js';

// Only cars on the starting grid or inspected in the garage need to be downloaded.
const models=[
  new URL('../../assets/fleet-0.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-1.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-2.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-3.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-4.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-5.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-6.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-7.glb?v=63.0.0',import.meta.url).href,
  new URL('../../assets/fleet-8.glb?v=63.0.0',import.meta.url).href,
];
const embeddedGzip=url=>url.startsWith('data:application/gzip;');
// Rebuilt from the artists' own files (scripts/art/lighten63.mjs): both sizes keep
// original points and normals, so reflections run as tight as on the source car.
const packed=id=>new URL('../../assets/cars63/fleet-'+id+'.glb.gz?v=63.0.0',import.meta.url).href;
const unzips=typeof DecompressionStream!=='undefined';
const full=(fleet,id)=>fleet.read(unzips&&!embeddedGzip(models[id])?packed(id):models[id],false,id);
const backup=new URL('../../assets/race-gt.glb?v=63.0.0',import.meta.url).href;

function disposeTemplate(root,retained) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(node=>{
    if(!node.isMesh)return;
    geometries.add(node.geometry);
    for(const material of [].concat(node.material))materials.add(material);
  });
  // A GLB can reuse the car's material/buffer in a discarded catalogue object.
  // Detaching CAR_GT alone does not transfer ownership of those shared resources.
  retained?.traverse(node=>{
    if(node.geometry)geometries.delete(node.geometry);
    for(const material of [].concat(node.material??[]))materials.delete(material);
  });
  const retainedTextures=new Set();
  retained?.traverse(node=>{for(const material of [].concat(node.material??[]))
    for(const value of Object.values(material))if(value?.isTexture)retainedTextures.add(value);
  });
  for(const material of materials) {
    for(const value of Object.values(material))if(value?.isTexture&&!retainedTextures.has(value))textures.add(value);
    material.dispose();
  }
  for(const geo of geometries)geo.dispose();
  for(const texture of textures)texture.dispose();
}

export class VehicleModels {
  constructor(onReady=()=>{},{compact=false}={}) {
    this.onReady=onReady;
    this.compact=compact;
    this.templates=new Map();
    this.requests=new Map();
    this.failures=new Map();this.revision=0;
    this.loader=gltfLoader61();
    this.decodeQueue=Promise.resolve();
  }
  async read(url,compact=false,id=-1) {
    await prepareRaceLivery();
    let asset;
    if(compact||embeddedGzip(url)||url.includes('.glb.gz')){
      const response=await fetch(url);
      if(!response.ok)throw new Error('Modello 3D compresso non disponibile');
      asset=await parseCompressedKit(await response.arrayBuffer());
    }else asset=await this.loader.loadAsync(url);
    const root=asset.scene.getObjectByName('CAR_GT');
    if(!root){disposeTemplate(asset.scene);throw new Error('Carrozzeria mancante');}
    root.traverse(node=>{if(!node.isMesh)return;for(const material of [].concat(node.material)){
      // A coachbuilt shell already holds its own cabin: nothing is added inside.
      if(/^MAT_(seat|shell63)/.test(material.name))root.userData.hasSeats=true;
      if(material.name.startsWith('MAT_lime_enamel'))finishPaint(material);
    }});
    finishTyres(root);root.removeFromParent();root.position.set(0,0,0);root.rotation.set(0,0,0);root.updateMatrixWorld(true);
    disposeTemplate(asset.scene,root);
    return root;
  }
  load(id=0,{retry=false}={}) {
    if(this.disposed)return Promise.resolve(null);
    if(!Number.isInteger(id)||!models[id])id=0;
    if(retry&&this.failures.has(id)){this.failures.delete(id);this.requests.delete(id);}
    if(!this.requests.has(id)) {
      const compact=this.compact&&unzips;
      const read=()=>compact
        ? this.read(new URL('../../assets/mobile-fleet/fleet-'+id+'.glb.gz?v=63.0.0',import.meta.url).href,true,id).catch(()=>full(this,id))
        : full(this,id);
      const queued=compact||embeddedGzip(models[id]);
      // Avoid simultaneous decompression/GLTF parses on memory-constrained
      // browsers. A real event-loop yield lets the loader repaint between cars.
      const source=queued?this.decodeQueue.then(()=>new Promise(resolve=>setTimeout(resolve,0)))
        .then(()=>this.disposed?null:read()):read();
      const task=source.catch(error=>{
        if(id===0)return this.read(backup);
        if(!this.disposed)this.failures.set(id,error);
        console.warn('Auto non disponibile',id,error);
        return null;
      }).then(root=>{
        if(root){
          if(this.disposed)disposeTemplate(root);
          else{this.templates.set(id,root);this.failures.delete(id);this.revision++;this.onReady();}
        }
        return this.templates.get(id);
      }).catch(error=>{if(!this.disposed)this.failures.set(id,error);console.warn('Modello GT non disponibile',error);return null;});
      this.requests.set(id,task);
      if(queued)this.decodeQueue=task.then(()=>{},()=>{});
    }
    return this.requests.get(id);
  }
  loadMany(ids,{onProgress,retry=false}={}) {
    const unique=[...new Set(ids.map(id=>Number.isInteger(id)&&models[id]?id:0))];
    let loaded=0;
    const report=detail=>{this.progress={loaded,total:unique.length,detail};onProgress?.(this.progress);};
    report('Carrozzerie');
    return Promise.all(unique.map(id=>this.load(id,{retry}).then(root=>{
      loaded++;report('Auto '+(id+1));return root;
    })));
  }
  exact(id=0) {return this.templates.get(id);}
  status(id=0) {return this.templates.has(id)?'ready':this.failures.has(id)?'error':this.requests.has(id)?'loading':'idle';}
  retry(id=0) {return this.load(id,{retry:true});}
  forChassis(id=0) {
    if(!this.disposed)this.load(id);
    return this.templates.get(id);
  }
  destroy() {
    this.disposed=true;
    for(const root of this.templates.values())disposeTemplate(root);
    this.templates.clear();
    this.requests.clear();this.failures.clear();this.decodeQueue=Promise.resolve();
  }
}
