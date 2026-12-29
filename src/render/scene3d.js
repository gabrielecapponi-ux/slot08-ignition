import {dressGrid63,shell63,wearing63} from './grid63.js';
import {ArcadeFx53} from './arcade-fx53.js';
import {isPlaygroundWorld,createPlaygroundWorld} from './playground-world.js';
import {RoadReflections} from './road-reflections.js';
import {WeatherCanopy} from './weather-canopy.js';
import {tunnelCover,tunnelCoverAt,tunnelShade,installCarShelter} from './tunnel-lighting.js';
import {RainWaterSurface} from './rain-water-surface.js';
import {getNextLaneGate} from '../track/lane-gate.js';
import {litStartLamps} from '../motion/start-signal.js';
import {surfaceDetails} from './course-details.js';
import {SURFACE_RENDER_TYPES,setSurfaceTime} from './surface-materials.js';
import {precipitation} from './precipitation.js';
const STUDIO_GRADE={grade:[1,1,1.01]};
const WEATHER_LIGHT={
 rain:{key:'#bed0df',fill:'#9eaeba',power:.57,near:9,far:58},
 snow:{key:'#e1efff',fill:'#ccdce7',power:.75,near:7,far:49},
 sand:{key:'#ffd394',fill:'#cba779',power:.78,near:8,far:51},
 heat:{key:'#ffe0a8',fill:'#dfcba7',power:1.12,near:19,far:82}
};
import {installedGroup,fittingTravel,mechanicalView,inspectionShell} from './installation.js';
import {QualityGovernor,renderSize,outputSize,MOBILE_DISPLAY,measureDisplayRate} from './quality.js';
import {finishPaint} from './paint-finish.js';
import {finishCarDetail52} from './car-detail52.js';
import {signal63} from '../game/paints63.js';
import {PhotographicLighting} from './photographic-lighting.js';
import * as THREE from 'three';
import { VehicleModels } from './vehicle-models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { installHardware,atelierRoom,reflectionMap,setAtelierInspection ,setAtelierPhotograph} from './atelier.js';
import {fitAssemblyMounts,replacesStockCalipers} from './assembly48.js';
import { clubRoom } from './club-room.js';
import { buildModularTrack } from './modular-track.js';
import {localizeScenery,localizeRails} from './scenery-culling.js';
import {biomePhoto,hasLocationPhoto} from '../track/photo-biomes.js';
import { MiniatureWorld, THEMES, skyTexture } from './world.js';
import { lightingProfile } from './atmosphere.js';
import { AssetKit } from './asset-kit.js';
import { carSurface, installCarMotion, updateCarMotion } from './wheel-motion.js';
import { addCarStyle, hiddenStockPart } from './car-style.js';
import { effectiveParts } from '../game/workshop.js';
import { CameraRig } from '../camera/rig.js';
import {overviewFogOffset} from '../camera/overview.js';
import { racePose, crashPose } from './race-pose.js';
import {placeOnTrack} from './track-contact.js';
import {Obstacles51View} from './obstacles51.js';
import { ConductorGlints } from './conductor-glints.js';
import { ImpactEffects } from './impact.js';
import { RaceFx53 } from './race-fx53.js';
import { SkidEffects } from './skid-effects.js';
import {moodFor} from './mood54.js';
import {buildNeon,CarLights54} from './night54.js';
import {Sparks63} from './sparks63.js';
import {Cinema54} from './cinema54.js';
import {Probe62} from './probe62.js';
import {Lens55} from './lens55.js';
import {joinLamps56,joinRails56,joinShadows56,joinTrim56,joinWheels60} from './phone56.js';
import {patchMeshes63} from './detail63.js';
import {addTail} from './tail55.js';
import {ageCar,addPlate,paintValues,realPigment} from './car55.js';
import {realLook,roomEnvironment} from './real55.js';
import {Havoc54} from './havoc54.js';
import {SolidView61} from './solid61.js';
import {Effekseer61} from './effekseer61.js';
import {Show61} from './show61.js';

import {studioEnvironment,StudioMirror,wakeLamps} from './studio60.js';
import {PanoramaDome,panoramaURL,worldLook,installVividTone,STUDIO_LOOK,studioPanoramaURL} from './world-look53.js';

export class Scene3D {
 constructor(canvas,track,{context,onStatus,onLost,onRestored}={}){
  this.kind='3d';this.canvas=canvas;this.track=track;this.onStatus=onStatus;this.cars=new Map();this.frameSamples=[];this.disposed=false;this.lastTime=performance.now();this.garage=false;this.garageBackground=new THREE.Color('#dbe3e7');
  this.mobile = window.matchMedia(MOBILE_DISPLAY).matches;this.quality=new QualityGovernor('photo',{mobile:this.mobile});
  this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=installVividTone();this.renderer.toneMappingExposure=1.18;this.renderer.shadowMap.enabled=this.castsShadows();this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.raceFrustum=new THREE.Frustum();this.clipMatrix=new THREE.Matrix4();this.carSphere=new THREE.Sphere(new THREE.Vector3(),1);
  this.photoLighting=new PhotographicLighting(()=>{if(!this.disposed){this.applyLighting();this.dirty=true;}},undefined,{compact:this.mobile});
  this.heroUp=new THREE.Vector3();this.reflections=new RoadReflections({mobile:this.mobile});this.scene=new THREE.Scene();this.fallbackEnvironment=reflectionMap();this.scene.environment=this.fallbackEnvironment;
  this.camera=new THREE.PerspectiveCamera(48,1,.02,500);this.rig=new CameraRig(this.camera,track);
  this.hemi=new THREE.HemisphereLight(0xe8f4ff,0xb39b7f,1.85);this.scene.add(this.hemi);
  this.sun=new THREE.DirectionalLight(0xffedd2,2.4);this.sun.position.set(-5,14,6);this.sun.castShadow=true;this.sun.shadow.mapSize.setScalar(this.mobile ? 1024 : 1536);this.sun.shadow.bias=-.00008;this.sun.shadow.normalBias=.0012;this.sun.shadow.radius=1.55;this.scene.add(this.sun);this.scene.add(this.sun.target);
  this.fill=new THREE.DirectionalLight(0xbde8ff,.45);this.fill.position.set(5,4,-6);this.scene.add(this.fill);this.scene.add(this.fill.target);
  this.renderer.info.autoReset=false;
  this.ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#8b795f',roughness:.9}));this.ground.rotation.x=-Math.PI/2;this.ground.position.y=-.45;this.ground.receiveShadow=true;this.scene.add(this.ground);
  this.prototype=this.fallbackCar();
  this.switchGlow=new THREE.Mesh(new THREE.RingGeometry(.052,.067,24),new THREE.MeshBasicMaterial({color:0xffbd62,transparent:true,opacity:.75,depthWrite:false}));this.switchGlow.rotation.x=-Math.PI/2;this.scene.add(this.switchGlow);
  this.glints=new ConductorGlints();this.scene.add(this.glints.root);
  this.skidEffects=new SkidEffects(this.scene);this.impacts=new ImpactEffects(this.scene);this.raceFx=new RaceFx53(this.scene);this.sparks=new Sparks63(this.scene);this.arcadeFx=new ArcadeFx53(this.scene);this.carLights=new CarLights54(this.scene);this.havoc=new Havoc54(this.scene,{mobile:this.mobile});this.obstacles=new Obstacles51View(this.scene);this.solids=new SolidView61(this.scene);this.particles=new Effekseer61(this.renderer,this.scene);this.show=new Show61(this.particles);this.mobileMaterials(this.scene);
  this.brakeMarks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.075,.63),new THREE.MeshBasicMaterial({color:0xffa34d,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}),5);this.brakeTransform=new THREE.Object3D();this.scene.add(this.brakeMarks);
  this.stage=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,.035,64),new THREE.MeshStandardMaterial({color:'#50616d',metalness:.5,roughness:.25}));this.stage.position.y=-.018;this.stage.receiveShadow=true;this.stage.visible=false;this.scene.add(this.stage);
  this.garageLight=new THREE.PointLight(0xc4ecff,0,3);this.garageLight.position.set(.3,.65,.3);this.scene.add(this.garageLight);
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();
  this.preparationCancels=new Set();this.contextLost=false;
  this.lost=e=>{e.preventDefault();this.rig.cancelLaunch();this.contextLost=true;for(const cancel of this.preparationCancels)cancel();onLost?.();};this.restored=()=>this.restoreContext(onRestored);canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);this.ready=this.loadAssets();
 }
 restoreContext(onRestored){
  if(this.disposed)return;
  this.rig?.cancelLaunch();this.contextLost=false;this.garageAO?.destroy();this.garageAO=null;this.studioLight?.dispose();this.studioLight=null;this.studioMirror?.destroy();this.studioMirror=null;
  // Render-target pixels do not survive a lost context. Bind the CPU-backed
  // sky/HDR now; the normal preparation frame recaptures eligible track probes.
  this.trackEnvironmentTarget?.dispose();this.trackEnvironmentTarget=null;this.environmentPending=true;
  // Particle programs died with the old context: a fresh engine, loaded by the next preparation.
  this.probe?.reset();
  if(this.particles){this.show.reset();this.particles.destroy();this.show.particles=this.particles=new Effekseer61(this.renderer,this.scene);}
  this.applyLighting();this.resize();return onRestored?.();
 }
 batch(root,filter=()=>true){root.updateMatrixWorld(true);const buckets=new Map();root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!filter(o))return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld),role=carSurface(o.name,o.material.name),key=o.material.uuid+role+Boolean(g.index)+Object.keys(g.attributes).join(',');if(!buckets.has(key))buckets.set(key,{material:o.material,role,geometries:[]});buckets.get(key).geometries.push(g);});const group=new THREE.Group();for(const {material,role,geometries}of buckets.values()){const geo=mergeGeometries(geometries);if(geo){const m=new THREE.Mesh(geo,material);m.userData.carSurface=role;m.castShadow=true;m.receiveShadow=true;m.userData.ownGeometry=true;group.add(m);}geometries.forEach(g=>g.dispose());}return group;}
 async loadAssets(){
  this.fleet=new VehicleModels(()=>{this.dirty=true;});
  this.compactFleet=new VehicleModels(()=>{this.dirty=true;},{compact:true});
  let fleetLoaded=0,kitState={loaded:0,total:this.mobile?1:6,detail:'Ambiente 3D'};
  const progress=()=>{this.assetProgress={stage:'assets',loaded:fleetLoaded+kitState.loaded,total:1+kitState.total,detail:kitState.detail};this.assetProgressListener?.(this.assetProgress);};
  progress();
  const firstFleet=this.mobile?this.compactFleet:this.fleet;
  const result=await Promise.allSettled([
   firstFleet.load(0).then(value=>{fleetLoaded=1;progress();return value;}),
   new AssetKit().load({compact:this.mobile,onProgress:value=>{kitState=value;progress();}})
  ]);
  if(this.disposed){if(result[1].status==='fulfilled')result[1].value.destroy();return;}
  if(result[1].status==='fulfilled')this.kit=result[1].value;
  this.assetProgress={stage:'assets',loaded:1+kitState.total,total:1+kitState.total,detail:'Modelli disponibili'};
  this.assetProgressListener?.(this.assetProgress);
  this.dirty=true;this.onStatus?.(this.kit&&firstFleet.templates.size?'SCUDERIA · BLENDER 3D':'3D ESSENZIALE · ASSET NON DISPONIBILI');
  for(const r of result)if(r.status==='rejected')console.warn('Asset fallback',r.reason);
 }
 raceCompact(){return this.mobile;}
 // Real shadows on phones as well; only the two fluidity profiles give them up.
 castsShadows(){return this.garage?!this.mobile:!['race60','performance'].includes(this.quality.id);}
 raceBackground(){return this.dome?this.dome.color:this.sky;}
 // Phones draw shadows for what moves and for the raised deck; scenery keeps
 // only its painted contact, which halves the draw calls of the shadow pass.
 trimShadowCasters(){
  if(!this.mobile||!this.staticRoot)return;
  this.staticRoot.traverse(node=>{if(node.isMesh&&node.castShadow&&!node.userData.raceDeck)node.castShadow=false;});
 }
 loadPanorama(track){
  this.dome?.destroy();this.dome=null;this.roomLight?.dispose();this.roomLight=null;const look=worldLook(track.theme),url=panoramaURL(track.theme,{compact:this.mobile});
  if(!url)return Promise.resolve(null);
  const generation=this.worldGeneration;
  return new Promise(resolve=>new THREE.TextureLoader().load(url,texture=>{
   if(this.disposed||generation!==this.worldGeneration){texture.dispose();resolve(null);return;}
   this.dome=new PanoramaDome(track.theme,look,texture);this.dome.weather(track.weather);this.roomLight?.dispose();this.roomLight=realLook(track.theme)?roomEnvironment(texture.image,look):null;if(this.roomLight)this.applyLighting();if(this.mood)this.dome.mood(this.mood);this.scene.add(this.dome.mesh);
   this.dome.update(this.camera,!this.garage);if(!this.garage)this.scene.background=this.raceBackground();
   this.world?.detail51?.room?.setPanorama?.(true);this.dirty=true;resolve(texture);
  },undefined,()=>resolve(null)));
 }
 mobileMaterials(root){
  if(!this.mobile)return;
  root.traverse(node=>{for(const material of [node.material].flat().filter(Boolean))if(material.transparent&&material.side===THREE.DoubleSide)material.forceSinglePass=true;});
 }
 async prepareRace(session,{onProgress=()=>{}}={}){
  const report=async(stage,loaded,total,detail)=>{await onProgress({stage,loaded,total,detail});};
  this.assetProgressListener=value=>onProgress(value);
  try{
   await report('assets',this.assetProgress?.loaded??0,this.assetProgress?.total??1,'Caricamento modelli');
   await this.ready;this.assertPreparationContext();
   await report('assets',1,1,'Modelli pronti');
   if(this.garage)this.setGarage(false);
   await report('track',0,1,'Costruzione del circuito');await this.preparationYield();
   if(!this.staticRoot||this.track!==session.track||this.worldError){this.clearCars();this.setTrack(session.track);}
   await this.worldReady;this.assertPreparationContext();
   await report('track',1,1,'Circuito e scenografia pronti');
   await report('lighting',0,2,'Illuminazione HDR');
   await this.photoLighting.setTrack(session.track.theme);
   await report('lighting',1,2,'Riflessi HDR pronti');
   await this.skyReady;this.applyLighting();
   await report('lighting',2,2,'Panorama pronto');
   const fleet=this.raceCompact()?this.compactFleet:this.fleet;
   dressGrid63(session.cars,session.boss);
   const ids=[...new Set(session.cars.map(shell63))],total=ids.length+session.cars.length;
   await report('grid',0,total,'Preparazione auto della griglia');
   if(fleet.loadMany)await fleet.loadMany(ids,{retry:true,onProgress:value=>onProgress({stage:'grid',loaded:value.loaded,total,detail:value.detail})});
   else for(const [i,id] of ids.entries()){await fleet.load(id,{retry:true});await report('grid',i+1,total,'Auto caricata');}
   for(const id of ids)if(fleet.exact&&!fleet.exact(id)){
    const message='Una delle auto della griglia non è stata caricata. Tocca Riprova per completare la preparazione.';
    throw Object.assign(new Error(message),{userMessage:message});
   }
   for(const [i,car] of session.cars.entries()){
    this.modelFor(car,this.raceCompact());
    await report('grid',ids.length+i+1,total,'Auto pronta: '+car.name);await this.preparationYield();
   }
   // Allocate instance colours before a first crash changes the shader variant.
   for(const emitter of this.impacts.emitters)if(!emitter.chips.instanceColor){
    for(let i=0;i<emitter.chips.count;i++)emitter.chips.setColorAt(i,this.impacts.chipColor.set('#ffffff'));
   }
   if(!this.staticRoot.userData.warmSurfaces){
    const samples=SURFACE_RENDER_TYPES.map(type=>({type,start:1,length:.2,lane:0,color:'#81794c',label:'',short:''}));
    const warm=surfaceDetails(this.track,samples,{warnings:false});warm.visible=false;this.mobileMaterials(warm);this.staticRoot.add(warm);this.staticRoot.userData.warmSurfaces=true;
   }
   this.solids.taken=this.world?.detail51?.placements??[];
   await Promise.all([this.solids.prepare(session),this.particles.load()]);this.assertPreparationContext();
   this.trimShadowCasters();
   this.rig.startLaunch(session);
   this.render(session,1,true);
   await this.prepareShaders(session,report);
   await report('ready',0,1,'Preparazione del primo fotogramma');await this.calibrateDisplay();
   this.dirty=true;this.render(session,1);
   this.assertPreparationContext();this.finishPreparation();await report('ready',1,1,'Pronto per la partenza');
  }finally{this.assetProgressListener=null;}
 }
 async prepareGarage(session,{onProgress=()=>{}}={}){
  const report=async(stage,loaded,total,detail)=>{await onProgress({stage,loaded,total,detail});};
  this.assetProgressListener=value=>onProgress(value);
  try{
   await report('assets',this.assetProgress?.loaded??0,this.assetProgress?.total??1,'Caricamento officina');
   await this.ready;this.assertPreparationContext();if(!this.garage)return;
   await this.kit?.prepareWorkshop?.({onProgress:value=>onProgress({stage:'assets',...value})});
   await report('assets',1,1,'Ricambi pronti');
   await report('track',0,1,'Allestimento officina');this.prepareAtelier();
   await report('track',1,1,'Officina pronta');
   await report('lighting',0,2,'Luce dello studio HDR');await this.photoLighting.prepareStudio();
   await report('lighting',1,2,'Riflessi dello studio pronti');await this.clubReady;await this.studioReady;this.applyLighting();
   await report('lighting',2,2,'Illuminazione pronta');
   await report('grid',0,1,'Caricamento auto di precisione');
   await this.fleet.load(this.garageCar.chassis??0);this.modelFor(this.garageCar,false);
   await report('grid',1,1,'Auto di precisione pronta');
   this.dirty=true;this.render(session,1,true);
   await this.prepareShaders(session,report);
   await report('ready',0,1,'Preparazione del primo fotogramma');await this.calibrateDisplay();
   this.dirty=true;this.render(session,1);
   this.assertPreparationContext();this.finishPreparation();await report('ready',1,1,'Officina pronta');
  }finally{this.assetProgressListener=null;}
 }
 assertPreparationContext(){
  if(this.disposed)throw new Error('La scena 3D è stata chiusa.');
  if(this.contextLost||this.renderer.getContext().isContextLost())throw new Error('La grafica è stata interrotta. Riprova il caricamento.');
 }
 async awaitGpuPreparation(task){
  this.assertPreparationContext();
  let cancel;
  const lost=new Promise((_,reject)=>{cancel=()=>reject(new Error('La grafica è stata interrotta durante il caricamento.'));});
  this.preparationCancels.add(cancel);
  try{const result=await Promise.race([task,lost]);this.assertPreparationContext();return result;}
  finally{this.preparationCancels.delete(cancel);}
 }
 async preparationYield(){
  await new Promise(resolve=>(globalThis.requestAnimationFrame??(fn=>setTimeout(fn,0)))(resolve));
 }
 async calibrateDisplay(){
  if(typeof requestAnimationFrame!=='function'){await this.preparationYield();return;}
  // Measure the browser clock while no game frames are submitted. Low-power
  // 30 Hz displays must not look like GPU overload and lose image resolution.
  this.quality.setDisplayRate(await this.awaitGpuPreparation(measureDisplayRate()));
 }
 /* Filmed frames are drawn on an intermediate HDR picture, with linear colour and
    no tone curve: their programs are not the ones of the bare canvas. Compiling
    for the wrong one costs twice, and the second time with the page frozen. */
 filmedFrame(){return this.garage?this.filmedGarage():!!this.mood&&!['race60','performance'].includes(this.quality.id);}
 /* The circuit is out of sight from the garage, and the workshop from the circuit:
    no program is owed to them there. Hidden race effects are still warmed. */
 frameRoot(){
  const idle=new Set((this.garage?this.scene.children.filter(o=>!o.visible):[this.atelier,this.studioDome?.mesh]).filter(Boolean));
  if(!idle.size)return [this.scene];
  const walk=(node,visit)=>{if(idle.has(node))return;visit(node);for(const child of node.children)walk(child,visit);};
  return [{traverse:visit=>walk(this.scene,visit),traverseVisible(){}},this.scene];
 }
 compileFrame(){
  const r=this.renderer,[root,world]=this.frameRoot();
  if(!this.filmedFrame())return r.compileAsync(root,this.camera,world);
  const old=r.getRenderTarget();this.warmTarget??=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  r.setRenderTarget(this.warmTarget);
  // The programs are chosen before the promise is returned: only the waiting is asynchronous.
  try{return r.compileAsync(root,this.camera,world);}finally{r.setRenderTarget(old);}
 }
 async prepareShaders(session,report){
  await report('shaders',0,3,'Preparazione delle finiture');await this.preparationYield();
  const textures=new Set(),materials=new Set();
  this.scene.traverse(node=>{for(const material of [node.material].flat().filter(Boolean))materials.add(material);});
  await this.awaitGpuPreparation(Promise.all([...materials].flatMap(material=>[material.userData.ready,material.userData.substrateReady]).filter(Boolean)));
  this.tuneTextures();
  for(const material of materials){
   for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
   if(material.userData.carbonSwatch?.isTexture)textures.add(material.userData.carbonSwatch);
  }
  for(const texture of textures){
   const image=texture.image;
   if(image?.decode&&!image.complete)await image.decode().catch(()=>{});
   if(texture.image||texture.isDataTexture)this.renderer.initTexture(texture);
  }
  await report('shaders',1,3,'Finiture e riflessi pronti');
  this.renderer.shadowMap.enabled=this.castsShadows();
  await this.awaitGpuPreparation(this.compileFrame());
  await report('shaders',2,3,'Luce del circuito pronta');
  if(!this.garage&&this.reflections){await this.awaitGpuPreparation(this.reflections.prepare(this.renderer,this.scene,this.camera));this.reflections.render(this.renderer,this.scene,this.camera,this.reflectionPose,{wet:this.track.weather==='rain',profile:this.quality.id});}
  await report('shaders',3,3,'Ultimi dettagli pronti');
 }
 finishPreparation(){
  this.quality.reset();this.frameSamples=[];this.lastSubmitted=undefined;
  this.lastTime=performance.now();this.qualityWarmUntil=this.lastTime+1200;this.dirty=true;
 }
 contactShadow(){
  if(this.shadowTexture)return this.shadowTexture;
  // The floor of the car hides the light, and each tyre closes the last gap:
  // four darker prints are what glues a car to the road.
  const edge=96,data=new Uint8Array(edge*edge*4),wide=.195,deep=.115;
  for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
   const u=((x+.5)/edge*2-1)*wide,v=((y+.5)/edge*2-1)*deep,out=Math.hypot(Math.max(0,Math.abs(u)-.138),Math.max(0,Math.abs(v)-.060)),body=.90*Math.exp(-((out/.017)**1.25));
   const tyre=Math.exp(-(((Math.abs(u)-.094)/.030)**2+((Math.abs(v)-.064)/.017)**2)),rim=Math.min(1,Math.min(wide-Math.abs(u),deep-Math.abs(v))/.018);
   data.set([3,3,4,Math.round(255*Math.min(1,body+(1-body)*tyre)*rim)],(y*edge+x)*4);}
  const map=new THREE.DataTexture(data,edge,edge);map.needsUpdate=true;this.shadowTexture=map;return map;
 }
 fallbackCar(){const root=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(.3,.065,.15),new THREE.MeshStandardMaterial({name:'MAT_lime_enamel',color:0xc6f568,roughness:.25}));b.position.y=.06;root.add(b);const r=new THREE.Mesh(new THREE.BoxGeometry(.13,.045,.10),new THREE.MeshStandardMaterial({color:0x152b38}));r.position.y=.11;root.add(r);return root;}
 setTrack(track){this.worldGeneration=(this.worldGeneration??0)+1;this.worldError=null;this.world?.destroy?.();this.weatherCanopy?.destroy();this.weatherCanopy=new WeatherCanopy(track.weather);if(this.weatherCanopy.mesh)this.scene.add(this.weatherCanopy.mesh);this.surfacePatch=null;this.surfaceVisual=null;this.trackEnvironmentTarget?.dispose();this.trackEnvironmentTarget=null;this.environmentPending=true;this.track=track;this.photoLighting.setTrack(track.theme);if(this.staticRoot){this.scene.remove(this.staticRoot);this.disposeRoot(this.staticRoot);}this.staticRoot=buildModularTrack(track,this.kit);this.reflections.bind(this.staticRoot);this.waterSurface=track.rainWater?new RainWaterSurface(track):null;if(this.waterSurface)this.staticRoot.add(this.waterSurface.mesh);this.shelterShade=tunnelShade(track);this.staticRoot.add(this.shelterShade);this.precip=precipitation(track);if(this.precip)this.staticRoot.add(this.precip);this.staticRoot.updateMatrixWorld(true);this.staticRoot.traverse(o=>{o.matrixAutoUpdate=false;});if(isPlaygroundWorld(track.theme)){
    const generation=this.worldGeneration,placeholder=new THREE.Group(),parent=this.staticRoot;
    this.world={root:placeholder,groundHeight:()=>0,update(){}};parent.add(placeholder);
    this.worldReady=createPlaygroundWorld(track,{compact:this.mobile,onProgress:value=>this.assetProgressListener?.({stage:'track',...value})}).then(world=>{
      if(this.disposed||generation!==this.worldGeneration){world.destroy();return null;}
      placeholder.removeFromParent();this.world=world;parent.add(world.root);world.root.updateMatrixWorld(true);if(this.mobile)patchMeshes63(world.root);
      world.root.traverse(node=>{node.matrixAutoUpdate=false;});if(this.dome)world.detail51?.room?.setPanorama?.(true);this.mobileMaterials(world.root);
      this.rig.groundHeight=world.groundHeight;this.tuneTextures();this.dirty=true;return world;
    }).catch(error=>{if(generation===this.worldGeneration)this.worldError=error;throw error;});
    // setTrack is also used for a menu preview; preparation surfaces the failure
    // and retries it rather than leaving an unhandled background rejection.
    this.worldReady.catch(()=>{});
  }else{this.world=new MiniatureWorld(track,this.kit);this.staticRoot.add(this.world.root);this.worldReady=Promise.resolve(this.world);}
  const page=this.canvas.closest?.('#app');if(page)page.dataset.real=String(!!realLook(track.theme));
  this.mood=worldLook(track.theme)?moodFor(track):null;this.neon=null;if(this.mood?.neon)this.staticRoot.add(this.neon=buildNeon(track,this.mood.neon));if(track.meeting&&!this.mood&&!biomePhoto(track.theme)&&track.theme!=='canyon')this.staticRoot.add(clubRoom(track));localizeScenery(this.staticRoot);localizeRails(this.staticRoot);if(this.mobile){joinRails56(this.staticRoot);patchMeshes63(this.staticRoot);}this.scene.add(this.staticRoot);
  // Build crash shelter volumes behind the track loader, before any impact.
  tunnelCoverAt(track,{x:0,y:0,z:0});
  const theme=THEMES[track.theme]??THEMES.forest;this.sky?.dispose();this.sky=skyTexture(track.theme,track.index,this.mobile,track.meeting?.world);this.scene.background=this.sky;this.raceFog=new THREE.Fog(worldLook(track.theme)?.haze??theme.sky,28,102);this.scene.fog=this.raceFog;this.ground.material.color.set(theme.floor);this.applyLighting();const panorama=panoramaURL(track.theme),photo=panorama?null:biomePhoto(track.theme,{compact:this.mobile}),placeholder=this.sky;
  this.skyReady=panorama?this.loadPanorama(track):photo?new Promise(resolve=>new THREE.TextureLoader().load(photo,texture=>{
    if(this.disposed||this.sky!==placeholder){texture.dispose();resolve(null);return;}
    texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
    this.sky=texture;if(!this.garage)this.scene.background=texture;
    this.trackEnvironmentTarget?.dispose();this.trackEnvironmentTarget=null;this.environmentPending=false;
    this.applyLighting();placeholder.dispose();this.dirty=true;resolve(texture);
  },undefined,()=>resolve(null))):Promise.resolve(null);
  this.mobileMaterials(this.staticRoot);
  this.rig.setTrack(track);this.obstacles?.setTrack(track);this.rig.groundHeight=this.world.groundHeight;this.tuneTextures();this.dirty=true;
 }
 applyLighting(){
  if(!this.sun||!this.track)return;
  this.belowLit=false;const b=this.track.bounds,garage=this.garage,club=garage;
  const profile=lightingProfile(this.track.theme,this.track.index,club);
  const photographic=garage?(this.renderer.compile?(this.studioLight??=studioEnvironment(this.renderer)).texture:this.photoLighting.studio):this.photoLighting.track;
  const x=garage?0:(b.minX+b.maxX)/2,z=garage?0:(b.minY+b.maxY)/2;
  const radius=garage?3:.52*Math.hypot(b.maxX-b.minX,b.maxY-b.minY)+3;
  this.lightBase=null; // New lights: a blackout must not bring back the old ones.
  const reach=radius*1.8,dx=reach*Math.cos(profile.azimuth),dz=reach*Math.sin(profile.azimuth);
  this.sun.target.position.set(x,0,z);
  this.sun.position.set(x+dx,reach*Math.tan(profile.altitude),z+dz);
  this.sun.color.set(garage?'#fff8f1':profile.key);this.sun.intensity=garage?1.9:profile.power;
  this.hemi.color.set(garage?'#e8f1ff':profile.sky);this.hemi.groundColor.set(profile.bounce);this.hemi.intensity=photographic?(this.mobile?(garage?.38:.62):(garage?.18:.40)):profile.ambient;
  this.fill.target.position.set(x,0,z);this.fill.position.set(x-dx*.6,reach*.35,z-dz*.6);this.fill.intensity=photographic?(this.mobile?.18:(garage?.06:.10)):profile.fill;this.renderer.toneMappingExposure=garage?(this.filmedGarage()?1.25:1.06):1.0;
  const look=garage?null:worldLook(this.track.theme);
  if(look){this.sun.intensity*=look.sun;this.hemi.intensity*=look.ambient;this.renderer.toneMappingExposure=1.06;}
  const mood=garage?null:this.mood;
  if(this.havoc){const film=!!realLook(this.track.theme),gem=this.arcadeFx?.cells?.material;this.havoc.smoke.material.color.set(film?'#75685b':'#ffffff');this.skidEffects.smoke.material.color.set(film?'#75685b':'#ffffff');if(gem){gem.emissiveIntensity=film?.32:1.5;gem.roughness=film?.06:.18;}}
  if(mood){
   // A low key light gives long shadows; the lamps on track do the rest.
   this.sun.color.set(mood.sun);this.sun.intensity=profile.power*look.sun*mood.sunPower;this.sun.position.y=reach*Math.tan(mood.low);
   this.hemi.color.set(mood.hemiSky);this.hemi.groundColor.set(mood.hemiGround);this.hemi.intensity*=mood.hemi*(this.mobile?1:1.7);this.fill.intensity*=.5;
   this.renderer.toneMappingExposure=mood.exposure;this.raceFog?.color.set(mood.fog);this.dome?.mood(mood);
  }
  this.scene.backgroundIntensity=garage?1:this.track.weather==='rain'?.74:this.track.weather==='snow'?.88:1;
  const sky=garage?null:WEATHER_LIGHT[this.track.weather];
  if(sky&&this.raceFog&&mood){this.raceFog.near=sky.near;this.raceFog.far=sky.far;}
  else if(sky&&this.raceFog){
    this.sun.color.set(sky.key);this.sun.intensity*=sky.power;
    this.hemi.color.set(sky.fill);this.raceFog.color.set(sky.fill);
    this.raceFog.near=sky.near;this.raceFog.far=sky.far;
  }
  if(garage)this.sun.shadow.normalBias=.0012;
  Object.assign(this.sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:reach*3+10});
  this.sun.shadow.camera.updateProjectionMatrix();
  this.scene.environment=(garage?null:this.roomLight)??photographic??(garage?(this.clubPanorama??this.fallbackEnvironment):(this.trackEnvironmentTarget?.texture??(club?(this.clubPanorama??this.fallbackEnvironment):this.sky)));
  this.scene.environmentIntensity=photographic?(garage?1.0:.94):(garage?.95:club?.94:.72);
  if(!garage&&this.track.weather==='rain')this.scene.environmentIntensity*=.86;
  if(mood)this.scene.environmentIntensity*=mood.env;
  for(const car of this.cars.values())car.traverse(node=>{for(const material of [node.material].flat().filter(Boolean)){
   if(material.userData.paintFinish){finishPaint(material,{environment:this.scene.environment,rotation:this.scene.environmentRotation});paintValues(material,garage?1:this.roomLight?2.1:1.1);}
   if(material.userData.workshopGlass)this.bindWorkshopGlass(material);
   if(material.userData.workshopTrim)this.bindWorkshopTrim(material);
  }});
  // An explicit shared environment lets the carbon finish control its own
  // reflection strength in r180, independently of the brighter mobile scene.
  this.staticRoot?.traverse(node=>{
    if(node.name!=='Piano in carbonio')return;
    for(const material of [node.material].flat().filter(Boolean))if(material.envMap!==this.scene.environment){
      material.envMap=this.scene.environment;material.envMapRotation.copy(this.scene.environmentRotation);material.needsUpdate=true;
    }
  });
 }
 /** Satin black under a ceiling of lamps: at full strength their reflection turns
  * every upward face grey. The trim keeps a third of it and stays black. */
 bindWorkshopTrim(material){
  if(material.envMap!==this.scene.environment){material.envMap=this.scene.environment;material.needsUpdate=true;}
  material.envMapRotation.copy(this.scene.environmentRotation);material.envMapIntensity=.30;material.userData.workshopTrim=true;
 }
 bindWorkshopGlass(material){
  // Shared HDR stays owned by PhotographicLighting. Only the workshop's
  // private glazing copy opts in; race glass retains its scene environment.
  if(material.envMap!==this.scene.environment){material.envMap=this.scene.environment;material.needsUpdate=true;}
  material.envMapRotation.copy(this.scene.environmentRotation);
  material.envMapIntensity=.85;material.roughness=.14;material.userData.workshopGlass=true;
 }
 captureTrackEnvironment(){
  if(this.mobile||hasLocationPhoto(this.track.theme)||this.photoLighting.track||['race60','performance'].includes(this.quality.id)||!this.environmentPending||!this.kit||this.garage)return;
  this.environmentPending=false;
  const target=new THREE.WebGLCubeRenderTarget(this.quality.profile.probe,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const probe=new THREE.CubeCamera(.08,160,target),b=this.track.bounds;
  probe.position.set((b.minX+b.maxX)/2,2.1,(b.minY+b.maxY)/2);
  const hidden=[...this.cars.values(),this.switchGlow,this.glints.root,this.skidEffects.ink,this.skidEffects.smoke,this.brakeMarks].filter(Boolean);
  const visibility=hidden.map(o=>o.visible);hidden.forEach(o=>o.visible=false);
  const environment=this.scene.environment;
  try{
   // A single static probe per circuit includes buildings, foliage and barriers.
   // It is not a per-frame mirror or a reflection of moving competitors.
   this.scene.environment=this.sky;probe.update(this.renderer,this.scene);
   this.trackEnvironmentTarget=target;this.applyLighting();
  }catch(error){target.dispose();this.scene.environment=environment;console.warn('Riflessi ambiente semplificati',error);}
  finally{hidden.forEach((o,i)=>o.visible=visibility[i]);}
 }
 filmedGarage(){return this.garage&&['photo','quality','ultra'].includes(this.quality?.id);}
 launchActive(){return !!this.rig.launch&&!this.rig.motion.matches;}
 skipLaunch(){this.rig.cancelLaunch();this.dirty=true;}
 setView(view){this.rig.setMode(view);this.applyLighting();this.dirty=true;}
 fitPart(key){this.fit={key,start:performance.now()};this.dirty=true;}
 prepareAtelier(){
  if(this.atelier)return;
  this.atelier=atelierRoom();this.scene.add(this.atelier);this.photoLighting.prepareStudio();
  this.studioReady=new Promise(resolve=>new THREE.TextureLoader().load(studioPanoramaURL({compact:this.mobile}),texture=>{
    if(this.disposed){texture.dispose();resolve(null);return;}
    this.studioDome=new PanoramaDome('studio',STUDIO_LOOK,texture);this.scene.add(this.studioDome.mesh);
    setAtelierPhotograph(this.atelier,true);this.garageBackground.set(STUDIO_LOOK.haze);this.studioDome.update(this.camera,this.garage);
    this.dirty=true;resolve(texture);
  },undefined,()=>resolve(null)));
  this.clubReady=this.mobile?Promise.resolve(null):new Promise(resolve=>new THREE.TextureLoader().load(new URL('../../assets/club-light.webp',import.meta.url).href,texture=>{
    if(this.disposed){texture.dispose();resolve(null);return;}
    texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
    this.clubPanorama=texture;this.applyLighting();
    this.dirty=true;resolve(texture);
  },undefined,()=>resolve(null)));
 }
 setGarageMacro(flag){this.garageMacro=!!flag;this.dirty=true;this.lastSubmitted=undefined;}
 setGarage(flag,appearance,upgrades,chassis=0){if(flag){this.skipLaunch();this.prepareAtelier();}if(this.garage!==flag){this.rig.initial=true;this.fit=null;this.garageEntry=performance.now();this.quality.reset();this.qualityWarmUntil=this.garageEntry+1800;if(flag)this.resize();this.frameSamples=[];this.lastSubmitted=undefined;}this.garage=flag;this.rig.garage=flag;this.applyLighting();if(flag)this.garageCar={id:'workshop',name:'GT-08',ai:true,color:appearance.paint,appearance,upgrades,chassis};else{this.garageAO?.destroy();this.garageAO=null;this.clearCars();this.camera.clearViewOffset();this.scene.background=this.raceBackground();}this.dirty=true;}
 setGarageView(angle){this.rig.detail=null;this.rig.zoom=1;this.rig.elevation=.28;this.rig.garageAngle=angle;this.rig.manual=true;this.dirty=true;}
 centerGarage(){this.setGarageView(.65);this.rig.initial=true;}
 inspect(key){this.rig.detail=key;this.rig.manual=true;this.rig.zoom=1;this.rig.garageAngle=key==='wing'||key==='motor'?2.5:.65;this.rig.elevation=['brake','under','grip','brush','gearing','diffuser'].includes(key)?-.65:key==='motor'?-.30:.28;this.dirty=true;}
 orbit(dx,dy){this.rig.manual=true;this.rig.garageAngle=(this.rig.garageAngle??.8)+dx;this.rig.elevation=THREE.MathUtils.clamp((this.rig.elevation??.45)+dy,-1.3,1.35);this.dirty=true;}
 magnify(factor){this.rig.zoom=THREE.MathUtils.clamp((this.rig.zoom||1)*factor,.6,2.1);this.dirty=true;}
 disposeCar(root){this.reflections?.remove(root);root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.userData.ownGeometry)gs.add(o.geometry);if(o.userData.ownMaterial){if(o.userData.beacon)o.material.map?.dispose();ms.add(o.material);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 clearCars(){for(const root of this.cars.values())this.disposeCar(root);this.cars.clear();}
 modelFor(car,compact=false){
  const fleet=compact?this.compactFleet:this.fleet,other=compact?this.fleet:this.compactFleet;
  const owner=car;car=wearing63(car);
  const source=fleet?.forChassis(car.chassis)??other?.templates.get(car.chassis);
  const existing=this.cars.get(car.id);if(car.id!=='workshop'&&existing?.userData.owner===owner&&existing.userData.sourceId===source?.uuid&&existing.userData.kit===this.kit&&existing.userData.kitRevision===(this.kit?.revision??0)&&existing.userData.compact===compact)return existing;const look=effectiveParts(car),key=JSON.stringify([source?.uuid,this.kit?.revision??0,!!this.kit,compact,look,car.color,car.chassis,car.upgrades,car.id==='workshop'&&this.rig.detail]),old=this.cars.get(car.id);if(old&&old.userData.key===key)return old;if(old)this.disposeCar(old);
  const root=source?this.batch(source,o=>!hiddenStockPart(o.name,look)&&!(replacesStockCalipers(this.kit,car.upgrades?.brake??0)&&/^GT_brake_caliper/.test(o.name))&&!(car.id==='workshop'&&this.rig.detail==='glass'&&/^GT_(roof|glazing)/.test(o.name))):this.prototype.clone(true);root.userData.key=key;root.userData.owner=owner;root.userData.kit=this.kit;root.userData.kitRevision=this.kit?.revision??0;root.userData.compact=compact;root.userData.sourceId=source?.uuid;root.rotation.order='YZX';
  root.traverse(o=>{if(o.isMesh&&/^(MAT_lime_enamel|MAT_smoked_glass|MAT_seat)/.test(o.material.name)){o.material=o.material.clone();o.material.color.set(o.material.name.startsWith("MAT_smoked_glass")?look.glass:o.material.name.startsWith("MAT_seat")?look.seat:realPigment(car.color??look.paint));o.userData.ownMaterial=true;}});addCarStyle(root,car,this.kit,compact,source,{excludeRoof:car.id==='workshop'&&this.rig.detail==='glass'});
  root.traverse(node=>{
   const m=node.material;
   if(car.id==='workshop'&&m?.isMeshPhysicalMaterial&&m.name.startsWith('MAT_smoked_glass'))this.bindWorkshopGlass(m);
   if(car.id==='workshop'&&m?.name==='MAT_shell63'){if(!node.userData.ownMaterial){node.material=m.clone();node.userData.ownMaterial=true;}this.bindWorkshopTrim(node.material);}
   if(m?.isMeshPhysicalMaterial&&m.name.startsWith('MAT_lime_enamel')){
    m.emissive.set(0);m.emissiveIntensity=0;
    finishPaint(m,{environment:this.scene.environment,rotation:this.scene.environmentRotation});paintValues(m,this.garage?1:this.roomLight?2.1:1.1);
   }
  });installHardware(root,car,source?.userData.hasSeats,{kit:this.kit,race:car.id!=='workshop'});fitAssemblyMounts(root,source);finishCarDetail52(root);installCarMotion(root,source);
  if(source&&!(car.id==='workshop'&&mechanicalView(this.rig.detail))){addTail(root,source,car);addPlate(root,source,car);}
  if(car.id==='workshop'){
    if(mechanicalView(this.rig.detail))root.traverse(node=>{
      if(!node.isMesh||installedGroup(node)||!(inspectionShell(node.name,node.material.name)||node.userData.ownGeometry))return;
      if(!node.userData.ownMaterial){node.material=node.material.clone();node.userData.ownMaterial=true;}
      node.material.transparent=true;node.material.opacity=.18;node.material.depthWrite=false;
    });
    root.userData.fittings=[];
    for(const node of root.children){const group=installedGroup(node);if(!group)continue;
      const parts=group==='wheels'&&node.children.length?node.children:[node];
      for(const part of parts)root.userData.fittings.push({node:part,group,base:part.position.clone()});}
  }
  ageCar(root,car.chassis??0);if(car.id==='workshop')wakeLamps(root);
  if(car.id!=='workshop')installCarShelter(root);
  root.userData.bodyBounds=new THREE.Box3().setFromObject(root);
  if(!car.ai){const label=document.createElement('canvas');label.width=96;label.height=64;const ctx=label.getContext('2d');ctx.fillStyle=signal63(car.color);ctx.beginPath();ctx.roundRect(9,3,78,46,12);ctx.fill();ctx.beginPath();ctx.moveTo(39,49);ctx.lineTo(48,62);ctx.lineTo(57,49);ctx.fill();ctx.fillStyle='#11151d';ctx.font='bold 29px sans-serif';ctx.textAlign='center';ctx.fillText(car.id==='player'?'P1':car.id.toUpperCase(),48,36);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(label),depthTest:false,depthWrite:false,toneMapped:false}));sprite.userData.ownMaterial=true;sprite.userData.beacon=true;sprite.renderOrder=10;root.add(sprite);root.userData.beacon=sprite;}
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(.39,.23),new THREE.MeshBasicMaterial({color:'#000000',map:this.contactShadow(),transparent:true,opacity:.96,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  shade.rotation.x=-Math.PI/2;shade.position.y=.0012;shade.userData.ownGeometry=true;shade.userData.ownMaterial=true;shade.name='Ombra di contatto';root.add(shade);root.userData.contactShadow=shade;
  if(this.mobile&&car.id!=='workshop'){joinLamps56(root);joinShadows56(root,car.ai?.011:.0075);if(car.ai){joinTrim56(root);joinWheels60(root);}}
  this.mobileMaterials(root);this.scene.add(root);this.cars.set(car.id,root);if(car.id!=='workshop')this.reflections?.add(root);return root;
 }
 setQuality(id){
  this.quality.mobile=this.mobile;this.quality.setProfile(id);if(this.mobile||!['photo','quality','ultra'].includes(id)){this.garageAO?.destroy();this.garageAO=null;}const p=this.quality.profile,size=this.mobile?p.mobileShadow:p.shadow;
  if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.setScalar(size);this.sun.shadow.needsUpdate=true;}
  this.trackEnvironmentTarget?.dispose();this.trackEnvironmentTarget=null;this.environmentPending=true;this.applyLighting();this.tuneTextures();this.resize();
 }
 tuneTextures(){
  if(!this.renderer||!this.scene)return;
  const max=Math.min(this.renderer.capabilities.getMaxAnisotropy(),this.quality.profile.anisotropy);
  this.scene.traverse(o=>{for(const m of [o.material].flat().filter(Boolean)){m.userData.anisotropy=max;for(const t of ['map','normalMap','roughnessMap','bumpMap','anisotropyMap','clearcoatRoughnessMap'].map(key=>m[key]).concat(m.userData.carbonSwatch)){if(t&&t.anisotropy!==max){t.anisotropy=max;t.needsUpdate=true;}}}});
 }
 resize(){const {width,height}=this.canvas.parentElement.getBoundingClientRect();if(!width||!height)return;
  this.mobile=window.matchMedia(MOBILE_DISPLAY).matches;this.reflections.mobile=this.mobile;
  if(this.quality.mobile!==this.mobile){this.quality.mobile=this.mobile;this.quality.setProfile(this.quality.id);if(this.mobile){this.garageAO?.destroy();this.garageAO=null;}}
  let size=renderSize({width,height,dpr:devicePixelRatio||1,mobile:this.mobile,profile:this.quality.id,scale:this.quality.scale,maxSize:this.renderer.capabilities.maxTextureSize});
  this.sceneSize=size;if(this.split){const out=outputSize({width,height,dpr:devicePixelRatio||1,relief:this.quality.relief,maxSize:this.renderer.capabilities.maxTextureSize});this.sceneSize={width:Math.min(size.width,out.width),height:Math.min(size.height,out.height),ratio:Math.min(size.ratio,out.ratio)};size=out;}
  if(this.drawSize?.ratio!==size.ratio||this.canvas.width!==size.width||this.canvas.height!==size.height)
    this.renderer.setDrawingBufferSize(width,height,size.ratio);
  this.drawSize=size;
  this.rig.mobileRace=width<=650 || (width<=1100 && (this.mobile || height<=550));
  this.camera.aspect=width/height;this.camera.updateProjectionMatrix();this.dirty=true;
 }
 updateShadowFocus(playerModel){
  if(this.garage||!playerModel||['top','iso'].includes(this.rig.mode))return;
  const radius=this.mobile?4.5:5.5,shadow=this.sun.shadow.camera;
  const step=radius*2/this.sun.shadow.mapSize.x;
  // The offset must exceed one shadow pixel, or a low sun draws the road's own grid on it.
  this.sun.shadow.normalBias=step*.85;
  const focus=playerModel.position,dx=this.sun.position.x-this.sun.target.position.x,dz=this.sun.position.z-this.sun.target.position.z;
  const x=Math.round(focus.x/step)*step,z=Math.round(focus.z/step)*step;
  this.sun.target.position.set(x,focus.y,z);this.sun.position.x=x+dx;this.sun.position.z=z+dz;
  if(shadow.right!==radius){Object.assign(shadow,{left:-radius,right:radius,top:radius,bottom:-radius});shadow.updateProjectionMatrix();this.renderer.shadowMap.needsUpdate=true;}
 }
 submitFrame(rawDt,playerModel){
  const split=!this.garage&&this.quality.id==='ultra'&&!!this.mood&&!!realLook(this.track.theme);
  if(this.resizePending||split!==!!this.split){this.split=split;this.resizePending=false;this.resize();}
  const frameDelta=this.lastSubmitted===undefined?rawDt:(this.lastTime-this.lastSubmitted)/1000;this.lastSubmitted=this.lastTime;
  if(!this.parked&&frameDelta>0&&frameDelta<2){this.frameSamples.push(frameDelta);if(this.frameSamples.length>180)this.frameSamples.shift();}
  // Contact patches follow each car every frame; refresh the costly scene shadow less often on mobile.
  this.renderer.shadowMap.enabled=this.castsShadows();
  this.renderer.shadowMap.autoUpdate=this.garage&&!this.mobile;
  // A moving car leaves its own shadow behind if the map skips frames.
  if(!this.garage&&this.renderer.shadowMap.enabled){
    this.renderer.shadowMap.needsUpdate=true;
  }
  this.updateShadowFocus(playerModel);
  this.renderer.info.reset();
  this.reflections?.render(this.renderer,this.scene,this.camera,this.reflectionPose,{garage:this.garage,wet:this.track.weather==='rain',profile:this.split&&this.quality.relief>1?'performance':this.quality.id});
  // The player shares the world's depth buffer. Real loop decks, bridge spans
  // and rivals occlude it normally; camera framing must never override depth.
  if(this.garage&&this.atelier){
   this.studioMirror??=new StudioMirror({mobile:this.mobile});
   for(const mesh of this.atelier.userData.mirrors??[])if(mesh.userData.polished!==this.studioMirror){mesh.userData.polished=this.studioMirror;this.studioMirror.polish(mesh.material,{gain:.55,haze:.3});}
   this.studioMirror.render(this.renderer,this.scene,this.camera,this.atelier.userData.mirrorHeight,this.atelier.userData.inspectionSupports);
  }
  // The last picture of the road must not stay on a car in the garage, nor on a lighter profile.
  if(this.probe?.fresh&&(this.garage||!this.mood||['race60','performance'].includes(this.quality.id)))this.probe.reset();
  if(this.filmedGarage()){
   // The stand is filmed through the same lens as the race.
   this.garageAO??=new Lens55(this.renderer,{mobile:this.mobile});
   this.garageAO.render(this.scene,this.camera,this.canvas.width,this.canvas.height,{subject:this.rig.focus,road:false,still:true,mood:STUDIO_GRADE});
  }else if(!this.garage&&this.filmedFrame()){
   const Lens=realLook(this.track.theme)?Lens55:Cinema54;if(this.cinema&&this.cinema.constructor!==Lens){this.cinema.destroy();this.cinema=null;}
   this.cinema??=new Lens(this.renderer,{mobile:this.mobile});
   const hero=this.cars.get('player');if(realLook(this.track.theme)&&hero?.visible){this.probe??=new Probe62(this.renderer,{mobile:this.mobile});this.probe.update(this.scene,this.staticRoot,hero.position,this.heroUp.set(0,1,0).applyQuaternion(hero.quaternion),1-(this.quality.relief>1?1:0));}else this.probe?.reset();
   const shot=this.split?this.sceneSize:this.canvas;this.cinema.render(this.scene,this.camera,shot.width,shot.height,{relief:this.quality.relief??0,output:this.canvas,...this.lens,mood:this.mood,subject:this.rig.renderSubject,dt:Math.min(.05,frameDelta),still:this.rig.motion.matches});
  }else this.renderer.render(this.scene,this.camera);
  const cost=performance.now()-this.lastTime;
  // Resizing clears the drawing buffer. Doing it here would present an empty
  // (black) frame, so the new size is applied just before the next draw.
  if(!this.parked&&this.lastTime>=(this.qualityWarmUntil??0)&&this.quality.sample(rawDt,cost)){this.resizePending=true;this.dirty=true;}
 }
 render(session,alpha=1,prepareOnly=false){
  const now=performance.now();
  const parked=this.mobile&&!this.garage&&!this.launchActive()&&!this.rig.transitioning&&['race60','performance'].includes(this.quality.id)
    &&(session.status==='countdown'||session.status==='paused');
  const lamps=session.status==='countdown'?litStartLamps(session.countdown):-1;
  // The HUD and physics continue at display cadence. The stationary grid
  // needs a new world frame for a lamp, an asset, or a scenery animation.
  if(!prepareOnly&&parked&&this.parked===session.status&&session.track===this.track&&!this.dirty&&this.gridLamps===lamps){
    const interval=session.status==='paused'?Infinity:this.track.weather==='dry'?350:100;
    if(now-this.lastTime<interval)return;
  }
  const returning=this.parked&&!parked;
  const rawDt=returning?0:(now-this.lastTime)/1000,dt=Math.min(.05,rawDt);
  this.parked=parked?session.status:null;this.gridLamps=lamps;this.lastTime=now;
  if(returning)this.lastSubmitted=undefined;
  if(parked){if(session.status==='paused')this.rig.initial=true;this.dirty=false;}
  if(!this.garage&&(!this.staticRoot||session.track!==this.track)){this.clearCars();this.setTrack(session.track);}
  if(this.weatherCanopy?.mesh)this.weatherCanopy.mesh.visible=!this.garage;
  this.dome?.update(this.camera,!this.garage);this.studioDome?.update(this.camera,this.garage);
  if(this.garage){this.glints.root.visible=false;this.skidEffects.spray.mesh.visible=false;this.skidEffects.surfaceKicks.mesh.visible=false;}
  if(this.atelier)this.atelier.visible=this.garage;if(this.staticRoot)this.staticRoot.visible=!this.garage;this.ground.visible=!this.garage&&!hasLocationPhoto(this.track.theme)&&!isPlaygroundWorld(this.track.theme);this.stage.visible=false;this.garageLight.intensity=this.garage?.08:0;if(this.garage){this.garageLight.color.set(0xc4ecff);this.garageLight.distance=3;this.garageLight.position.set(.3,.65,.3);}this.skidEffects.ink.visible=!this.garage;this.skidEffects.smoke.visible=!this.garage;
  this.impacts.update(session.cars,!this.garage&&!this.rig.motion.matches);
  this.raceFx.update(session,dt,!this.garage&&!this.rig.motion.matches);
  this.sparks.update(session,this.cars,this.camera,dt,!this.garage&&!this.rig.motion.matches);
  this.arcadeFx.update(session,dt,!this.garage,alpha,this.rig.motion.matches,this.particles.ready&&!this.rig.motion.matches);
  this.obstacles?.update(this.track,session.elapsed,!this.garage);
  if(this.garage&&!this.dirty&&(this.rig.motion.matches||this.garageMacro)&&!prepareOnly)return;
  if(this.garage){this.carLights.update(session,this.cars,this.camera,null,false);this.havoc.update(session,0,this.camera,false);this.solids.update(session,false);this.show.update(session,0,this.camera,false);}
  if(this.garage){this.dirty=false;this.scene.background=this.garageBackground;this.scene.fog=null;for(const m of this.cars.values())m.visible=false;const car=this.modelFor(this.garageCar);car.visible=true;car.position.set(0,.23,0);const entry=this.rig.motion.matches?0:Math.max(0,1-(now-this.garageEntry)/680)**3;
   car.rotation.set(0,-.32*entry,0);
   const travel=fittingTravel(this.fit?.key,now-(this.fit?.start??0));
   for(const {node,group,base} of car.userData.fittings??[]){
     node.position.copy(base);
     if(group===this.fit?.key){node.position.x+=travel[0];node.position.y+=travel[1];node.position.z+=travel[2]*(base.z<0?-1:1);}
   }
   this.rig.garageBounds=car.userData.bodyBounds;this.switchGlow.visible=false;this.brakeMarks.visible=false;this.rig.update(session,dt);this.studioDome?.update(this.camera,true);
   const underneath=this.camera.position.y<this.rig.focus.y;setAtelierInspection(this.atelier,underneath);
   // An inspection lamp follows the visitor under the car.
   if(underneath!==!!this.belowLit){if(underneath){this.fill.position.set(.9,-2.4,1.1);this.fill.target.position.set(0,.2,0);this.fill.intensity=3;this.belowLit=true;}else this.applyLighting();}
   if(underneath)this.stage.visible=false;
   if(!prepareOnly)this.submitFrame(rawDt);return;}
  if(!this.scene.fog)this.scene.fog=this.raceFog;
  if(this.surfacePatch!==this.track.activeSurface){
    if(this.surfaceVisual){this.surfaceVisual.removeFromParent();this.disposeRoot(this.surfaceVisual);}
    this.surfacePatch=this.track.activeSurface;
    this.surfaceVisual=this.surfacePatch?surfaceDetails(this.track,[this.surfacePatch]):null;
    if(this.surfaceVisual){this.mobileMaterials(this.surfaceVisual);this.staticRoot.add(this.surfaceVisual);}
  }
  if(this.raceCars!==session.cars){this.raceCars=session.cars;this.skidEffects.reset();this.impacts.reset?.();const active=new Set(session.cars.map(car=>car.id));for(const [id,model] of this.cars){if(!active.has(id)){this.disposeCar(model);this.cars.delete(id);}}}this.world.update(dt,this.rig.mode,['running','ready'].includes(session.status),session.players.some(c=>this.track.tunnelAt?.(c.distance,1.8)));
  dressGrid63(session.cars,session.boss);const playerModel=this.modelFor(session.player,this.raceCompact());
  this.placeCarModel(playerModel,session.player,dt,alpha,session.isLocal);
  this.reflectionPose=session.player.pose;
  this.rig.renderBounds=playerModel.userData.bodyBounds;this.rig.renderMatrix=playerModel.matrixWorld;
  this.rig.renderSubject=playerModel.localToWorld(playerModel.userData.bodyBounds.getCenter(this.playerCenter??=new THREE.Vector3()));
  if(this.rattle)this.camera.position.sub(this.rattle);
  this.rig.update(session,Math.min(.1,rawDt),alpha);
  if(this.steelTrack61!==this.track){this.steelTrack61=this.track;this.steel61=null;this.scene.traverse(o=>{if(o.userData.clearView61)this.steel61=o;});}
  this.steel61?.userData.clearView61(session.status==='running'&&['chase','drone','rail'].includes(this.rig.mode)?this.camera.position:null,this.rig.subject,Math.min(.1,rawDt));
  // The deck of a loop hides every window and lamp: the garage lamp, already
  // compiled into each material, travels with the lens while a stunt lasts.
  const stuntGlow=this.rig.stuntBlend||0;
  if(!this.garage&&stuntGlow){this.garageLight.color.set('#fff0d8');this.garageLight.distance=9;this.garageLight.position.copy(this.camera.position).addScaledVector(this.camera.up,.35);this.garageLight.intensity=2.6*stuntGlow;}
  this.shake(Math.min(.1,rawDt));
  const fogWeather=WEATHER_LIGHT[this.track.weather],fogLift=overviewFogOffset(this.camera.position.y,this.rig.focus.y);
  this.raceFog.near=(fogWeather?.near??28)+fogLift;this.raceFog.far=(fogWeather?.far??102)+fogLift;
  this.skidEffects.update(session.cars,session.status==='running'?dt:0,this.camera,this.track.weather==='rain',this.rig.motion.matches,this.track);
  if(!this.rig.motion.matches&&session.status!=='paused')setSurfaceTime((session.elapsed+3-session.countdown)%3600);
  this.waterSurface?.update();
  const weatherTime=this.rig.motion.matches?0:(session.elapsed+3-session.countdown)%3600;
  this.weatherCanopy?.update(this.camera,weatherTime,!this.garage);
  this.shelterShade.material.uniforms.strength.value=this.renderer.shadowMap.enabled?.16:.40;
  if(this.precip){
   this.precip.visible=['countdown','running','paused'].includes(session.status);
   if(!this.rig.motion.matches && session.status!=='paused')this.precip.material.uniforms.clock.value=(session.elapsed+3-session.countdown)%3600;
  }
  const lit=session.status==='countdown'?litStartLamps(session.countdown):0;
  for(const [i,mat] of (this.staticRoot.userData.startLights??[]).entries())mat.emissiveIntensity=i<lit?2.7:0;
  this.glints.update(session,this.camera,this.sun,session.status==='running'&&!this.rig.motion.matches);
  this.dome?.update(this.camera,true);
  this.camera.updateMatrixWorld();
  this.raceFrustum.setFromProjectionMatrix(this.clipMatrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));
  for(const car of session.cars){
   const point=car.crash??car.pose;
   this.carSphere.center.set(point.x,point.z,point.y);
   if(car.state==='eliminated'||car!==session.player&&!this.raceFrustum.intersectsSphere(this.carSphere)){
    const existing=this.cars.get(car.id);if(existing)existing.visible=false;
    continue;
   }
   // Use one stable race mesh on phones: changing LOD at crashes or distance
   // thresholds used to allocate/rebatch geometry and compile during driving.
   const compact=this.raceCompact();
   const m=car===session.player?playerModel:this.modelFor(car,compact);
   if(car!==session.player)this.placeCarModel(m,car,dt,alpha,session.isLocal);
  }
  const choice=(session.player.switchQueued||session.player.change)?getNextLaneGate(this.track,session.player):null;
  this.switchGlow.visible=!!choice&&choice.distance<18;
  if(this.switchGlow.visible){
    const destination=this.track.pose(choice.gate.end,choice.to);
    this.switchGlow.position.set(destination.x,destination.z+.091,destination.y);
  }
  const advice=session.player.coach;this.brakeMarks.visible=!!(session.guidanceEnabled&&advice&&advice.point!==null&&advice.action!=='go'&&session.status==='running');
  if(this.brakeMarks.visible){for(let i=0;i<5;i++){const p=this.track.sample(session.player.distance+Math.max(.25,advice.distanceToBrake)+i*.24);this.brakeTransform.position.set(p.x,p.z+.087,p.y);this.brakeTransform.rotation.set(-Math.PI/2,0,-Math.atan2(p.ty,p.tx));this.brakeTransform.updateMatrix();this.brakeMarks.setMatrixAt(i,this.brakeTransform.matrix);}this.brakeMarks.instanceMatrix.needsUpdate=true;this.brakeMarks.material.color.set(advice.action==='brake'?0xff604b:0xffc85a);}
  this.solids.update(session,true);this.havoc.solid=this.solids.solid;this.show.update(session,dt,this.camera,!this.rig.motion.matches,alpha);
  this.havoc.update(session,dt,this.camera,!this.garage,{reduced:this.rig.motion.matches});this.dim(session.chaos?.dark??0);
  this.carLights.update(session,this.cars,this.camera,this.mood,!this.garage&&!!this.mood);
  const hero=session.player,contacts=hero.crash?.contacts??0;this.lens={crash:session.status==='running'&&hero.state==='derailed',speed:session.status==='running'&&hero.state==='slotted'?Math.min(1,Math.max(0,(hero.speed-2)/3.2))+(hero.boost>0?.6:0):0,hit:contacts>(this.lensContacts??0)?Math.min(1,(hero.crash.lastContact?.speed??1)/2.4):0};this.lensContacts=contacts;
  if(!prepareOnly){this.submitFrame(rawDt,this.cars.get(session.player.id));this.captureTrackEnvironment();}
 }
 /** Blows are felt through the lens; the smoothed path itself never changes. */
 shake(dt){
  const c=this.camera;this.rattle??=new THREE.Vector3();
  this.jolt=this.rig.motion.matches?0:Math.max(this.lens?.hit??0,(this.jolt??0)*Math.exp(-6*dt));const k=this.jolt>.02?this.jolt*.045:0;this.joltClock=(this.joltClock??0)+dt;
  this.rattle.set(Math.sin(this.joltClock*61)*k,Math.sin(this.joltClock*47+1)*k,Math.sin(this.joltClock*53+2)*k);
  // The road's grain reaches the camera arm: barely there, faster with pace.
  const buzz=this.rig.motion.matches||this.garage?0:Math.min(1.5,this.lens?.speed??0)**2*.0011;if(buzz>1e-5){this.rattle.y+=Math.sin(this.joltClock*83)*buzz+Math.sin(this.joltClock*131+.7)*buzz*.6;this.rattle.x+=Math.sin(this.joltClock*97+2)*buzz*.5;}
  c.position.add(this.rattle);
 }
 /** A blackout takes the world's lamps away and leaves the cars' own. */
 dim(dark){
  if(!dark&&!this.lightBase){this.dimmed=0;return;}this.dimmed=dark;const flicker=dark>0&&dark<.98?(Math.sin(performance.now()*.05)>0?1:.25):1,k=1-dark*flicker;
  for(const mesh of this.neon?.children??[])mesh.material.color.setScalar(.03+.97*k);
  const base=this.lightBase??={};if(dark<=.001||base.sun===undefined){if(base.sun!==undefined){this.sun.intensity=base.sun;this.hemi.intensity=base.hemi;this.scene.environmentIntensity=base.env;this.lightBase=null;this.dome?.dark(0);return;}Object.assign(base,{sun:this.sun.intensity,hemi:this.hemi.intensity,env:this.scene.environmentIntensity});}
  this.sun.intensity=base.sun*(.05+.95*k);this.hemi.intensity=base.hemi*(.12+.88*k);this.scene.environmentIntensity=base.env*(.15+.85*k);this.dome?.dark(1-k);
 }
 placeCarModel(m,car,dt,alpha,isLocal=false){
  const crash=car.crash?crashPose(car,alpha,m.userData.crashPose??={}):null;
  if(m.userData.shelter)m.userData.shelter.value=(crash?tunnelCoverAt(this.track,crash):tunnelCover(this.track,car.distance))*(this.renderer.shadowMap.enabled?.16:.42);
  const p=car.pose;updateCarMotion(m,car,dt,alpha);m.visible=car.state!=='eliminated';if(m.userData.contactShadow){const ramp=this.track.jump;m.userData.contactShadow.visible=!car.crash&&!car.airborne&&(!ramp||p.s<ramp.start||p.s>ramp.start+ramp.length);}const beacon=m.userData.beacon;if(beacon){beacon.visible=isLocal;const size=['top','iso'].includes(this.rig.mode)?Math.max(.65,this.camera.position.y*.022):.5;beacon.position.set(0,.35,0);beacon.scale.set(size,size*2/3,1);}
   if(crash){m.position.set(crash.x,crash.z,crash.y);m.rotation.set(crash.roll||0,-crash.angle,0,"YXZ");}
   else {
    // The tail swings wider than the collision body: the slide must be seen.
    const swing=this.slideView??={};swing.pose=car.pose;swing.previousPose=car.previousPose;swing.state=car.state;swing.previousState=car.previousState;swing.driftAngle=(car.driftAngle||0)*1.55;swing.previousDrift=(car.previousDrift??car.driftAngle??0)*1.55;placeOnTrack(m,racePose(swing,alpha));
   }
 }
 stats(){return{fps:performance.now()-(this.lastSubmitted??0)>500?0:this.frameSamples.length/(this.frameSamples.reduce((a,b)=>a+b,0)||1),type:'3d',width:this.canvas.width,height:this.canvas.height,scene:this.split?[this.sceneSize.width,this.sceneSize.height]:null,relief:this.quality.relief,scale:this.quality.scale,profile:this.quality.id,targetFps:this.quality.profile.fps,camera:this.rig.mode,lighting:(this.garage?this.photoLighting.studio:this.photoLighting.track)?'HDR':'fallback',calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries};}
 disposeRoot(root){const gs=new Set(),ms=new Set();root?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.sharedAssets)return;if(o.userData.ownTexture)o.material?.map?.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
 destroy(){this.disposed=true;this.warmTarget?.dispose();this.sparks?.destroy();this.raceFx?.destroy();this.arcadeFx?.destroy();this.carLights?.destroy();this.havoc?.destroy();this.solids?.destroy();this.particles?.destroy();this.probe?.destroy();this.cinema?.destroy();this.roomLight?.dispose();this.studioDome?.destroy();this.studioLight?.dispose();this.studioMirror?.destroy();++this.worldGeneration;this.world?.destroy?.();this.reflections?.destroy();this.weatherCanopy?.destroy();for(const cancel of this.preparationCancels??[])cancel();this.garageAO?.destroy();this.clearCars();this.impacts.destroy();this.skidEffects.destroy();this.obstacles?.destroy();this.resizeObserver.disconnect();this.canvas.removeEventListener('webglcontextlost',this.lost);this.canvas.removeEventListener('webglcontextrestored',this.restored);this.disposeRoot(this.scene);this.fleet?.destroy();this.compactFleet?.destroy();this.disposeRoot(this.prototype);this.kit?.destroy();this.shadowTexture?.dispose();this.trackEnvironmentTarget?.dispose();this.photoLighting.destroy();this.fallbackEnvironment?.dispose();this.clubPanorama?.dispose();this.sky?.dispose();this.dome?.destroy();this.renderer.dispose();}
}
