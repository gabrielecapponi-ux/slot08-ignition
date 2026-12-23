import * as THREE from 'three';

const QUAD='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
/** One lens for the race: light bloom, speed blur that spares the car, a warm
 * and cool grade, soft vignette and fine grain. Four small passes. */
export class Cinema54{
 constructor(renderer,{mobile=false}={}){
  this.renderer=renderer;this.mobile=mobile;this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);this.quad.frustumCulled=false;this.scene.add(this.quad);
  const half={type:THREE.HalfFloatType,depthBuffer:false};
  this.beauty=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:Math.min(mobile?2:4,renderer.capabilities.maxSamples??0)});
  this.small=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(1,1,half));
  const make=(uniforms,fragmentShader,toneMapped=false)=>new THREE.ShaderMaterial({uniforms,vertexShader:QUAD,fragmentShader:'varying vec2 vUv;\n'+fragmentShader,depthTest:false,depthWrite:false,toneMapped});
  this.bright=make({map:{value:null},texel:{value:new THREE.Vector2()},threshold:{value:1.05}},`uniform sampler2D map;uniform vec2 texel;uniform float threshold;
   vec3 pick(vec2 o){vec3 c=min(texture2D(map,vUv+o*texel).rgb,vec3(4.5));float l=max(c.r,max(c.g,c.b));return c*smoothstep(threshold,threshold+1.6,l);}
   void main(){gl_FragColor=vec4((pick(vec2(-1.,-1.))+pick(vec2(1.,-1.))+pick(vec2(-1.,1.))+pick(vec2(1.,1.)))*.25,1.);}`);
  this.blur=make({map:{value:null},axis:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 axis;
   void main(){vec3 c=texture2D(map,vUv).rgb*.227;c+=(texture2D(map,vUv+axis*1.385).rgb+texture2D(map,vUv-axis*1.385).rgb)*.316;c+=(texture2D(map,vUv+axis*3.231).rgb+texture2D(map,vUv-axis*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
  this.final=make({map:{value:null},bloomA:{value:null},bloomB:{value:null},speed:{value:0},focus:{value:new THREE.Vector2(.5,.4)},shock:{value:0},aspect:{value:1},time:{value:0},grade:{value:new THREE.Vector3(1,1,1)},bloom:{value:.85}},`uniform sampler2D map,bloomA,bloomB;uniform float speed,shock,aspect,time,bloom;uniform vec2 focus;uniform vec3 grade;
   float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){vec2 d=vUv-focus;float r=length(d*vec2(aspect,1.));float reach=smoothstep(.22,.95,r)*(speed*.075+shock*.05);
    vec3 c;if(reach>.0015){c=vec3(0.);float n=hash(gl_FragCoord.xy);for(int i=0;i<${mobile?5:8};i++)c+=texture2D(map,vUv-d*reach*((float(i)+n)/${mobile?'5.':'8.'})).rgb;c/=${mobile?'5.':'8.'};}else c=texture2D(map,vUv).rgb;
    if(shock>.01){vec2 s=d*shock*.022;c.r=texture2D(map,vUv-s).r;c.b=texture2D(map,vUv+s).b;}
    c+=(texture2D(bloomA,vUv).rgb*.55+texture2D(bloomB,vUv).rgb*.75)*bloom;
    c*=grade;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    float light=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
    gl_FragColor.rgb+=mix(vec3(-.010,.000,.026),vec3(.020,.007,-.014),smoothstep(.05,.75,light));
    gl_FragColor.rgb*=1.-.34*smoothstep(.38,1.02,length((vUv-.5)*vec2(min(aspect,1.4),1.)));
    gl_FragColor=vec4(max(gl_FragColor.rgb,0.),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(time)*91.)-.5)*.018;}`,true);
  this.speed=0;this.shock=0;this.focus=new THREE.Vector3();
 }
 resize(w,h){
  if(this.width===w&&this.height===h)return;this.width=w;this.height=h;this.beauty.setSize(w,h);
  // The glow never needs more than a quarter of a phone screen.
  const k=Math.min(.25,480/Math.max(w,h));
  this.small.forEach((target,i)=>{const s=i<2?k:k*.36;target.setSize(Math.max(8,Math.round(w*s)),Math.max(8,Math.round(h*s)));});
 }
 pass(material,target){this.quad.material=material;this.renderer.setRenderTarget(target);this.renderer.render(this.scene,this.camera);}
 render(scene,camera,width,height,{speed=0,hit=0,subject=null,mood=null,dt=.016,still=false}={}){
  const r=this.renderer,[a,b,c,d]=this.small;this.resize(width,height);
  this.speed+=((still?0:speed)-this.speed)*Math.min(1,dt*5);this.shock=still?0:Math.max(hit,this.shock*Math.exp(-dt*5));
  const auto=r.autoClear,shadow=r.shadowMap.autoUpdate;
  try{
   r.autoClear=true;r.setRenderTarget(this.beauty);r.render(scene,camera);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;
   this.bright.uniforms.map.value=this.beauty.texture;this.bright.uniforms.texel.value.set(1/a.width*.5,1/a.height*.5);this.pass(this.bright,a);
   const blur=(from,to,x,y)=>{this.blur.uniforms.map.value=from.texture;this.blur.uniforms.axis.value.set(x/from.width,y/from.height);this.pass(this.blur,to);};
   blur(a,b,1,0);blur(b,a,0,1);blur(a,c,1.2,0);blur(c,d,0,1.2);blur(d,c,1.6,0);blur(c,d,0,1.6);
   const u=this.final.uniforms;u.map.value=this.beauty.texture;u.bloomA.value=a.texture;u.bloomB.value=d.texture;u.speed.value=this.speed;u.shock.value=Math.min(1,this.shock);u.aspect.value=width/height;u.time.value=still?0:(u.time.value+dt)%64;
   if(subject){this.focus.copy(subject).project(camera);u.focus.value.set(THREE.MathUtils.clamp(this.focus.x*.5+.5,.2,.8),THREE.MathUtils.clamp(this.focus.y*.5+.62,.35,.75));}
   if(mood)u.grade.value.set(...mood.grade);u.bloom.value=mood?.40+.16*mood.neon:.4;
   this.pass(this.final,null);
  }finally{r.setRenderTarget(null);r.autoClear=auto;r.shadowMap.autoUpdate=shadow;}
 }
 destroy(){for(const t of [this.beauty,...this.small])t.dispose();for(const m of [this.bright,this.blur,this.final])m.dispose();this.quad.geometry.dispose();}
}
