import * as THREE from 'three';

/** What really surrounds the car, on its paint. A small camera inside the hero
 * films rails, tubes, arches and road in six directions; lacquer, glass and
 * metal mirror that film instead of a photograph of somewhere else. The sky
 * stays with the HDR photograph, which knows how bright a lamp really is. */
export const PROBE62={probeA:{value:null},probeB:{value:null},probeMix:{value:1},probeGain:{value:0},probeSpot:{value:new THREE.Vector3()},probeTop:{value:5}};
/** One pixel that is not a number, once blurred into the smaller copies of the
 * film (or into the bloom), turns whole cars white and black. No material may
 * write one: max() against zero drops it, min() stops an infinite highlight. */
export const SAFE62='\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(2000.));';
if(!THREE.ShaderChunk.opaque_fragment.includes(SAFE62))THREE.ShaderChunk.opaque_fragment+=SAFE62;
const LAYER=3,NOT=/erba|sassi|grass|polver|spill|a terra|panorama|cielo/i;
const REFLECT=`uniform samplerCube probeA,probeB;uniform float probeMix,probeGain,probeTop;uniform vec3 probeSpot;
vec4 around62(vec3 dir,float rough){float lod=probeTop*sqrt(rough)*.92;vec4 s=mix(min(max(textureLod(probeA,dir,lod),0.),8.),min(max(textureLod(probeB,dir,lod),0.),8.),probeMix);
 // The film clips a tube or a lamp near white; a real one is many times brighter.
 s.rgb*=1.+8.*smoothstep(.55,2.,max(s.r,max(s.g,s.b)));return s;}
`;
/** Patches a physical material: near things from the probe, far ones from the sky. */
export function mirrorNear62(shader,strength=1){
 if(shader.uniforms.probeA)return;Object.assign(shader.uniforms,PROBE62);
 const chunk=THREE.ShaderChunk.envmap_physical_pars_fragment,find='return envMapColor.rgb * envMapIntensity;\n\t\t#else\n\t\t\treturn vec3( 0.0 );\n\t\t#endif\n\t}\n\t#ifdef USE_ANISOTROPY';
 if(!chunk.includes(find))return;
 shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>',REFLECT+chunk.replace(find,`vec3 seen62=envMapColor.rgb*envMapIntensity;
   if(probeGain>.01){vec4 near62=around62(reflectVec,roughness);seen62=mix(seen62,near62.rgb*${strength.toFixed(2)},smoothstep(.0,.07,near62.a)*probeGain);}
   return seen62;
  #else
   return vec3(0.);
  #endif
 }
 #ifdef USE_ANISOTROPY`));
}
export const probeWorthy62=(node,size,most=60000)=>{
 const m=node.material;if(!node.isMesh||Array.isArray(m)||!m||m.transparent||m.blending===THREE.AdditiveBlending||NOT.test(node.name)||NOT.test(m.name))return false;
 const g=node.geometry,n=(g.index?.count??g.attributes.position?.count??0)/3*(node.isInstancedMesh?node.count:1);return (node.userData.whole63??n)<most&&size>.3;
};
export class Probe62{
 constructor(renderer,{mobile=false}={}){
  this.renderer=renderer;this.size=mobile?64:128;this.faces=1;this.rest=mobile?2:1;this.most=mobile?9000:20000;
  this.targets=[0,1].map(()=>new THREE.WebGLCubeRenderTarget(this.size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}));
  this.rig=new THREE.CubeCamera(.03,mobile?9:16,this.targets[0]);this.rig.coordinateSystem=renderer.coordinateSystem;this.rig.updateCoordinateSystem();for(const c of this.rig.children)c.layers.set(LAYER);
  this.face=0;this.turn=0;this.fresh=0;this.clear=new THREE.Color();this.sphere=new THREE.Sphere();this.age=0;
  PROBE62.probeTop.value=Math.log2(this.size)-1;
 }
 /** Chooses what is worth filming; new scenery arrives while racing. */
 tag(scene,root){
  scene.traverse(o=>{if(o.isLight)o.layers.enable(LAYER);});
  root.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const size=(o.isInstancedMesh?1:o.geometry.boundingSphere.radius)*o.matrixWorld.getMaxScaleOnAxis();if(probeWorthy62(o,size,this.most))o.layers.enable(LAYER);else o.layers.disable(LAYER);});
 }
 reset(){this.face=0;this.fresh=0;this.age=0;PROBE62.probeGain.value=0;}
 update(scene,root,at,up,gain=1){
  const r=this.renderer;if(this.root!==root){this.root=root;this.reset();}
  if(this.age++%90===0)this.tag(scene,root);
  // A phone films one side every other frame: twelve frames for a full turn.
  if(this.rest>1&&this.age%this.rest){PROBE62.probeGain.value=this.fresh?gain:0;return;}
  const target=this.targets[this.turn],old=r.getRenderTarget(),alpha=r.getClearAlpha(),auto=r.autoClear,sun=r.shadowMap.autoUpdate,due=r.shadowMap.needsUpdate,back=scene.background,moves=scene.matrixWorldAutoUpdate;r.getClearColor(this.clear);
  if(this.face===0){this.rig.position.copy(at).addScaledVector(up,.075);this.rig.updateMatrixWorld(true);}
  try{
   scene.background=null;scene.matrixWorldAutoUpdate=false;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.autoClear=true;r.setClearColor(0,0);
   for(let i=0;i<this.faces&&this.face<6;i++){target.texture.generateMipmaps=this.face===5;r.setRenderTarget(target,this.face);r.render(scene,this.rig.children[this.face]);this.face++;}
  }finally{target.texture.generateMipmaps=true;r.setRenderTarget(old);r.setClearColor(this.clear,alpha);r.autoClear=auto;r.shadowMap.autoUpdate=sun;r.shadowMap.needsUpdate=due;scene.background=back;scene.matrixWorldAutoUpdate=moves;}
  // Two films cross-fade, so reflections slide instead of ticking.
  PROBE62.probeMix.value=Math.min(1,PROBE62.probeMix.value+this.faces/6);
  if(this.face>=6){this.face=0;PROBE62.probeA.value=this.fresh?PROBE62.probeB.value:target.texture;PROBE62.probeB.value=target.texture;PROBE62.probeMix.value=0;this.turn^=1;this.fresh++;}
  PROBE62.probeGain.value=this.fresh?gain:0;
 }
 destroy(){this.reset();PROBE62.probeA.value=PROBE62.probeB.value=null;for(const t of this.targets)t.dispose();}
}
