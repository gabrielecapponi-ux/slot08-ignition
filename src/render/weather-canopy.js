import * as THREE from 'three';

// A world-aligned cloud ceiling stays behind the scenery and tunnel geometry.
// One small shared noise texture, one draw; no screen-space storm overlay.
export class WeatherCanopy {
 constructor(weather){
  this.active=['rain','snow'].includes(weather);
  if(!this.active)return;
  const size=128,data=new Uint8Array(size*size*4);let seed=4108;
  for(let i=0;i<size*size;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed>>>24;data.set([n,n,n,255],i*4);}
  this.noise=new THREE.DataTexture(data,size,size);this.noise.wrapS=this.noise.wrapT=THREE.RepeatWrapping;
  this.noise.magFilter=THREE.LinearFilter;this.noise.minFilter=THREE.LinearMipmapLinearFilter;this.noise.generateMipmaps=true;this.noise.needsUpdate=true;
  const snow=weather==='snow';
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,forceSinglePass:true,
   uniforms:{noiseField:{value:this.noise},clock:{value:0},zenith:{value:new THREE.Color(snow?'#aab9c5':'#8297a9')},horizon:{value:new THREE.Color(snow?'#d2dee6':'#b1c0cc')}},
   vertexShader:`varying vec3 skyDirection;void main(){skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D noiseField;uniform float clock;uniform vec3 zenith,horizon;varying vec3 skyDirection;
    void main(){vec3 d=normalize(skyDirection);float coverage=smoothstep(-.075,.18,d.y);if(coverage<.001)discard;
     vec2 p=d.xz/max(.22,d.y+.30)*.032+vec2(clock*.00032,clock*.00011);
     float n=texture2D(noiseField,p).r*.58+texture2D(noiseField,p*2.7+.17).r*.29+texture2D(noiseField,p*7.3+.38).r*.13;
     vec3 color=mix(horizon,zenith,smoothstep(0.,.78,d.y))*(.82+.30*n);
     gl_FragColor=vec4(color,coverage*.985);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  this.mesh=new THREE.Mesh(new THREE.SphereGeometry(220,32,16),material);this.mesh.name='Copertura nuvolosa del temporale';this.mesh.frustumCulled=false;this.mesh.renderOrder=-20;
 }
 update(camera,seconds,visible=true){if(!this.mesh)return;this.mesh.visible=visible;this.mesh.position.copy(camera.position);this.mesh.updateMatrixWorld(true);this.mesh.material.uniforms.clock.value=seconds;}
 destroy(){if(!this.mesh)return;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.noise.dispose();}
}
