import {HalfFloatType,WebGLRenderTarget} from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// Only the garage opts in. Keep colour at full drawing-buffer resolution while
// normals/depth/AO use half size, capped at 768 pixels along the longest edge.
export const garageOcclusionSize=(width,height)=>{
  const scale=Math.min(.5,768/Math.max(width,height));
  return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
};

class OpaqueGarageAO extends SSAOPass {
  render(...args){
    const hidden=this.hidden??=[];hidden.length=0;
    this.scene.traverseVisible(object=>{
      if(!object.isMesh||!object.visible)return;
      const materials=Array.isArray(object.material)?object.material:[object.material];
      if(materials.some(m=>m&&(m.transparent&&m.opacity<.98||m.transmission>0))){hidden.push(object);object.visible=false;}
    });
    const shadow=args[0].shadowMap,autoUpdate=shadow.autoUpdate,needsUpdate=shadow.needsUpdate;
    shadow.autoUpdate=false;shadow.needsUpdate=false;
    try{super.render(...args);}finally{shadow.autoUpdate=autoUpdate;shadow.needsUpdate=needsUpdate;for(const object of hidden)object.visible=true;}
  }
}

export class PhotographicOcclusion {
  constructor(renderer,scene,camera){
    this.camera=camera;
    const target=new WebGLRenderTarget(1,1,{type:HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples??0)});
    this.composer=new EffectComposer(renderer,target);this.composer.setPixelRatio(1);
    this.beauty=new RenderPass(scene,camera);
    this.ao=new OpaqueGarageAO(scene,camera,1,1,16);this.ao.kernelRadius=.06;
    // Limit darkening to 32%; glass remains visible and paint is never crushed.
    this.ao.copyMaterial.fragmentShader=this.ao.copyMaterial.fragmentShader.replace(
      'gl_FragColor = opacity * texel;',
      'gl_FragColor = vec4(mix(vec3(1.0),texel.rgb,0.32),texel.a);'
    );
    this.output=new OutputPass();
    this.composer.addPass(this.beauty);this.composer.addPass(this.ao);this.composer.addPass(this.output);
  }
  render(width,height){
    if(this.disposed)return;
    width=Math.max(1,Math.round(width));height=Math.max(1,Math.round(height));
    if(width!==this.width||height!==this.height){
      this.width=width;this.height=height;this.composer.setSize(width,height);
      this.ao.setSize(...garageOcclusionSize(width,height));
    }
    const camera=this.camera,uniforms=this.ao.ssaoMaterial.uniforms,range=Math.max(.001,camera.far-camera.near);
    // SSAOShader compares *linear normalized* depths, not metre distances. A
    // .02/500 camera needs 4e-6 and 1.6e-4, not the upstream .005/.1 defaults.
    this.ao.minDistance=.002/range;this.ao.maxDistance=.08/range;
    uniforms.cameraNear.value=camera.near;uniforms.cameraFar.value=camera.far;
    uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
    uniforms.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
    this.composer.render(0);
  }
  destroy(){
    if(this.disposed)return;this.disposed=true;
    // r180 SSAOPass.dispose omits these two owned GPU resources.
    this.ao.noiseTexture.dispose();this.ao.ssaoMaterial.dispose();this.ao.dispose();
    this.beauty.dispose();this.output.dispose();this.composer.dispose();
  }
}
