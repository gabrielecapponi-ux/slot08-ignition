import * as THREE from 'three';
/** The energy of a real slot car: a worn AA cell, copper top and steel caps. */
function battery(){
 const rows=[[0,-.078,'#b9b6ae'],[.017,-.078,'#b9b6ae'],[.0215,-.074,'#8d8a83'],[.0225,-.072,'#121110'],[.0225,.030,'#121110'],[.0225,.0301,'#d9d4c6'],[.0225,.036,'#d9d4c6'],[.0225,.0361,'#a85a24'],[.0225,.070,'#b8672c'],[.0205,.073,'#8d8a83'],[.0085,.0735,'#b9b6ae'],[.008,.083,'#cfccc4'],[0,.083,'#cfccc4']];
 const g=new THREE.LatheGeometry(rows.map(r=>new THREE.Vector2(r[0],r[1])),20),c=new Float32Array(g.attributes.position.count*3),k=new THREE.Color();
 for(let i=0;i<g.attributes.position.count;i++){k.set(rows[i%rows.length][2]);c.set([k.r,k.g,k.b],i*3);}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
}
const LIMIT=8;
/** A burning jet: a strip that always turns its broad side to the lens, torn by
 * noise that runs backwards. Blue and tight at the pipe, white, orange, gone. */
function fire61(){return new THREE.ShaderMaterial({name:'Fiamma 61',transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{time:{value:0}},
 vertexShader:`varying vec2 q;varying vec3 tint;varying float seed;
 void main(){vec3 along=mat3(instanceMatrix)*vec3(-1.,0.,0.);float force=length(along);along/=max(force,1e-4);vec3 origin=instanceMatrix[3].xyz+along*.128;
  vec3 look=normalize(cameraPosition-origin),across=cross(along,look);float edge=length(across);across=edge>.02?across/edge:vec3(0.,1.,0.);
  q=vec2(position.x+.5,position.y*2.);tint=instanceColor;seed=origin.x*3.1+float(gl_InstanceID)*7.3;
  // Seen from behind the jet is a small round glow, never a line.
  vec3 p=origin+along*(q.x*.215*force)+across*position.y*.088+cross(look,across)*(q.x-.5)*.05*(1.-edge)+look*.035;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 q;varying vec3 tint;varying float seed;uniform float time;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){float t=q.x,run=time*9.;vec2 p=vec2(t*4.-run,q.y*1.7+seed);
  float wild=n(p)*.62+n(p*2.3+3.)*.38,sway=(n(vec2(t*2.-run*.6,seed))-.5)*t*.9,y=abs(q.y+sway);
  float width=mix(.34,.62,smoothstep(0.,.22,t))*(1.-t*t*.75);
  float body=smoothstep(width,width*.12,y+(wild-.45)*t*.75)*smoothstep(1.,.45,t+wild*.35)*smoothstep(0.,.05,t);
  float core=smoothstep(.55,0.,y/width+t*1.5);
  vec3 colour=mix(tint*vec3(1.25,.52,.13),vec3(1.7,1.12,.52),smoothstep(.35,.95,body)*(1.-t))+vec3(1.1,1.2,1.4)*core;
  colour=mix(vec3(.18,.42,1.5),colour,smoothstep(.02,.20,t));
  gl_FragColor=vec4(colour*body*1.15,1.);}`});}
/** Energy cells, shields, turbo flames and the wave: four pooled draw calls. */
export class ArcadeFx53{
 constructor(scene){
  this.scene=scene;this.matrix=new THREE.Matrix4();this.quaternion=new THREE.Quaternion();this.up=new THREE.Vector3(0,1,0);this.position=new THREE.Vector3();this.scale=new THREE.Vector3();this.time=0;
  const glow={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false};
  const gem=new THREE.OctahedronGeometry(.062,0);gem.scale(.72,1.25,.72);
  this.cells=new THREE.InstancedMesh(gem,new THREE.MeshStandardMaterial({color:0xd5ff3f,emissive:0xa8f020,emissiveIntensity:1.5,roughness:.18,metalness:.1,flatShading:true}),96);
  this.halo=new THREE.InstancedMesh(new THREE.RingGeometry(.075,.115,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc8ff4a,opacity:.55,side:THREE.DoubleSide,...glow}),96);
  this.shields=new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,14),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:{value:0}},
   vertexShader:'varying vec3 n;varying vec3 v;varying vec3 c;varying vec3 l;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);l=position;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);c=instanceColor;gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec3 n;varying vec3 v;varying vec3 c;varying vec3 l;uniform float time;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float band=.5+.5*sin(l.y*26.-time*7.);gl_FragColor=vec4(c*(rim*1.5+band*.10),1.);}'}),LIMIT);
  this.gem=gem;this.gemMaterial=this.cells.material;this.battery=battery();this.batteryMaterial=new THREE.MeshStandardMaterial({name:'Pila stilo 56',vertexColors:true,roughness:.34,metalness:.35,envMapIntensity:1.5});
  this.flames=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1,1,1),fire61(),LIMIT*2);
  this.waves=new THREE.InstancedMesh(new THREE.TorusGeometry(.26,.028,8,36).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({color:0x58b4ff,opacity:.95,...glow}),4);
  this.meshes=[this.cells,this.halo,this.shields,this.flames,this.waves];this.color=new THREE.Color();
  const white=new THREE.Color(1,1,1);for(let i=0;i<LIMIT;i++)this.shields.setColorAt(i,white);for(let i=0;i<LIMIT*2;i++)this.flames.setColorAt(i,white);
  for(const mesh of this.meshes){mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);}
  this.cells.name='Celle di energia 53';
 }
 put(mesh,x,y,z,angle,sx,sy=sx,sz=sx,color=null){const i=mesh.count++;this.position.set(x,y,z);this.quaternion.setFromAxisAngle(this.up,-angle);this.scale.set(sx,sy,sz);mesh.setMatrixAt(i,this.matrix.compose(this.position,this.quaternion,this.scale));if(color)mesh.setColorAt(i,color);}
 place(car,alpha){const a=car.previousPose,b=car.pose,k=a&&Math.hypot(b.x-a.x,b.y-a.y)<.5?alpha:1;return {x:a?a.x+(b.x-a.x)*k:b.x,y:a?a.y+(b.y-a.y)*k:b.y,z:(a?a.z+((b.z||0)-(a.z||0))*k:b.z)||0,angle:b.angle??0};}
 update(session,dt,enabled,alpha=1,calm=false,filmed=false){
  this.filmed=filmed; // Effekseer draws the shield when it is available.
  const energy=session.energy,on=enabled&&energy?.enabled&&session.status!=='ready';
  if(!on){if(this.on)for(const mesh of this.meshes)mesh.visible=false;this.on=false;return;}
  this.on=true;this.time+=dt;for(const mesh of this.meshes)mesh.count=0;
  if(this.track!==session.track){this.track=session.track;const real=true;this.cells.geometry=real?this.battery:this.gem;this.cells.material=real?this.batteryMaterial:this.gemMaterial;this.halo.material.color.set(real?0xffc27a:0xc8ff4a);this.halo.material.opacity=real?.26:.55;this.spots=energy.cells.map(cell=>session.track.pose(cell.s,cell.lane));}
  energy.cells.forEach((cell,i)=>{
   if(i>=96)return;const wait=cell.back-session.elapsed;if(wait>.35)return;
   const p=this.spots[i],grow=wait>0?1-wait/.35:1,lift=calm?0:Math.sin(this.time*3+i)*.012;
   this.put(this.cells,p.x,(p.z||0)+.125+lift,p.y,calm?0:this.time*2.4+i,grow);this.put(this.halo,p.x,(p.z||0)+.018,p.y,0,grow);
  });
  for(const car of session.cars){
   if(car.state!=='slotted'||!car.pose)continue;const p=this.place(car,alpha);
   const bubble=car.shield>0&&!this.filmed?'#7fd0ff':car.ghost>0?'#d9b8ff':car.magnet>0?'#c58bff':car.jam>0?'#ff6b5a':null;
   if(bubble&&this.shields.count<LIMIT)this.put(this.shields,p.x,p.z+.09,p.y,p.angle,.34,car.magnet>0&&!(car.shield>0)?.08:.18,.21,this.color.set(bubble));
   if(car.boost>0||car.turbo>0){const s=(calm?1:.92+.16*Math.sin(this.time*31+p.x*9))*(car.boost>0?1.25:.8),side=.045,cos=Math.cos(p.angle),sin=Math.sin(p.angle);this.color.set(car.boost>0?'#ff9a3c':'#ffd27a');
    for(const k of [-1,1])if(this.flames.count<LIMIT*2)this.put(this.flames,p.x-sin*side*k,p.z+.112,p.y+cos*side*k,p.angle,s,1,1,this.color);}
  }
  for(const wave of energy.waves){if(this.waves.count>=4)break;const a=this.place(wave.from,alpha),b=this.place(wave.to,alpha),t=Math.min(1,Math.max(0,(session.elapsed-wave.cast)/(wave.at-wave.cast)));this.put(this.waves,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t+.12,a.y+(b.y-a.y)*t,Math.atan2(b.y-a.y,b.x-a.x),.8+.5*t);}
  this.shields.material.uniforms.time.value=this.flames.material.uniforms.time.value=calm?0:this.time;
  for(const mesh of this.meshes){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 destroy(){for(const x of [this.gem,this.battery,this.gemMaterial,this.batteryMaterial])x.dispose();for(const mesh of this.meshes){this.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}}
}
