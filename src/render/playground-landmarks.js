import * as THREE from 'three';
import {playgroundFinish} from './playground-finishes.js';
import {bookBridge56,photoWorld56} from './shelter56.js';

// Authored, metric scenery. Repeated pieces are batched by shape/finish, not
// individual object. No lights, render targets or per-frame updates. Shared finish atlases only.
class SetBuilder{
 constructor(root){this.root=root;this.groups=new Map();this.geometry=new Map();this.materials=new Map();this.frame=new THREE.Matrix4();this.object=new THREE.Object3D();}
 shape(name){if(this.geometry.has(name))return this.geometry.get(name);let g;
  if(name==='cylinder')g=new THREE.CylinderGeometry(1,1,1,12);
  else if(name==='cone')g=new THREE.ConeGeometry(1,1,16);
  else if(name==='ring')g=new THREE.TorusGeometry(1,.055,6,24);
  else if(name==='sphere')g=new THREE.SphereGeometry(1,12,8);
  else if(name==='plane')g=new THREE.PlaneGeometry(1,1);
  else if(name==='cabinet'){const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(.5,1.9);s.lineTo(.32,2.2);s.lineTo(-.35,2.2);s.lineTo(-.2,1.3);s.lineTo(-.5,1.05);s.closePath();g=new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025});g.translate(0,0,-.4);}
  else if(name==='hull'){const p=[],ix=[],stations=[[-4.8,.12,1],[-3.6,1.1,.15],[-1.8,1.5,0],[1.8,1.5,0],[3.6,1.15,.25],[4.5,.4,.7]];for(const [x,w,lift]of stations)for(const [z,y]of [[-w,1.35],[-w*.78,.35],[0,0],[w*.78,.35],[w,1.35]])p.push(x,y+lift,z);for(let i=0;i<stations.length-1;i++)for(let j=0;j<4;j++){const k=i*5+j;ix.push(k,k+1,k+5,k+1,k+6,k+5);}g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();}
  else if(name==='sail'){const p=[],uv=[],ix=[],n=12;for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){const u=x/n,v=y/n;p.push((u-.5)*(1-.2*v),v,Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*.30);uv.push(u,v);}for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*(n+1)+x;ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();}
  else g=new THREE.BoxGeometry(1,1,1);
  if(name==='hull'){const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push((p.getX(i)+4.8)/2.4,p.getY(i)/1.35);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
  if(name==='sail'){const uv=[];for(let y=0;y<=12;y++)for(let x=0;x<=12;x++)uv.push(x/12,y/12);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
  g.computeBoundingSphere();this.geometry.set(name,g);return g;
 }
 material(finish){if(this.materials.has(finish))return this.materials.get(finish);const settings={paint:{roughness:.36,metalness:.08},metal:{roughness:.31,metalness:.72},wood:{roughness:.78,metalness:0},concrete:{roughness:.88,metalness:0},dark:{roughness:.48,metalness:.12},neon:{roughness:.3,emissive:'#ffffff',emissiveIntensity:.32},fabric:{roughness:.96,side:THREE.DoubleSide,forceSinglePass:true},screen:{roughness:.21,emissive:'#ffffff',emissiveIntensity:.24},marquee:{roughness:.3,emissive:'#ffffff',emissiveIntensity:.24},sideart:{roughness:.48},glass:{roughness:.16,metalness:.28}}[finish]??{};const m=new THREE.MeshStandardMaterial({color:'#ffffff',...settings});m.name='E49 '+finish;if(['wood','fabric','screen','marquee','sideart'].includes(finish)){const t=playgroundFinish(finish);m.map=t.map;if(t.relief){m.bumpMap=t.relief;m.roughnessMap=t.relief;m.bumpScale=finish==='wood'?.007:.002;m.roughness=finish==='wood'?.92:.98;}if(finish==='screen'||finish==='marquee')m.emissiveMap=t.map;}this.materials.set(finish,m);return m;}
 anchor(track,s,side=0){const p=track.sample(s);this.frame.makeRotationY(-Math.atan2(p.ty,p.tx));this.frame.setPosition(p.x+p.nx*side,p.z,p.y+p.ny*side);return p;}
 world(){this.frame.identity();}
 add(shape,finish,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const key=shape+'|'+finish;let list=this.groups.get(key);if(!list)this.groups.set(key,list=[]);const o=this.object;o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();list.push({matrix:this.frame.clone().multiply(o.matrix),color:new THREE.Color(color)});}
 box(finish,color,x,y,z,w,h,d,ry=0){this.add('box',finish,color,x,y,z,w,h,d,0,ry);}
 finish(){let triangles=0;for(const [key,list]of this.groups){const [shape,finish]=key.split('|'),geo=this.shape(shape),mesh=new THREE.InstancedMesh(geo,this.material(finish),list.length);mesh.name='E49 '+key;list.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,v.color);});mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=finish!=='neon';this.root.add(mesh);triangles+=(geo.index?.count??geo.attributes.position.count)/3*list.length;}let draws=this.groups.size;for(const own of this.root.children)if(own.isGroup)for(const mesh of own.children){draws++;triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;}this.root.userData.landmarkDraws=draws;this.root.userData.landmarkTriangles=triangles;}
}
function cabinet(b,x,z,angle,i){
 const colors=['#1160a6','#a32f6e','#aa4b22','#278878'];b.add('cabinet','paint',colors[i%4],x,.02,z,1,1,1,0,angle);
 const ca=Math.cos(angle),sa=Math.sin(angle),block=(f,c,dx,y,dz,w,h,d)=>b.box(f,c,x+ca*dx+sa*dz,y,z-sa*dx+ca*dz,w,h,d,angle);
 const decal=(finish,dx,y,dz,w,h,rotation)=>b.add('plane',finish,'#ffffff',x+ca*dx+sa*dz,y,z-sa*dx+ca*dz,w,h,1,0,angle+rotation);
 block('dark','#101828',-.34,1.63,0,.12,.66,.68);decal('screen',-.405,1.63,0,.54,.52,-Math.PI/2);
 block('dark','#192533',-.39,1.12,0,.27,.055,.71);block('dark','#152234',-.38,2.035,0,.15,.29,.75);decal('marquee',-.46,2.035,0,.67,.23,-Math.PI/2);
 for(const side of [-1,1]){decal('sideart',.06,1.22,side*.431,.68,1.55,side<0?Math.PI:0);block('metal','#6e7581',-.48,1.14,side*.37,.04,.055,.035);}
 for(let k=0;k<3;k++)block('paint',['#ff662b','#ffcf4c','#2bd4d2'][k],-.43,1.17,.03+k*.11,.07,.07,.07);
 const dx=-.42,dz=-.21;b.add('cylinder','metal','#a2adb3',x+ca*dx+sa*dz,1.22,z-sa*dx+ca*dz,.022,.16,.022);b.add('sphere','paint','#f14131',x+ca*dx+sa*dz,1.32,z-sa*dx+ca*dz,.06,.06,.06);
 block('dark','#17212c',-.545,.61,0,.012,.22,.21);block('metal','#8d999e',-.558,.66,0,.012,.035,.08);block('dark','#15202c',.535,.4,0,.013,.35,.6);
 for(let row=0;row<5;row++)block('metal','#343d47',.545,.29+row*.05,0,.009,.014,.48);
}

function arcade(b,track){const a=track.bounds;b.world();const w=a.maxX-a.minX+12,d=a.maxY-a.minY+12,cx=(a.minX+a.maxX)/2,cz=(a.minY+a.maxY)/2;
 b.box('dark','#18223b',cx,5.2,cz-d/2,w,10.4,.18);b.box('dark','#22223e',cx,5.2,cz+d/2,w,10.4,.18);b.box('dark','#202a3f',cx,10.4,cz,w,.18,d);for(const side of [-1,1]){b.box('dark','#1d2942',cx+side*w/2,5.2,cz,.18,10.4,d);for(let i=0;i<8;i++){const z=a.minY-2+i*(d-8)/7;cabinet(b,cx+side*(w/2-1.6),z,side<0?Math.PI:0,i);}b.box('neon',side<0?'#29c6de':'#e752b2',cx+side*(w/2-.15),3.7,cz,.08,.11,d-1);}
 for(let i=0;i<4;i++){const z=a.minY+i*(a.maxY-a.minY)/3;b.box('metal','#3a4960',cx,6.6,z,w,.16,.18);b.box('neon','#a7dcf0',cx,6.49,z,w-1,.035,.10);}
 for(let i=0;i<6;i++){b.anchor(track,5+i*2.7,-2.5);cabinet(b,0,0,Math.PI/2,i);}
 // Pinball islands give a foreground identity on the inside of the long straight.
 for(let i=0;i<4;i++){b.anchor(track,5+i*4,2.7);b.box('paint',['#f18128','#086b9b'][i%2],0,.55,0,1.5,.85,.85);b.box('glass','#394b7a',0,1.0,0,1.5,.06,.87);for(let k=0;k<3;k++)b.add('cylinder','neon',['#ffb457','#50cbd7','#e481c1'][k],-.42+k*.4,1.06,0,.1,.07,.1);for(const x of [-.57,.57])for(const z of [-.3,.3])b.box('metal','#6c7586',x,.23,z,.07,.46,.07);}
}
function paddock(b,track){const line=(track.base?.segments??[]).find(s=>s.type==='line'&&s.length>16);if(!line)return;
 for(let bay=0;bay<7;bay++){b.anchor(track,line.start+4+bay*2.7,4.0);b.box('concrete','#a4afb2',0,1.55,0,2.6,3.1,3.1);b.box('dark','#2e3e49',0,1.05,-1.56,2.22,1.85,.045);b.box('metal','#aab8bf',0,1.98,-1.61,2.35,.17,.13);for(const x of [-1.12,1.12])b.box('metal','#d7dce0',x,.98,-1.62,.12,1.9,.13);b.box('glass','#42617a',0,2.65,-1.57,2.3,.59,.035);b.box('paint',bay%2?'#e34223':'#2869a4',0,2.2,-1.65,2.45,.2,.08);b.box('metal','#d9e1df',0,3.14,-.2,2.72,.1,3.7);for(let stripe=0;stripe<4;stripe++)b.box('concrete','#bec7c8',-.87+stripe*.58,1.0,-1.585,.015,1.7,.015);}
 const straight=(track.base?.segments??[]).filter(s=>s.type==='line').sort((a,b)=>b.start-a.start).find(s=>s.length>8);if(!straight)return;
 b.anchor(track,straight.start+straight.length*.5,4.7);for(let row=0;row<5;row++){b.box('concrete','#a4aba9',0,.12+row*.28,row*.52,7,.22,.52);for(let seat=0;seat<14;seat++)b.box('paint',(seat+row)%3?'#3b6ea0':'#d7d9d4',-3.1+seat*.48,.30+row*.28,row*.52,.34,.12,.35);}for(const x of [-3.35,0,3.35])b.box('metal','#879393',x,1.8,2.5,.11,3.6,.11);b.box('metal','#d5dfe0',0,3.65,1.2,7.5,.13,3.6);
}
function ship(b,track,landmark){b.anchor(track,(landmark.start+landmark.end)/2);const scale=(landmark.end-landmark.start)/3.2;
 // A galleon on a shipyard cradle: the road really passes below its raised keel.
 b.add('hull','wood','#72503a',0,1.31,0,1,1,scale);b.box('wood','#ab8256',0,2.67,0,7.3,.15,2.7*scale);for(let plank=0;plank<14;plank++)b.box('wood','#876747',-3.25+plank*.5,2.752,0,.018,.012,2.7*scale);b.box('wood','#846342',-3.1,3.17,0,1.4,1,2.15*scale);b.box('wood','#c09964',-3.1,3.72,0,1.55,.12,2.35*scale);
 for(const side of [-1,1])for(let window=0;window<3;window++){const x=-3.55+window*.43,z=side*1.085*scale;b.box('metal','#c7aa6a',x,3.21,z,.36,.45,.055);b.box('glass','#28444f',x,3.21,z+side*.035,.27,.34,.025);b.box('wood','#5b4431',x,3.21,z+side*.055,.024,.37,.025);}
 for(const x of [-2.7,0,2.5]){b.add('cylinder','wood','#6c4a31',x,5.1,0,.085,5.0,.085);b.add('cylinder','wood','#947149',x,6.25,0,.05,2.9,.05,0,0,Math.PI/2);b.add('sail','fabric','#e0d4b8',x,4.3,.12,2.5,1.9,1);b.add('sail','fabric','#e4d8c0',x,6.4,.1,1.7,1.1,1);}
 for(const side of [-1,1]){for(let port=0;port<6;port++){const x=-2.7+port*1.05;b.box('dark','#24241f',x,2.28,side*1.405*scale,.35,.29,.035);b.add('cylinder','metal','#354044',x,2.28,side*1.57*scale,.075,.42,.075,Math.PI/2);b.add('ring','metal','#8e8a73',x,2.28,side*1.72*scale,.085,.085,.085);}for(let row=0;row<3;row++)b.box('wood','#4e392b',0,1.9+row*.2,side*(1.37+row*.025)*scale,6.6,.022,.03);for(let mast=0;mast<3;mast++){const x=[-2.7,0,2.5][mast];for(const k of [-1,1]){const height=3.4,dz=side*1.3*scale,dx=k*.9,len=Math.hypot(height,dz,dx),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,height,-dz).normalize()),e=new THREE.Euler().setFromQuaternion(q);b.add('cylinder','wood','#524733',x+dx/2,4.4,dz/2,.016,len,.016,e.x,e.y,e.z);}}for(let i=0;i<11;i++){const x=-3.3+i*.62;b.box('wood','#94744d',x,2.96,side*1.35*scale,.055,.52,.06);}b.box('wood','#c19a67',0,3.22,side*1.35*scale,6.9,.065,.09);for(const x of [-3.7,-2.5,2.5,3.7]){b.box('wood','#463d30',x,.65,side*1.1*scale,.23,1.3,.24);b.box('metal','#627275',x,1.29,side*.95*scale,.46,.18,.7);}}
 for(let i=0;i<9;i++)b.box('wood',i%2?'#ac8a5e':'#c0a377',0,-.035,-2.8+i*.7,2.5,.12,.65);
 // Barrels, bollards and mooring rope are instanced, never independent lights.
 for(const side of [-1,1])for(let i=0;i<4;i++){b.add('cylinder','wood','#8c633f',side*(2.7+i*.22),.34,-2.8+i*.7,.27,.68,.27);for(const y of [.12,.55])b.add('ring','metal','#48545a',side*(2.7+i*.22),y,-2.8+i*.7,.28,.28,.28,Math.PI/2);}
}
function landmark(b,track,l){const p=b.anchor(track,(l.start+l.end)/2),half=.65+(track.extraWidth??0),length=l.end-l.start;
 if(l.kind==='galleon-dock'){ship(b,track,l);return;}
 if(l.kind==='book-bridge'&&photoWorld56(track.theme)){b.root.add(bookBridge56(track,l));return;}
 if(l.kind==='book-bridge'){for(const side of [-1,1])for(let row=0;row<5;row++)b.box('paint',['#c25d3a','#2c728b','#c4a04a','#568673','#6961a1'][row],0,.13+row*.23,side*(half+.3),length,.21,.56,row%2?.025:-.025);b.box('paint','#c99d45',0,1.28,0,length+.18,.12,2*half+1.12);b.box('paper','#e8d8ae',0,1.19,0,length+.1,.055,2*half+.8);}
 if(l.kind==='arcade-gate'){for(const side of [-1,1]){b.box('paint','#5e2e77',0,.66,side*(half+.22),length,1.32,.30);b.box('neon',side<0?'#3ddbe3':'#e65daa',-length/2-.03,.68,side*(half+.20),.07,1.25,.075);}b.box('dark','#192941',0,1.43,0,length,.30,half*2+.7);b.box('neon','#eda5df',-length/2-.035,1.47,0,.045,.11,half*1.7);for(let k=0;k<5;k++)b.add('sphere','paint',['#f4b65d','#6dd4e0'][k%2],-length/2-.03,1.72,-half+.25+k*half*.37,.1,.1,.1);}
 if(l.kind==='paddock-bridge'){for(const side of [-1,1])b.box('metal','#8c9da2',0,.71,side*(half+.22),length,1.42,.22);b.box('concrete','#cbd4d5',0,1.48,0,length,.35,half*2+.65);b.box('paint','#1f5b96',-length/2-.02,1.49,0,.04,.22,half*2+.45);for(let k=0;k<6;k++)b.box('paint',k%2?'#dce2e0':'#1c2a35',-length/2-.05,1.49,-half+.15+k*half*.34,.02,.16,.17);}
 if(l.kind==='orbital-hangar'){for(const side of [-1,1]){b.box('metal','#a6b0bd',0,.64,side*(half+.21),length,1.28,.28);b.box('paint','#c0893e',-length/2,.67,side*(half+.22),.2,1.34,.35);}b.box('metal','#b6c4ca',0,1.35,0,length,.22,half*2+.65);for(let i=0;i<5;i++)b.box('metal','#697982',-length/2+i*length/4,1.5,0,.08,.16,half*2+.7);
  b.add('cylinder','paint','#d3d9d4',1,2.2,half+3,.52,3.6,.52);b.add('cone','paint','#d87838',1,4.4,half+3,.52,.9,.52);b.add('cone','metal','#414a58',1,.38,half+3,.62,.5,.62);for(const side of [-1,1])b.box('paint','#bb5e33',1,.75,half+3+side*.61,.75,1.3,.09);b.box('metal','#65717c',1,.04,half+3,3,.14,3);}
}
export function addPlaygroundLandmarks(track,root,{detailed=false}={}){const group=new THREE.Group();group.name='E49 integrated landmarks';root.add(group);const b=new SetBuilder(group);if(!detailed&&track.theme==='arcade')arcade(b,track);if(!detailed&&track.theme==='paddock')paddock(b,track);for(const l of track.landmarks??[])landmark(b,track,l);b.finish();group.userData.landmarks=(track.landmarks??[]).map(l=>({...l}));return group;}
