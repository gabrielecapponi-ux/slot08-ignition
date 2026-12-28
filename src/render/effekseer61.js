import * as THREE from 'three';

/** Particle films authored in Effekseer, drawn inside the photographed scene:
 * real depth, same exposure, no second canvas. A race runs without them if the
 * phone refuses the module. */
const file=name=>new URL('../../assets/effects61/'+name,import.meta.url).href;
const wasm=()=>new URL('../../vendor/effekseer/effekseer.wasm',import.meta.url).href;
export const EFFECTS61=Object.freeze({scudo:.036,scossa:.045,anello:.11,fuochi:.42});
export class Effekseer61{
 constructor(renderer,scene){
  this.renderer=renderer;this.effects={};this.live=[];this.ready=false;this.camera=null;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));
  this.mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,colorWrite:false,fog:false}));
  this.mesh.name='Effekseer 61';this.mesh.frustumCulled=false;this.mesh.renderOrder=1e5;this.mesh.visible=false;
  this.mesh.onAfterRender=(r,s,camera)=>{if(camera===this.camera)this.draw();};scene.add(this.mesh);
 }
 load(){
  if(this.loading)return this.loading;
  let timer;const limit=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('tempo scaduto')),9000);});
  // A stalled download costs the effects, never the race.
  return this.loading??=Promise.race([this.start(),limit]).finally(()=>clearTimeout(timer)).catch(error=>{this.failed=true;console.warn('Effetti particellari non disponibili',error);return false;});}
 async start(){
  const engine=(await import('../../vendor/effekseer/effekseer.js')).default;this.engine=engine;
  await new Promise((ok,no)=>engine.initRuntime(wasm(),ok,()=>no(new Error('Effekseer non avviato'))));
  if(this.closed)return false;
  // Contexts own GL programs: one per renderer, rebuilt after a lost context.
  this.fx=engine.createContext();if(!this.fx)throw Error('Effekseer senza contesto');const gl=this.renderer.getContext(),vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null);
  this.fx.init(gl,{instanceMaxCount:1600,squareMaxCount:3200});this.fx.setRestorationOfStatesFlag(false);
  await Promise.all(Object.entries(EFFECTS61).map(([name,scale])=>new Promise((ok,no)=>{
   this.effects[name]=this.fx.loadEffect(file(name+'/'+name+'.efkefc'),scale,ok,(why,path)=>no(Error('Effetto '+name+': '+why+' '+path)),path=>{const own=path.match(/Textures?\/[^/?]+(?=\?|$)/);return own?file(name+'/'+own[0]):path;});})));
  gl.bindVertexArray(vao);this.renderer.resetState();this.ready=true;return true;
 }
 play(name,x,y,z,{scale=1,color=null,turn=0,life=0,speed=1,grow=0}={}){
  if(!this.ready||this.closed)return null;const handle=this.fx.play(this.effects[name],x,y,z);if(!handle)return null;
  if(scale!==1)handle.setScale(scale,scale,scale);if(turn)handle.setRotation(0,turn,0);if(color)handle.setAllColor(...color);if(speed!==1)handle.setSpeed(speed);
  const item={name,handle,life,grow,scale,age:0};this.live.push(item);return item;
 }
 stop(item){item?.handle.stop();}
 update(dt,camera){
  this.camera=camera;if(!this.live.length){this.mesh.visible=false;return;}
  if(dt>0){this.fx.update(Math.min(4,dt*60));for(const item of this.live)if(item.life>0&&(item.life-=dt)<=0)item.handle.stop();
   for(const item of this.live)if(item.grow){item.age+=dt;const k=item.scale*(.25+item.grow*(1-Math.exp(-5*item.age)));item.handle.setScale(k,k,k);}}
  this.live=this.live.filter(item=>item.handle.exists);this.mesh.visible=this.live.length>0;
 }
 draw(){
  const r=this.renderer,gl=r.getContext(),c=this.camera,target=r.getRenderTarget(),face=r.getActiveCubeFace(),level=r.getActiveMipmapLevel();gl.bindVertexArray(null);
  // Alpha belongs to the road: the lens reads there how much it mirrors.
  gl.colorMask(true,true,true,false);
  this.fx.setProjectionMatrix(c.projectionMatrix.elements);this.fx.setCameraMatrix(c.matrixWorldInverse.elements);this.fx.draw();
  // This is the last object of the picture. Forgetting every cached state and
  // binding the same target again costs far less than asking the driver.
  r.resetState();r.setRenderTarget(target,face,level);
 }
 clear(){if(this.ready){this.fx.stopAll();this.fx.update(1);}this.live=[];this.mesh.visible=false;}
 destroy(){this.closed=true;this.clear();if(this.fx)this.engine.releaseContext(this.fx);this.fx=null;this.ready=false;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
