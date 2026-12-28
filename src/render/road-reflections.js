import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One local planar view of the actual cars. The terrain is never rendered twice.
// A single merged mesh per car keeps the extra pass independent of upgrade count.
export function reflectionProxy(root){
 root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert(),parts=[];
 root.traverseVisible(node=>{
  const material=node.material;
  if(!node.isMesh||!node.geometry?.attributes.position||Array.isArray(material)||node.name==='Ombra di contatto'||material.opacity<.3||node.userData.beacon)return;
  const g=node.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld));
  for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  const color=material.color??new THREE.Color('#a5b4bc'),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3){rgb[i]=color.r;rgb[i+1]=color.g;rgb[i+2]=color.b;}
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));parts.push(g);
 });
 if(!parts.length)return null;
 const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
 if(!merged)return null;
 const material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.35});
 const mesh=new THREE.Mesh(merged,material);mesh.matrixAutoUpdate=false;mesh.frustumCulled=true;return mesh;
}

export function installRoadReflection(material){
 const uniforms={carMirror:{value:null},mirrorMatrix:{value:new THREE.Matrix4()},mirrorPlane:{value:new THREE.Vector4(0,1,0,0)},mirrorCenter:{value:new THREE.Vector3()},mirrorStrength:{value:0},mirrorTexel:{value:new THREE.Vector2(1/512,1/512)}};
 material.userData.roadReflection=uniforms;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
 material.onBeforeCompile=(shader,renderer)=>{
  previous?.call(material,shader,renderer);Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 mirrorWorld;\nvarying vec4 mirrorUV;\nuniform mat4 mirrorMatrix;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmirrorWorld=(modelMatrix*vec4(transformed,1.)).xyz;\nmirrorUV=mirrorMatrix*vec4(mirrorWorld,1.);');
  shader.fragmentShader='varying vec3 mirrorWorld;\nvarying vec4 mirrorUV;\nuniform sampler2D carMirror;\nuniform vec4 mirrorPlane;\nuniform vec3 mirrorCenter;\nuniform vec2 mirrorTexel;\nuniform float mirrorStrength;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 reflectedUV=mirrorUV.xy/max(.0001,mirrorUV.w);
   float inMirror=step(0.,reflectedUV.x)*step(reflectedUV.x,1.)*step(0.,reflectedUV.y)*step(reflectedUV.y,1.)*step(0.,mirrorUV.w);
   float planeMask=1.-smoothstep(.012,.065,abs(dot(vec4(mirrorWorld,1.),mirrorPlane)));
   float localMask=1.-smoothstep(3.,7.,length(mirrorWorld-mirrorCenter));
   vec4 reflected=texture2D(carMirror,reflectedUV)*.5;
   reflected+=texture2D(carMirror,reflectedUV+mirrorTexel*vec2(.65,.65))*.25;
   reflected+=texture2D(carMirror,reflectedUV-mirrorTexel*vec2(.65,.65))*.25;
   float facing=abs(dot(normalize(cameraPosition-mirrorWorld),mirrorPlane.xyz));
   float resinFresnel=.045+.955*pow(1.-facing,5.);
   float weight=mirrorStrength*inMirror*planeMask*localMask*resinFresnel;
   outgoingLight=outgoingLight*(1.-reflected.a*weight)+reflected.rgb*weight;
   #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>previousKey+'|carbon43-local-car-reflection';
 return uniforms;
}

export class RoadReflections{
 constructor({mobile=false}={}){
  this.mobile=mobile;this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera();this.proxies=new Map();this.uniforms=[];
  this.target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true});
  this.target.texture.name='Riflessi auto su resina';this.target.texture.generateMipmaps=false;
  this.normal=new THREE.Vector3();this.point=new THREE.Vector3();this.eye=new THREE.Vector3();this.look=new THREE.Vector3();this.direction=new THREE.Vector3();this.up=new THREE.Vector3();this.plane=new THREE.Plane();
  this.textureMatrix=new THREE.Matrix4();this.bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);this.clearColor=new THREE.Color();
 }
 bind(root){this.uniforms=[];root.traverse(o=>{const u=o.material?.userData.roadReflection;if(u){this.uniforms.push(u);u.carMirror.value=this.target.texture;}});}
 add(root){if(this.proxies.has(root))return;const proxy=reflectionProxy(root);if(proxy){this.proxies.set(root,proxy);this.scene.add(proxy);}}
 remove(root){const proxy=this.proxies.get(root);if(!proxy)return;proxy.removeFromParent();proxy.geometry.dispose();proxy.material.dispose();this.proxies.delete(root);}
 hide(){for(const u of this.uniforms)u.mirrorStrength.value=0;}
 sync(world){this.scene.environment=world.environment;this.scene.environmentIntensity=world.environmentIntensity;this.scene.environmentRotation.copy(world.environmentRotation);}
 async prepare(renderer,world,camera){this.sync(world);this.camera.copy(camera);await renderer.compileAsync(this.scene,this.camera);}
 render(renderer,world,camera,pose,{garage=false,wet=false,profile='ultra'}={}){
  this.hide();if(!this.uniforms.length)return;
  const tilt=Math.max(Math.abs(pose?.loopPitch||0),Math.abs(pose?.stuntRoll||0));
  if(garage||!pose||Math.abs(pose.loopPitch||0)>.25||Math.abs(pose.stuntRoll||0)>.25||['race60','performance'].includes(profile))return;
  this.normal.set(0,1,0).applyEuler(new THREE.Euler(pose.bank||0,-(pose.angle??Math.atan2(pose.ty,pose.tx)),Math.atan(pose.grade||0),'YZX')).normalize();
  this.point.set(pose.x,pose.z+.075,pose.y);this.plane.setFromNormalAndCoplanarPoint(this.normal,this.point);
  if(this.plane.distanceToPoint(camera.position)<.045)return;
  camera.updateMatrixWorld();this.camera.copy(camera);
  this.eye.copy(camera.position).addScaledVector(this.normal,-2*this.plane.distanceToPoint(camera.position));
  camera.getWorldDirection(this.direction);this.direction.reflect(this.normal);
  this.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(this.normal);
  this.camera.position.copy(this.eye);this.camera.up.copy(this.up);this.look.copy(this.eye).add(this.direction);this.camera.lookAt(this.look);this.camera.updateMatrixWorld();
  this.textureMatrix.copy(this.bias).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
  const edge=this.mobile?512:768,w=Math.max(128,Math.round(edge*Math.min(1,camera.aspect))),h=Math.max(128,Math.round(edge/Math.max(1,camera.aspect)));
  if(this.target.width!==w||this.target.height!==h)this.target.setSize(w,h);
  let visible=0;
  for(const [root,proxy] of this.proxies){
   root.updateMatrixWorld(true);const distance=root.position.distanceTo(this.point),height=this.plane.distanceToPoint(root.position);
   proxy.visible=root.visible&&distance<7&&height>-.08&&height<.65;
   if(proxy.visible){proxy.matrix.copy(root.matrixWorld);visible++;}
  }
  if(!visible)return;
  this.sync(world);
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate;
  renderer.getClearColor(this.clearColor);
  try{renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;renderer.setClearColor(0,0);renderer.setRenderTarget(this.target);renderer.render(this.scene,this.camera);}
  finally{renderer.setRenderTarget(old);renderer.setClearColor(this.clearColor,alpha);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow;}
  for(const u of this.uniforms){u.mirrorMatrix.value.copy(this.textureMatrix);u.mirrorPlane.value.set(this.normal.x,this.normal.y,this.normal.z,this.plane.constant);u.mirrorCenter.value.copy(this.point);u.mirrorTexel.value.set(1/w,1/h);u.mirrorStrength.value=(u.mirrorGain?.value??1)*(wet?.82:.60)*(1-THREE.MathUtils.smoothstep(tilt,.08,.25));}
 }
 destroy(){for(const root of [...this.proxies.keys()])this.remove(root);this.target.dispose();}
}
