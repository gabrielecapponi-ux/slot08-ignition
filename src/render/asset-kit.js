import {sidewallPrint} from './sidewall.js';
import {finishTyres} from './paint-finish.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt/meshopt_decoder.js';
/** Every model of the game goes through here: plain or packed by meshoptimizer. */
export const unpacks61=MeshoptDecoder.supported;
export const gltfLoader61=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Shared Blender meshes. Consumers own instances, never the underlying buffers. */
function finishAssembly(root){
 if(root.userData.workshop40)return;
 if(root.name.startsWith('PART_wheels_')&&root.children.length===4){
   for(const hub of root.children)sidewallPrint(hub);
 }
 if(root.name==='PART_hood_5'){
   const alloy=new THREE.MeshStandardMaterial({color:'#afc0c8',metalness:.78,roughness:.23});
   const tube=new THREE.TorusGeometry(.008,.0028,8,22);
   const fin=new THREE.BoxGeometry(.003,.014,.056);
   for(let i=0;i<6;i++){
     const rib=new THREE.Mesh(fin,alloy);rib.position.set(.042+i*.007,.102,0);root.add(rib);
   }
   for(const side of [-1,1]){
     const trumpet=new THREE.Mesh(tube,alloy);
     trumpet.rotation.y=Math.PI/2;trumpet.position.set(.094,.104,side*.012);
     root.add(trumpet);
   }
 }else if(root.name==='PART_lights_9'){
   const glass=new THREE.MeshPhysicalMaterial({color:'#ffe6a8',clearcoat:1,roughness:.15,emissive:'#eac16a',emissiveIntensity:.4});
   const lens=new THREE.SphereGeometry(.009,14,10);
   for(const z of [-.037,-.013,.013,.037]){
     const optic=new THREE.Mesh(lens,glass);optic.scale.x=.55;optic.position.set(.104,.110,z);root.add(optic);
   }
 }
}
export class AssetKit {
 constructor(){
  this.items=new Map();this.footprints=new Map();this.ownedRoots=new Set();this.revision=0;
  this.loadListeners=new Set();this.workshopListeners=new Set();
 }
 load({scenery=true,compact=false,onProgress}={}){
  if(this.disposed)return Promise.reject(new Error('Kit 3D già chiuso'));
  if(onProgress&&(!this.progress||this.progress.loaded!==this.progress.total))this.loadListeners.add(onProgress);
  if(this.progress)onProgress?.(this.progress);
  if(!this.loadRequest){
   this.compact=compact;
   this.loadRequest=this.loadPackages({scenery,compact}).catch(error=>{
    this.loadRequest=null;this.progress=null;throw error;
   }).finally(()=>this.loadListeners.clear());
  }
  return this.loadRequest;
 }
 report(loaded,total,detail,workshop=false){
  const progress={loaded,total,detail};
  this[workshop?'workshopProgress':'progress']=progress;
  for(const listener of workshop?this.workshopListeners:this.loadListeners)listener(progress);
 }
 async loadPackages({scenery,compact}){
  const world=()=>readPackage('worldkit.glb.gz?v=6.0.0');
  const precision=()=>readWorkshop51();
  if(!scenery){
   this.report(0,1,'Ricambi officina');
   const parts=await precision();this.workshopReady=true;
   this.ingest(parts);this.report(1,1,'Ricambi officina');return this;
  }
  if(compact){
   this.report(0,2,'Scenografia mobile');
   const scene=await readPackage('mobile/scene.glb.gz?v=38.0.0').catch(()=>world());
   this.report(1,2,'Scenografia mobile');
   let parts;
   try{parts=await precision();}catch(error){disposeRoots([scene.scene]);throw error;}
   this.ingest(scene);
   this.ingest(parts);this.workshopReady=true;
   this.useWorkshopParts();
   this.report(2,2,'Ricambi montati');return this;
  }
  const packages=[
   ['Circuito e ricambi gara',world],
   ['Portale gara',()=>readPackage('mobile-gantry.glb')],
   ['Vegetazione',()=>readPackage('botanical.glb')],
   ['Ricambi officina',precision],
   ['Scenografia',()=>readPackage('diorama.glb.gz')],
   ['Ambienti',()=>readPackage('scenery15.glb.gz?v=15.0.0')],
  ];
  let loaded=0;this.report(0,packages.length,'Materiali 3D');
  // Fetch concurrently on desktop; ingest in authored override order.
  const requests=packages.map(([detail,read],index)=>read().catch(error=>{
   if(index===0||index===3)throw error;return null;
  }).finally(()=>this.report(++loaded,packages.length,detail)));
  const settled=await Promise.allSettled(requests);
  const failed=settled.find((result,index)=>(index===0||index===3)&&result.status==='rejected');
  if(failed){
   for(const result of settled)if(result.status==='fulfilled'&&result.value)disposeRoots([result.value.scene]);
   throw failed.reason;
  }
  settled.forEach((result,index)=>{
   const gltf=result.status==='fulfilled'?result.value:null;
   if(gltf)this.ingest(gltf);
   if(index===3&&gltf)this.workshopReady=true;
  });
  this.useWorkshopParts();
  return this;
 }
 useWorkshopParts(){
  // Race, mobile and garage share the same authored silhouettes. The old
  // worldkit copies remain owned only until destruction, never selected again.
  if(!this.disposed)this.distanceParts=new Map([...this.items].filter(([name])=>name.startsWith('PART_')));
 }
 prepareWorkshop({onProgress}={}){
  if(this.disposed)return Promise.reject(new Error('Kit 3D già chiuso'));
  if(onProgress&&(!this.workshopProgress||this.workshopProgress.loaded!==this.workshopProgress.total))this.workshopListeners.add(onProgress);
  if(this.workshopProgress)onProgress?.(this.workshopProgress);
  if(!this.workshopRequest)this.workshopRequest=(async()=>{
   this.report(0,1,'Ricambi officina',true);
   await this.loadRequest;
   if(this.disposed)return this;
   if(!this.workshopReady){
    const parts=await readWorkshop51();
    this.ingest(parts);
    if(!this.disposed){this.workshopReady=true;this.useWorkshopParts();this.revision++;}
   }
   this.report(1,1,'Ricambi officina',true);return this;
  })().catch(error=>{this.workshopRequest=null;throw error;}).finally(()=>this.workshopListeners.clear());
  return this.workshopRequest;
 }
 ingest(gltf){
  // Replaced templates may still back live clones. Keep their buffers until the
  // kit closes, and dispose all unique resources once, including overwritten props.
  if(this.disposed){disposeRoots([gltf.scene]);return this;}
  this.source=gltf.scene;this.ownedRoots.add(gltf.scene);
  for(const root of [...gltf.scene.children]){
   if(!/^(PROP_|PART_|MECH_|ANIM_)/.test(root.name))continue;
   if(root.name.startsWith('PART_wheels_'))finishTyres(root);
   finishAssembly(root);root.removeFromParent();root.position.set(0,0,0);root.scale.setScalar(1);
   root.updateMatrixWorld(true);this.ownedRoots.add(root);this.items.set(root.name,root);
   const size=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
   this.footprints.set(root.name,Math.hypot(size.x,size.z)/2);
  }
  return this;
 }
 footprint(name){return this.footprints.get(name)??.7;}
 clone(name,compact=false){const template=(compact&&this.distanceParts?.get(name))||this.items.get(name);if(!template)return new THREE.Group();const root=template.clone(true);root.traverse(o=>{if(o.isMesh){o.userData.sharedAssets=true;o.castShadow=true;o.receiveShadow=true;}});return root;}
 instance(name,placements,parent){const template=this.items.get(name);if(!template||!placements.length)return;template.updateMatrixWorld(true);const object=new THREE.Object3D(),matrix=new THREE.Matrix4();
  template.traverse(part=>{if(!part.isMesh)return;const inst=new THREE.InstancedMesh(part.geometry,part.material,placements.length);inst.userData.sharedAssets=true;inst.castShadow=true;inst.receiveShadow=true;
   placements.forEach((p,i)=>{object.position.set(p.x,p.z??0,p.y);object.rotation.set(0,p.angle??0,0);const scale=p.scale??1;object.scale.setScalar(scale);object.updateMatrix();matrix.multiplyMatrices(object.matrix,part.matrixWorld);inst.setMatrixAt(i,matrix);});inst.computeBoundingSphere();parent.add(inst);
  });
 }
 destroy(){
  if(this.disposed)return;
  this.disposed=true;this.loadListeners.clear();this.workshopListeners.clear();
  disposeRoots(this.ownedRoots);this.ownedRoots.clear();this.items.clear();this.footprints.clear();this.distanceParts?.clear();
 }

}

export async function parseCompressedKit(bytes){if(typeof DecompressionStream==='undefined')throw new Error('Questo browser non supporta il kit 3D compresso');const decoded=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return gltfLoader61().parseAsync(decoded,'');}

async function readPackage(file){
 const url=new URL('../../assets/'+file,import.meta.url).href;
 if(!file.split('?')[0].endsWith('.gz'))return gltfLoader61().loadAsync(url);
 const response=await fetch(url);
 if(!response.ok)throw new Error('Pacchetto 3D non disponibile: '+response.status);
 return parseCompressedKit(await response.arrayBuffer());
}
function disposeRoots(roots){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 for(const root of roots)root.traverse(node=>{
  if(node.geometry)geometries.add(node.geometry);
  for(const material of [].concat(node.material??[]))materials.add(material);
 });
 for(const material of materials){
  for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
  material.dispose();
 }
 for(const geometry of geometries)geometry.dispose();
 for(const texture of textures)texture.dispose();
}

async function readWorkshop51(){
 const base=await readPackage('workshop49/parts.glb.gz?v=49.0.0');
 try{const detail=await readPackage('workshop51/parts.glb.gz?v=51.0.0');base.scene.add(...[...detail.scene.children]);return base;}catch(error){disposeRoots([base.scene]);throw error;}
}
