import * as THREE from 'three';
import {Cinema54} from './cinema54.js';

/** Racing needs a sharp road: a small aperture keeps everything the driver must
 * read in focus. Only a crash opens the lens for a cinematic close-up. */
export const phoneSamples56=(pixels,most=4)=>Math.min(most,pixels>5e6?0:pixels>2.6e6?2:4);
export const LENS56=Object.freeze({race:{iris:.0022,sharp:14,streak:.018},crash:{iris:.0095,sharp:2.2,streak:.04}});
/** The race seen through a real lens: soft contact shade where things touch,
 * a plane of focus that follows the car, and a film curve instead of vivid ink. */
export class Lens55 extends Cinema54{
 constructor(renderer,options={}){
  super(renderer,options);
  const half={type:THREE.HalfFloatType,depthBuffer:false},bytes={depthBuffer:false};
  this.beauty.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  this.shade=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,bytes));this.soft=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,half));this.gloss=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,half));
  const make=(uniforms,body,toneMapped=false)=>new THREE.ShaderMaterial({uniforms:{near:{value:.02},far:{value:500},depth:{value:this.beauty.depthTexture},...uniforms},depthTest:false,depthWrite:false,toneMapped,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 vUv;uniform highp sampler2D depth;uniform float near,far;
    float away(vec2 uv){float d=texture2D(depth,uv).r;return near*far/(far-(far-near)*d);}
    float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    `+body});
  const taps=this.mobile?8:12,rays=this.mobile?14:26;
  this.contact=make({slope:{value:new THREE.Vector2()},shift:{value:new THREE.Vector2()}},`uniform vec2 slope,shift;
   vec3 at(vec2 uv){float z=away(uv);return vec3((uv*2.-1.+shift)*slope*z,-z);}
   void main(){
    vec3 p=at(vUv);if(-p.z>26.){gl_FragColor=vec4(1.);return;}
    vec2 px=1./vec2(textureSize(depth,0))*2.;
    vec3 r=at(vUv+vec2(px.x,0.))-p,l=p-at(vUv-vec2(px.x,0.)),u=at(vUv+vec2(0.,px.y))-p,b=p-at(vUv-vec2(0.,px.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
    float spin=hash(gl_FragCoord.xy)*6.2832,sum=0.;
    for(int i=0;i<${taps};i++){
     float k=(float(i)+.5)/${taps}.,a=spin+float(i)*2.39996,reach=mix(.015,.34,k*k);
     vec2 o=vec2(cos(a),sin(a))*reach/(slope*-p.z)*.5;
     vec3 v=at(vUv+o)-p;float d=length(v);
     sum+=max(0.,dot(n,v)/(d+.0001)-.10)*(1.-smoothstep(reach*1.2,reach*3.+.03,d));
    }
    gl_FragColor=vec4(vec3(clamp(1.-sum/${taps}.*2.1,0.,1.)),1.);
   }`);
  this.even=make({map:{value:null},axis:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 axis;
   void main(){float z=away(vUv),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=vUv+axis*float(i);float k=exp(-abs(away(q)-z)*18./max(.4,z*.6));s+=texture2D(map,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`);
  // What the polished road mirrors: each glossy pixel follows its reflected ray
  // across the depth of the picture. The road itself says where (alpha < 1).
  const march=this.mobile?18:34;
  this.mirror=make({map:{value:this.beauty.texture},slope:{value:new THREE.Vector2()},shift:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 slope,shift;
   // The lens slides up on wide screens: rays must start from the shifted frame.
   vec3 at(vec2 uv){float z=away(uv);return vec3((uv*2.-1.+shift)*slope*z,-z);}
   vec2 screen(vec3 s){return (s.xy/(slope*-s.z)-shift)*.5+.5;}
   vec4 ray(vec3 p,vec3 v,vec3 n,float gloss,float facing,float turn){
    // Rough stones scatter the ray around the mirror direction (GGX lobe): sharp
    // where a tyre touches the road, longer and softer the higher the object.
    float a2=mix(.085,.007,smoothstep(.10,.85,gloss));a2*=a2;float e1=hash(gl_FragCoord.xy+17.3+turn*31.7),e2=fract(hash(gl_FragCoord.yx*1.37+5.1)+turn*.5);e1*=.86;
    float ct=sqrt((1.-e1)/(1.+(a2-1.)*e1)),st=sqrt(max(0.,1.-ct*ct)),ph=6.2832*e2;vec3 tx=normalize(cross(n,vec3(0.,0.,1.)+n.yzx*.01)),ty=cross(n,tx);
    vec3 h=normalize(tx*(st*cos(ph))+ty*(st*sin(ph))+n*ct),d=reflect(v,h);if(dot(d,n)<.004)d=reflect(v,n);if(d.z>.35)return vec4(0.);
    float grain=hash(gl_FragCoord.xy+turn*11.3),reach=0.,stride=.018*max(1.,-p.z*.55),old=0.;vec2 q=vUv;float hit=0.;
    p+=n*.004*max(1.,-p.z*.4);
    for(int i=0;i<${march};i++){
     old=reach;reach+=stride*(i==0?.35+grain:1.);stride*=${this.mobile?'1.30':'1.155'};
     vec3 s=p+d*reach;if(s.z>-.03)break;q=screen(s);
     if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;
     float behind=-s.z-away(q);
     if(behind>0.){
      if(behind<max(.10,(reach-old)*1.7)){
       float lo=old,hi=reach;for(int k=0;k<5;k++){float m=(lo+hi)*.5;vec3 t=p+d*m;vec2 w=screen(t);if(-t.z-away(w)>0.){hi=m;q=w;}else lo=m;}
       reach=hi;hit=1.;break;
      }
     }
    }
    // The open sky never blocks a ray: a ray that leaves the set still sees it.
    if(hit<.5){vec3 s=p+d*60.;if(s.z<-.03){vec2 w=screen(s);if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.&&away(w)>24.){q=w;hit=.8;reach=9.;}}}
    if(hit<.1)return vec4(0.);
    vec2 rim=smoothstep(vec2(0.),vec2(.10,.12),q)*smoothstep(vec2(0.),vec2(.10,.05),1.-q);
    // Schlick for a varnished or wet surface: 4% seen from above, everything at grazing angles.
    // Two coats of show lacquer over black: more than water, less than chrome.
    float fresnel=.13+.47*pow(1.-facing,3.5);
    float w=hit*rim.x*rim.y*fresnel*(1.-smoothstep(26.,42.,-p.z));
    vec3 seen=min(texture2D(map,q).rgb,vec3(6.));seen*=1.+1.8*smoothstep(.9,2.4,max(seen.r,max(seen.g,seen.b)));
    // Averaging compressed light keeps one lucky ray from becoming a white dot.
    return vec4(seen/(1.+.30*max(seen.r,max(seen.g,seen.b)))*w,w);
   }
   void main(){
    gl_FragColor=vec4(0.);
    float gloss=1.-texture2D(map,vUv).a;vec3 p=at(vUv);if(gloss<.04||-p.z>42.)return;
    // A wide stencil reads the curve of the deck, not the facets of its mesh.
    vec2 px=max(vec2(.16)/(slope*-p.z)*.5,2./vec2(textureSize(depth,0)));
    vec3 r=at(vUv+vec2(px.x,0.))-p,l=p-at(vUv-vec2(px.x,0.)),u=at(vUv+vec2(0.,px.y))-p,b=p-at(vUv-vec2(0.,px.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b)),v=normalize(p);
    float facing=clamp(-dot(v,n),0.,1.);
    gl_FragColor=ray(p,v,n,gloss,facing,0.);${this.mobile?'':'\n    gl_FragColor=.5*(gl_FragColor+ray(p,v,n,gloss,facing,1.));'}
   }`);
  // Rough stones smear a reflection along the line of sight far more than across it.
  this.smear=make({map:{value:null},axis:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 axis;
   void main(){float z=away(vUv);vec4 s=vec4(0.);float w=0.;for(int i=-4;i<=4;i++){vec2 q=vUv+axis*float(i);float k=exp(-float(i*i)*.11)*exp(-abs(away(q)-z)*3./max(.3,z));s+=texture2D(map,q)*k;w+=k;}gl_FragColor=s/w;}`);
  const focus=`uniform float plane,iris,sharp;
    float circle(float z){float behind=max(0.,z-plane*sharp)/z,front=max(0.,plane*.62-z)/z;return clamp(behind*iris+front*iris*.8,0.,iris);}`;
  this.defocus=make({map:{value:null},shadeMap:{value:null},plane:{value:1},iris:{value:.0022},sharp:{value:14},aspect:{value:1}},focus+`uniform sampler2D map,shadeMap;uniform float aspect;
   vec3 pick(vec2 q){return min(texture2D(map,q).rgb,vec3(7.))*texture2D(shadeMap,q).r;}
   void main(){
    float mine=circle(away(vUv)),spin=hash(gl_FragCoord.xy)*6.2832;vec3 s=pick(vUv);float w=1.;
    if(mine>.0004){for(int i=0;i<${rays};i++){
     float k=sqrt((float(i)+.5)/${rays}.),a=spin+float(i)*2.39996;vec2 q=vUv+vec2(cos(a)/aspect,sin(a))*k*mine;
     // Sharp neighbours never bleed into the soft background.
     float other=circle(away(q)),g=smoothstep(0.,1.,(other-k*mine)/max(.0008,mine*.35)+1.);
     vec3 c=pick(q);g*=1.+.8*smoothstep(.8,3.,max(c.r,max(c.g,c.b)));s+=c*g;w+=g;
    }}
    gl_FragColor=vec4(s/w,1.);
   }`);
  this.calm=make({map:{value:null},texel:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 texel;void main(){vec3 c=texture2D(map,vUv).rgb*.25;for(int i=0;i<4;i++){float a=.785+float(i)*1.5708;c+=texture2D(map,vUv+vec2(cos(a),sin(a))*texel*1.5).rgb*.125;c+=texture2D(map,vUv+vec2(cos(a+.785),sin(a+.785))*texel*2.).rgb*.0625;}gl_FragColor=vec4(c,1.);}`);
  this.film=make({map:{value:this.beauty.texture},shadeMap:{value:null},softMap:{value:null},glossMap:{value:null},bloomA:{value:null},bloomB:{value:null},flareMap:{value:null},plane:{value:1},iris:{value:.0022},sharp:{value:14},streak:{value:.018},speed:{value:0},shock:{value:0},focus:{value:new THREE.Vector2(.5,.4)},aspect:{value:1},time:{value:0},grade:{value:new THREE.Vector3(1,1,1)},crisp:{value:0},meterMap:{value:null},zoneMap:{value:null},adapt:{value:0}},focus+`uniform float crisp,adapt;uniform sampler2D meterMap,zoneMap;uniform sampler2D map,shadeMap,softMap,glossMap,bloomA,bloomB,flareMap;uniform float speed,shock,aspect,time,streak;uniform vec2 focus;uniform vec3 grade;
   vec3 see(vec2 q){float c=circle(away(q));vec3 sharp=texture2D(map,q).rgb*texture2D(shadeMap,q).r;return mix(sharp,texture2D(softMap,q).rgb,smoothstep(.0006,.0026,c));}
   // Catmull-Rom in five reads: enlarged edges stay edges instead of ramps.
   vec3 cubic(vec2 uv){
    vec2 s=vec2(textureSize(map,0)),p=uv*s,c=floor(p-.5)+.5,f=p-c;
    vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),e=f*(.5+f*(2.-1.5*f)),g=f*f*(-.5+.5*f),m=b+e;
    vec2 q=(c+e/m)/s,l=(c-1.)/s,h=(c+2.)/s;
    vec4 t=vec4(texture2D(map,vec2(q.x,q.y)).rgb,1.)*m.x*m.y;
    t+=vec4(texture2D(map,vec2(q.x,l.y)).rgb,1.)*m.x*a.y+vec4(texture2D(map,vec2(q.x,h.y)).rgb,1.)*m.x*g.y;
    t+=vec4(texture2D(map,vec2(l.x,q.y)).rgb,1.)*a.x*m.y+vec4(texture2D(map,vec2(h.x,q.y)).rgb,1.)*g.x*m.y;
    return t.rgb/t.a;
   }
   void main(){
    vec2 d=vUv-focus;float r=length(d*vec2(aspect,1.)),reach=smoothstep(.42,1.05,r)*(speed*streak+shock*.04);vec3 c;
    if(reach>.0015){c=vec3(0.);float n=hash(gl_FragCoord.xy);for(int i=0;i<${this.mobile?4:7};i++)c+=see(vUv-d*reach*((float(i)+n)/${this.mobile?'4.':'7.'}));c/=${this.mobile?'4.':'7.'};}else{
     c=see(vUv);
     if(crisp>.01){
      // Enlarging the scene to 4K: recover edges, never past their neighbours.
      vec2 t=1./vec2(textureSize(map,0));float s=texture2D(shadeMap,vUv).r;
      vec3 n=texture2D(map,vUv+vec2(0.,t.y)).rgb*s,o=texture2D(map,vUv-vec2(0.,t.y)).rgb*s,e=texture2D(map,vUv+vec2(t.x,0.)).rgb*s,w=texture2D(map,vUv-vec2(t.x,0.)).rgb*s;
      vec3 low=min(c,min(min(n,o),min(e,w))),high=max(c,max(max(n,o),max(e,w)));
      if(circle(away(vUv))<.0006)c=cubic(vUv)*s;
      c=clamp(c+(c*4.-n-o-e-w)*crisp,low,high);
     }
    }
    float polish=1.-texture2D(map,vUv).a;if(polish>.02){vec4 g=texture2D(glossMap,vUv);float took=1.-g.a*polish;vec3 back=g.rgb/max(.001,g.a);back/=max(.12,1.-.30*max(back.r,max(back.g,back.b)));c=c*took*took+back*g.a*polish;}
    // Light spills in the glass (white), then in the film itself (red, wider).
    c+=texture2D(bloomA,vUv).rgb*.09+texture2D(bloomB,vUv).rgb*vec3(.17,.115,.095)+texture2D(flareMap,vUv).rgb*vec3(.08,.12,.20);
    // Exposure follows the scene; each zone is then brought part of the way back.
    float mean=texture2D(meterMap,vec2(.5)).r,here=texture2D(zoneMap,vUv).r;
    c*=exp2(clamp((-3.35-mean)*adapt,-1.3,.75)+clamp((mean-here)*adapt*.45,-.7,.16));
    // Natural fall-off of the lens, before the film records the light.
    c*=grade*(1.-.22*smoothstep(.30,1.05,length((vUv-.5)*vec2(min(aspect,1.5),1.))));
    #ifdef TONE_MAPPING
     // AgX keeps a burning lamp from turning into a flat patch; the older curve has the depth of a print.
     c=mix(AgXToneMapping(c),ACESFilmicToneMapping(c),.45);
    #endif
    float light=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(light),c,1.24);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.42);
    gl_FragColor=vec4(max(c,0.),1.);
    #include <colorspace_fragment>
    float g=fract(sin(dot(gl_FragCoord.xy+floor(time*24.)*vec2(3.7,1.9),vec2(12.9898,78.233)))*43758.5453)-.5;
    gl_FragColor.rgb+=g*.010*(1.-.6*light);
   }`,true);
  // The eye of the film: one pixel remembers how bright the last second was, and
  // a tiny, very soft copy knows the light of every zone. Together they open the
  // shadows of a dark corner while a lamp in the same picture keeps its colour.
  this.meter=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false}));this.zone=[0,1].map(()=>new THREE.WebGLRenderTarget(8,8,half));
  this.sense=make({map:{value:null},last:{value:null},rate:{value:1}},`uniform sampler2D map,last;uniform float rate;
   void main(){float s=0.,w=0.;for(int y=0;y<5;y++)for(int x=0;x<7;x++){vec2 q=(vec2(float(x),float(y))+.5)/vec2(7.,5.);float k=1.-.6*length(q-vec2(.5,.42));s+=texture2D(map,q).r*k;w+=k;}
    s/=w;float was=texture2D(last,vec2(.5)).r;if(!(was>-20.&&was<20.))was=s;gl_FragColor=vec4(mix(was,s,rate),0.,0.,1.);}`);
  this.zones=make({map:{value:null},texel:{value:new THREE.Vector2()}},`uniform sampler2D map;uniform vec2 texel;
   float l(vec2 o){vec3 c=min(texture2D(map,vUv+o*texel).rgb,vec3(5.));return log2(max(.004,dot(c,vec3(.25,.65,.10))));}
   void main(){gl_FragColor=vec4(vec3(.25*(l(vec2(-1.))+l(vec2(1.))+l(vec2(-1.,1.))+l(vec2(1.,-1.)))),1.);}`);
  // A postage stamp of what is burning, read back without waiting: Glow63 asks it
  // whether a lamp is in sight before giving it real HDR light.
  this.beacon={width:48,height:24,data:new Uint8Array(48*24*4),ready:false,busy:false,tick:0};this.beaconWanted=false;this.stamp=new THREE.WebGLRenderTarget(48,24,{depthBuffer:false});
  this.look63=make({map:{value:null}},`uniform sampler2D map;void main(){float v=0.;for(int y=0;y<5;y++)for(int x=0;x<5;x++){vec3 c=texture2D(map,vUv+(vec2(float(x),float(y))-2.)*vec2(.0042,.0083)).rgb;v=max(v,max(c.r,max(c.g,c.b)));}gl_FragColor=vec4(v/(1.+v),0.,0.,1.);}`);
  this.turn63=0;this.awake=false;this.plane=1;this.open=0;
 }
 /** Small scenes need smooth edges before enlarging; a true 4K scene is already
  * finer than the screen, and extra samples there would exhaust a phone's memory. */
 resize(w,h){
  if(this.mobile)this.beauty.samples=phoneSamples56(w*h,this.renderer.capabilities.maxSamples??0);
  const same=this.width===w&&this.height===h;super.resize(w,h);if(same)return;
  const k=Math.min(.5,(this.mobile?620:960)/Math.max(w,h)),a=Math.round(w*k),b=Math.round(h*k);
  for(const t of [...this.shade,...this.soft])t.setSize(Math.max(8,a),Math.max(8,b));
  const z=(this.mobile?96:144)/Math.max(w,h);for(const t of this.zone)t.setSize(Math.max(8,Math.round(w*z)),Math.max(8,Math.round(h*z)));
  const g=Math.min(.6,(this.mobile?520:1280)/Math.max(w,h));for(const t of this.gloss)t.setSize(Math.max(8,Math.round(w*g)),Math.max(8,Math.round(h*g)));
 }
 render(scene,camera,width,height,{speed=0,hit=0,crash=false,relief=0,output=null,subject=null,mood=null,dt=.016,still=false,road=true}={}){
  const r=this.renderer,[a,b,c,d]=this.small,[s0,s1]=this.shade;this.resize(width,height);
  this.speed+=((still?0:speed)-this.speed)*Math.min(1,dt*5);this.shock=still?0:Math.max(hit,this.shock*Math.exp(-dt*5));
  this.open+=((crash&&!still?1:0)-this.open)*Math.min(1,dt*(crash?7:4));const lens=k=>LENS56.race[k]+(LENS56.crash[k]-LENS56.race[k])*this.open;
  if(subject){const want=Math.max(.3,this.focus.copy(subject).applyMatrix4(camera.matrixWorldInverse).z*-1);this.plane+=(want-this.plane)*Math.min(1,dt*6);}
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),aspect=width/height,auto=r.autoClear,shadow=r.shadowMap.autoUpdate;
  for(const m of [this.contact,this.even,this.defocus,this.film,this.mirror,this.smear]){m.uniforms.near.value=camera.near;m.uniforms.far.value=camera.far;}
  try{
   r.autoClear=true;r.setRenderTarget(this.beauty);r.render(scene,camera);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;
   const shaded=relief<2;this.contact.uniforms.slope.value.set(tan*camera.aspect,tan);this.contact.uniforms.shift.value.set(camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9]);if(shaded)this.pass(this.contact,s0);else{r.getClearColor(this.keep??=new THREE.Color());const alpha=r.getClearAlpha();r.setClearColor(0xffffff,1);r.setRenderTarget(s0);r.clear();r.setClearColor(this.keep,alpha);}
   const even=(from,to,x,y)=>{this.even.uniforms.map.value=from.texture;this.even.uniforms.axis.value.set(x/from.width,y/from.height);this.pass(this.even,to);};if(shaded){even(s0,s1,1,0);even(s1,s0,0,1);}
   const [g0,g1]=this.gloss,smear=(from,to,x,y)=>{this.smear.uniforms.map.value=from.texture;this.smear.uniforms.axis.value.set(x/from.width,y/from.height);this.pass(this.smear,to);};
   this.mirror.uniforms.slope.value.set(tan*camera.aspect,tan);this.mirror.uniforms.shift.value.copy(this.contact.uniforms.shift.value);if(road){this.pass(this.mirror,g0);smear(g0,g1,.55,0);smear(g1,g0,0,2.5);}
   const wide=!this.mobile||this.open>.02,f=this.defocus.uniforms;f.map.value=this.beauty.texture;f.shadeMap.value=s0.texture;f.plane.value=this.plane;f.iris.value=lens('iris');f.sharp.value=lens('sharp');f.aspect.value=aspect;if(wide){this.pass(this.defocus,this.soft[1]);this.calm.uniforms.map.value=this.soft[1].texture;this.calm.uniforms.texel.value.set(1/s0.width,1/s0.height);this.pass(this.calm,this.soft[0]);}
   this.bright.uniforms.map.value=this.beauty.texture;this.bright.uniforms.texel.value.set(1/a.width*.5,1/a.height*.5);this.pass(this.bright,a);
   const blur=(from,to,x,y)=>{this.blur.uniforms.map.value=from.texture;this.blur.uniforms.axis.value.set(x/from.width,y/from.height);this.pass(this.blur,to);};
   blur(a,b,1,0);blur(b,a,0,1);blur(a,c,1.2,0);blur(c,d,0,1.2);blur(d,c,5.5,0);
   const k=this.beacon;if(this.beaconWanted&&!k.busy&&++k.tick%4===0){this.look63.uniforms.map.value=this.beauty.texture;this.pass(this.look63,this.stamp);k.busy=true;r.readRenderTargetPixelsAsync(this.stamp,0,0,k.width,k.height,k.data).then(()=>{k.ready=true;k.busy=false;},()=>{this.beaconWanted=false;});}else if(!this.beaconWanted)k.ready=false;
   const [z0,z1]=this.zone;this.zones.uniforms.map.value=this.beauty.texture;this.zones.uniforms.texel.value.set(.5/z0.width,.5/z0.height);this.pass(this.zones,z0);
   const from=this.meter[this.turn63],to=this.meter[this.turn63^=1];this.sense.uniforms.map.value=z0.texture;this.sense.uniforms.last.value=from.texture;this.sense.uniforms.rate.value=this.awake&&!still?1-Math.exp(-dt*1.6):1;this.pass(this.sense,to);this.awake=true;
   blur(z0,z1,1.6,0);blur(z1,z0,0,1.6);blur(z0,z1,3.2,0);blur(z1,z0,0,3.2);
   const u=this.film.uniforms;u.meterMap.value=to.texture;u.zoneMap.value=z0.texture;u.adapt.value=mood?.adapt??(road?.42:0);u.shadeMap.value=s0.texture;u.softMap.value=this.soft[0].texture;u.glossMap.value=g0.texture;u.bloomA.value=a.texture;u.bloomB.value=d.texture;u.flareMap.value=c.texture;u.plane.value=this.plane;u.iris.value=wide?lens('iris'):0;u.crisp.value=output?Math.min(.16,.05+Math.max(0,output.width/width-1)*.11):0;u.sharp.value=lens('sharp');u.streak.value=lens('streak');u.speed.value=this.speed;u.shock.value=Math.min(1,this.shock);u.aspect.value=aspect;u.time.value=still?0:(u.time.value+dt)%64;
   if(subject){this.focus.copy(subject).project(camera);u.focus.value.set(THREE.MathUtils.clamp(this.focus.x*.5+.5,.2,.8),THREE.MathUtils.clamp(this.focus.y*.5+.62,.35,.75));}
   if(mood)u.grade.value.set(...mood.grade);this.pass(this.film,null);
  }finally{r.setRenderTarget(null);r.autoClear=auto;r.shadowMap.autoUpdate=shadow;}
 }
 destroy(){super.destroy();this.beauty.depthTexture?.dispose();for(const t of [...this.shade,...this.soft,...this.gloss,...this.meter,...this.zone,this.stamp])t.dispose();for(const m of [this.look63,this.sense,this.zones,this.mirror,this.smear,this.contact,this.even,this.defocus,this.calm,this.film])m.dispose();}
}
