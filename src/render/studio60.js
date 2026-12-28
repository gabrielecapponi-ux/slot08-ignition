import * as THREE from 'three';
import {refineTriangles} from './refine60.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

/** A photographer's set, not a room: two long softboxes overhead, one tall
 * strip on each side, and coloured walls that stay out of the highlights.
 * Their straight edges are what makes lacquer read as lacquer. */
const LAMPS=[
 // colour, strength, size, position
 ['#fff6ea',23,[6.4,.34],[0,2.7,-1.35]],['#f2f6ff',17,[6.4,.24],[0,2.9,1.55]],['#ffffff',10,[.30,3.4],[0,3.2,0]],
 ['#ffffff',13,[.22,2.4],[-3.4,1.2,-1.7]],['#ffffff',11,[.20,2.4],[3.4,1.15,1.9]],['#ffffff',8,[.16,2.2],[3.2,1.1,-.6]],['#ffffff',8,[.16,2.2],[-3.2,1.1,.8]],
 ['#ff7a28',3.5,[2.8,.36],[3.0,.75,-2.6]],['#b9ff2e',3.5,[.18,2.6],[-2.4,1.1,3.1]],['#2f6bff',2.5,[3.2,.5],[-3.1,.45,1.4]]
];
export function studioEnvironment(renderer){
 const set=new THREE.Scene(),own=[];
 const add=(geometry,material)=>{own.push(geometry,material);const m=new THREE.Mesh(geometry,material);set.add(m);return m;};
 add(new THREE.SphereGeometry(12,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 way;void main(){way=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 way;void main(){float h=normalize(way).y;vec3 c=mix(vec3(.030,.036,.055),vec3(.075,.085,.12),smoothstep(-.1,.35,h));c=mix(c,vec3(.018,.020,.030),smoothstep(.0,-.25,h));gl_FragColor=vec4(c,1.);}'}));
 for(const [colour,power,size,at] of LAMPS){const lamp=add(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(colour).multiplyScalar(power),side:THREE.DoubleSide,toneMapped:false}));lamp.position.set(...at);lamp.lookAt(0,.2,0);}
 const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromScene(set,.006,.05,40);
 pmrem.dispose();own.forEach(x=>x.dispose());target.texture.name='Luci da studio 60';return target;
}

/** Tilt the near plane of a camera onto a world plane: what lies behind it is not
 * drawn. A renderer clipping plane would do the same with a second copy of every
 * program, compiled while the visitor waits at the garage door. */
export function clipAtPlane(camera,plane,view=new THREE.Plane()){
 view.copy(plane).applyMatrix4(camera.matrixWorldInverse);
 const p=camera.projectionMatrix.elements,n=view.normal,d=view.constant;
 const qx=(Math.sign(n.x)+p[8])/p[0],qy=(Math.sign(n.y)+p[9])/p[5],qw=(1+p[10])/p[14],k=2/(n.x*qx+n.y*qy-n.z+d*qw);
 p[2]=n.x*k;p[6]=n.y*k;p[10]=n.z*k+1;p[14]=d*k;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Real mirror for the display stand: the car, the lamps and the walls are
 * drawn once more from under the floor, then blurred the farther they are. */
export class StudioMirror{
 constructor({mobile=false}={}){
  this.edge=mobile?640:1280;this.camera=new THREE.PerspectiveCamera();
  this.target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:mobile?0:2,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  this.uniforms={mirror60:{value:this.target.texture},mirrorAt:{value:new THREE.Matrix4()},mirrorOn:{value:0}};
  this.flip=new THREE.Matrix4();this.bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);this.clip=new THREE.Plane();this.clipView=new THREE.Plane();
 }
 /** gain: how much of the light comes back; haze: blur in mip levels. */
 polish(material,{gain=.55,haze=1.2}={}){
  const before=Object.prototype.hasOwnProperty.call(material,'onBeforeCompile')?material.onBeforeCompile:null,key=before?material.customProgramCacheKey():'';
  material.onBeforeCompile=(shader,renderer)=>{
   before?.call(material,shader,renderer);Object.assign(shader.uniforms,this.uniforms);
   shader.vertexShader='varying vec4 mirrorSpot;varying vec3 mirrorWorld60;uniform mat4 mirrorAt;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmirrorWorld60=(modelMatrix*vec4(transformed,1.)).xyz;mirrorSpot=mirrorAt*vec4(mirrorWorld60,1.);');
   shader.fragmentShader='varying vec4 mirrorSpot;varying vec3 mirrorWorld60;uniform sampler2D mirror60;uniform float mirrorOn;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(mirrorOn>.5){
     vec2 spot=mirrorSpot.xy/mirrorSpot.w;float facing=clamp(normalize(cameraPosition-mirrorWorld60).y,0.,1.);
     float haze=${haze.toFixed(2)}+2.2*facing;vec3 seen=textureLod(mirror60,spot,haze*.6).rgb*.6+textureLod(mirror60,spot,haze+1.4).rgb*.4;
     float k=${gain.toFixed(2)}*(.42+.58*pow(1.-facing,2.));
     outgoingLight=outgoingLight*(1.-.45*k)+min(seen,vec3(5.))*k;
    }
    #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>key+'|mirror60-'+gain+'-'+haze;material.needsUpdate=true;return material;
 }
 render(renderer,scene,camera,height,hidden=[]){
  this.uniforms.mirrorOn.value=0;
  if(camera.position.y<=height+.004)return;
  camera.updateMatrixWorld();const c=this.camera;
  // Reflect the view across the horizontal plane y = height.
  this.flip.set(1,0,0,0, 0,-1,0,2*height, 0,0,1,0, 0,0,0,1);
  c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=false;c.near=camera.near;c.far=camera.far;c.layers.mask=camera.layers.mask;
  // A second flip of the local vertical axis keeps triangle winding intact.
  c.matrixWorld.copy(this.flip).multiply(camera.matrixWorld).multiply(new THREE.Matrix4().makeScale(1,-1,1));
  c.matrixWorldInverse.copy(c.matrixWorld).invert();c.position.setFromMatrixPosition(c.matrixWorld);
  c.projectionMatrix.copy(camera.projectionMatrix);c.projectionMatrix.elements[9]*=-1;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  this.uniforms.mirrorAt.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const w=Math.max(64,Math.round(this.edge*Math.min(1,camera.aspect))),h=Math.max(64,Math.round(this.edge/Math.max(1,camera.aspect)));
  if(this.target.width!==w||this.target.height!==h)this.target.setSize(w,h);
  const visible=hidden.map(o=>o.visible);hidden.forEach(o=>o.visible=false);
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate,tone=renderer.toneMapping;
  try{this.clip.normal.set(0,1,0);this.clip.constant=-height+.0005;clipAtPlane(c,this.clip,this.clipView);renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(this.target);renderer.clear();renderer.render(scene,c);}
  finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadow;renderer.toneMapping=tone;hidden.forEach((o,i)=>o.visible=visible[i]);}
  this.uniforms.mirrorOn.value=1;
 }
 destroy(){this.target.dispose();}
}

/** On the stand the car is awake: day-running lamps white, tail lamps red. */
export function wakeLamps(root){
 root.traverse(node=>{
  const m=node.material;if(!m||Array.isArray(m)||!/^MAT_(optical_lens|optical_reflector|headlamp|tail_lens)/.test(m.name)||node.userData.lamp60)return;
  const lit=m.clone();lit.onBeforeCompile=m.onBeforeCompile;lit.customProgramCacheKey=m.customProgramCacheKey;
  const tail=m.name.startsWith('MAT_tail');lit.emissive=new THREE.Color(tail?'#ff1a10':'#dfeaff');lit.emissiveIntensity=tail?2.4:3.2;
  node.material=lit;node.userData.ownMaterial=true;node.userData.lamp60=true;
 });
 return root;
}

/** A still photograph of loose parts, taken with the race renderer and the
 * studio lamps. Pieces arrive already turned towards the camera. */
export function photographParts(renderer,environment,pieces,box,width,height){
 const zoom=Math.max(1,Math.min(3,Math.floor(3200/Math.max(width,height)))),w=Math.round(width*zoom),h=Math.round(height*zoom);
 const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 const scale=Math.min(width*.86/(size.x||1),height*.78/(size.y||1)),half=new THREE.Vector2(width/scale/2,height/scale/2),depth=size.z+1;
 const scene=new THREE.Scene(),own=[],camera=new THREE.OrthographicCamera(-half.x,half.x,half.y,-half.y,.001,depth*2+2);
 camera.position.set(center.x,center.y,box.max.z+.5);camera.lookAt(center.x,center.y,center.z);
 scene.environment=environment;scene.environmentIntensity=1.15;scene.environmentRotation.set(.35,.5,0);
 const key=new THREE.DirectionalLight('#fff4e4',2);key.position.set(center.x-.5,center.y+.9,center.z+.8);key.target.position.copy(center);scene.add(key,key.target);
 const fill=new THREE.DirectionalLight('#cfe0ff',1.1);fill.position.set(center.x+.35,center.y+.15,center.z+1);fill.target=key.target;scene.add(fill);
 for(const piece of pieces){
  // Small machined parts: round what is round, keep every real corner sharp.
  const fine=!piece.material.map&&piece.position.length<60000?refineTriangles(piece.position,piece.index?.array??null,width>400?2:1):null;
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(fine??piece.position,3));
  if(!fine){if(piece.uv)g.setAttribute('uv',piece.uv);if(piece.index)g.setIndex(piece.index);}
  // The addon welds on a centimetre grid: measure these parts in hundreds.
  if(fine){g.scale(400,400,400);g=toCreasedNormals(g,.62);g.scale(1/400,1/400,1/400);}else if(piece.normal)g.setAttribute('normal',new THREE.BufferAttribute(piece.normal,3));else g.computeVertexNormals();
  const from=piece.material,m=new THREE.MeshPhysicalMaterial({color:piece.color??from.color,map:from.map??null,metalness:from.metalness??0,roughness:Math.max(.16,Math.min(.8,(from.roughness??.5)*.9)),transparent:from.transparent,opacity:from.opacity,side:from.side});
  if(from.emissive)m.emissive.copy(from.emissive),m.emissiveIntensity=from.emissiveIntensity;
  // Plastic housings carry a faint gloss; plated metal is seen in its lamps.
  if(m.metalness<.3){const rubber=/rubber|tyre/i.test(from.name);m.clearcoat=rubber?0:.22;m.clearcoatRoughness=.3;m.envMapIntensity=.55;if(rubber){m.specularIntensity=.35;}}
  own.push(g,m);scene.add(new THREE.Mesh(g,m));
 }
 const target=new THREE.WebGLRenderTarget(w,h,{colorSpace:THREE.LinearSRGBColorSpace,internalFormat:'SRGB8_ALPHA8'});
 // Asks the renderer for a finished, tone-mapped picture instead of raw light.
 target.isXRRenderTarget=true;
 const old=renderer.getRenderTarget(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha(),tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,shadow=renderer.shadowMap.autoUpdate;
 const bytes=new Uint8Array(w*h*4);
 try{renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,w,h,bytes);}
 finally{renderer.setRenderTarget(old);renderer.setClearColor(clear,alpha);renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.shadowMap.autoUpdate=shadow;target.dispose();own.forEach(x=>x.dispose());}
 // Average every block ourselves: browsers shrink large pictures too roughly.
 const out=new Uint8ClampedArray(width*height*4),n=zoom*zoom;let pixels=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let r=0,g=0,b=0,a=0;
  for(let j=0;j<zoom;j++)for(let i=0,k=((h-1-y*zoom-j)*w+x*zoom)*4;i<zoom;i++,k+=4){r+=bytes[k];g+=bytes[k+1];b+=bytes[k+2];a+=bytes[k+3];}
  if(!a)continue;
  const o=(y*width+x)*4,f=255/a;pixels++;out[o]=r*f;out[o+1]=g*f;out[o+2]=b*f;out[o+3]=a/n;
 }
 return {image:new ImageData(out,width,height),width,height,pixels};
}
