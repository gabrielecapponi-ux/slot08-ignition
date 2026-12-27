import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {effectiveParts} from '../game/workshop.js';

function block(root,name,color,size,position,metalness=.25){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color,metalness,roughness:.37}));
 mesh.position.set(...position);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;root.add(mesh);return mesh;
}
function mechanicalMesh(root,name,geometry,material,position){
 const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;
 root.add(mesh);return mesh;
}

export function installHardware(root,car,hasSeats=false,{kit,race=false}={}){
 const {motor=0,brake=0,grip=0,brush=0,gearing=0,diffuser=0}=car.upgrades??{};
 if(kit?.items.has('MECH_motor_0')){
   root.userData.hardware={};
   for(const [category,value] of Object.entries({motor,brake,grip,brush,gearing,diffuser})){
     const level=Math.max(0,Math.min(30,Math.floor(Number(value)||0)));
     const model=kit.clone('MECH_'+category+'_'+level);
     if(category==='diffuser'&&effectiveParts(car).aero){
       // The exterior aero kit owns the tail vanes behind x=-.132. Its
       // underfloor channels finish before that joint, not through those fins.
       model.scale.x=.62;model.position.x=-.084*(1-.62);
     }
     // Keep the installed configuration in the scene graph, including the
     // engine under the shell. Hidden internals issue no race draw calls.
     model.visible=!race||category==='brush'||category==='diffuser'||category==='brake';
     if(race&&category==='brush')model.traverse(node=>{
       if(node.isMesh&&!/copper/i.test(node.material.name))node.visible=false;
     });
     if(race&&category==='brake')model.traverse(node=>{
       if(node.isMesh&&!/caliper/i.test(node.material.name))node.visible=false;
     });
     root.add(model);root.userData.hardware[category]={level,model:model.name};
   }
   if(!race){
     block(root,'Piastra telaio','#3c4852',[.236,.006,.10],[0,.007,0]);
     const axleMaterial=new THREE.MeshStandardMaterial({color:'#a5abb0',metalness:.8,roughness:.27});
     for(const x of [-.091,.096]){
       const axle=mechanicalMesh(root,'Asse rettificato',new THREE.CylinderGeometry(.003,.003,.149,10),axleMaterial,[x,.033,0]);
       axle.rotation.x=Math.PI*.5;
     }
   }
   return;
 }
 const metal=(color,metalness=.65,roughness=.25)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 block(root,'Piastra telaio','#3c4852',[.236,.006,.10],[0,.007,0]);
 const axleMaterial=metal('#a5abb0');
 for(const x of [-.091,.096]){
   const axle=mechanicalMesh(root,'Asse rettificato',new THREE.CylinderGeometry(.003,.003,.149,10),axleMaterial,[x,.033,0]);
   axle.rotation.x=Math.PI*.5;
 }
 const motorLength=.051+Math.sqrt(motor)*.0053;
 const can=mechanicalMesh(root,'Cassa motore',new THREE.CylinderGeometry(.015,.015,motorLength,20),
   metal(motor?'#b99b76':'#677481'),[-.06,.019,0]);can.rotation.x=Math.PI*.5;
 const collar=metal('#87939a',.83,.28),terminal=metal('#d99b5a',.82,.22);
 for(const side of [-1,1]){
   const z=side*(motorLength*.5+.0008);
   mechanicalMesh(root,'Cassa motore · ghiera',new THREE.CylinderGeometry(.0157,.0157,.002,32),collar,[-.06,.019,z]).rotation.x=Math.PI/2;
   mechanicalMesh(root,'Cassa motore · bronzina',new THREE.CylinderGeometry(.005,.005,.0034,16),terminal,[-.06,.019,z+side*.0015]).rotation.x=Math.PI/2;
 }
 const windMaterial=metal('#ce8746',.74,.24);
 for(let i=0;i<4+Math.floor(motor/3);i++){
   mechanicalMesh(root,'Avvolgimento',new THREE.TorusGeometry(.0152,.0011,6,16),
     windMaterial,[-.06,.019,-.018+i*.004]);
 }
 if(motor){
   block(root,'Dissipatore motore','#65747b',[.043,.005,.045],[-.062,.035,0],.75);
   for(let i=0;i<3+Math.floor(motor/4);i++)block(root,'Aletta dissipatore','#a6bcc1',[.002,.010+motor*.0004,.043],[-.08+i*.005,.040,0],.8);
 }
 block(root,'Magnete di trazione','#58627a',[.017+grip*.001,.009,.076],[0,.002,0],.8);
 {block(root,'Scheda freno dinamico','#176656',[.029+brake*.0008,.006+brake*.00022,.032+brake*.0006],[.042,.001,0]);
   for(const side of [-1,1])block(root,'Contatto freno','#e8ac45',[.024,.005,.006],[.042,-.004,side*.009]);
   for(const x of [-.091,.096])for(const side of [-1,1])block(root,'Pinza','#e66b36',[.009+brake*.00035,.016,.004],[x+.012,.033,side*.09]);
 }
 for(const side of [-1,1]){
   for(let strand=0;strand<4;strand++)block(root,'Treccia in rame','#c9874c',[.023+brush*.00075,.002,.0016+brush*.00007],[.099,-.002,side*(.013+.002*strand)],.82);
 }
 {
   const radius=.012+.00032*gearing,teeth=10+gearing;
   const crown=mechanicalMesh(root,'Corona dentata',new THREE.CylinderGeometry(radius,radius,.007,32),metal('#c89c50'),[-.091,.033,.027]);
   crown.rotation.x=Math.PI/2;
   for(let i=0;i<teeth;i++){const a=i*2*Math.PI/teeth;block(root,'Dente corona','#dbad60',[.004,.004,.007],[-.091+radius*Math.cos(a),.033+radius*Math.sin(a),.027],.72);}
 }
 for(let i=-2;i<=2;i++)block(root,'Deriva fondo','#394752',[.032+.0012*diffuser,.006+diffuser*.00045,.002],[-.109,.007,i*.017],.55).rotation.z=-.12;
 if(hasSeats)return;
 const fabric=car.appearance?.seat||'#333e49';
 const profile=new THREE.Shape();
 profile.moveTo(-.020,0);profile.lineTo(.016,0);profile.quadraticCurveTo(.021,.001,.019,.006);
 profile.lineTo(-.009,.008);profile.lineTo(-.015,.035);profile.quadraticCurveTo(-.024,.040,-.024,.031);profile.lineTo(-.020,0);
 const seatMaterial=metal(fabric,.06,.86);
 for(const side of [-1,1]){
   const z=side*.022;
   mechanicalMesh(root,'Sedile a guscio',new THREE.ExtrudeGeometry(profile,{depth:.026,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2,steps:1}),
     seatMaterial,[-.005,.059,z-.013]);
   for(const offset of [-.006,.006]){
     const strap=block(root,'Cintura','#d26048',[.002,.025,.003],[-.017,.080,z+offset],.04);strap.rotation.z=.20;
   }
 }
}
// Keep the small recurring fixtures in material batches so every drawer and tool
// is visible without issuing a draw call per handle.
export function atelierRoom(){
 const root=new THREE.Group(), batches=new Map(), stamp=new THREE.Object3D();let fixture='room';
 const shapes={box:new THREE.BoxGeometry(), round:new THREE.CylinderGeometry(.5,.5,1,16), ring:new THREE.TorusGeometry(.39,.11,7,16)};
 const palette={
   enamel:['#1260d6',.14,.28], dark:['#25333f',.08,.46], rubber:['#29282a',.02,.83],
   steel:['#aab6c1',.78,.29], ceramic:['#eef2f4',.03,.31], copper:['#d88c53',.64,.31],
   wall:['#dbe3e7',.02,.72], floor:['#aebdc7',.08,.62], ivory:['#edf0e9',.04,.43],
   red:['#f4491f',.12,.29], blue:['#1260d6',.14,.28], lamp:['#fcfbf5',.02,.29],
   pane:['#c9e0ed',.12,.32], perforated:['#b8c5cc',.55,.47]
 };
 const mats={};
 for(const [key,[color,metalness,roughness]] of Object.entries(palette))
   mats[key]=new THREE.MeshStandardMaterial({color,metalness,roughness});
 mats.lamp.emissive.set('#fff7e8');mats.lamp.emissiveIntensity=1.25;
 mats.pane.emissive.set('#bdd7e5');mats.pane.emissiveIntensity=.28;
 function surface(material,size,repeat,pixel){
   const data=new Uint8Array(size*size*4);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const value=pixel(x,y);data.set([value,value,value,255],(y*size+x)*4);
   }
   const texture=new THREE.DataTexture(data,size,size);
   texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(...repeat);
   texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
   texture.generateMipmaps=true;texture.needsUpdate=true;material.map=texture;
 }
 surface(mats.floor,64,[10,10],(x,y)=> x===0||y===0?138:212+(Math.imul(x+31,y+79)%36));
 surface(mats.perforated,16,[42,16],(x,y)=>Math.hypot(x-8,y-8)<2.7?54:224);
 function add(material,size,pos,rot=[0,0,0],shape='box'){
   const key=fixture+' '+material+' '+shape;if(!batches.has(key))batches.set(key,[]);
   stamp.position.set(...pos);stamp.rotation.set(...rot);stamp.scale.set(...size);
   stamp.updateMatrix();batches.get(key).push(stamp.matrix.clone());
 }
 fixture='room';
 for(const side of [-1,1])for(let i=-2;i<=2;i++){
   add('pane',[.25,.013,.013],[i*.32,.63,side*1.36],[0,0,side*.18]);
 }
 add('floor',[3,.04,3],[0,-.28,0]);
 fixture='support';
 // One slim column and a glossy disc: nothing crosses the car's silhouette.
 add('dark',[.42,.018,.42],[0,-.249,0],[0,0,0],'round');
 add('steel',[.075,.45,.075],[0,-.02,0],[0,0,0],'round');
 add('dark',[.52,.012,.52],[0,.196,0],[0,0,0],'round');
 fixture='room';
 for(const offset of [-1,-.50,0,.50,1]){
   add('dark',[2.85,.001,.004],[0,-.258,offset]);
   add('dark',[.004,.001,2.85],[offset,-.258,0]);
 }
 fixture='room';
 for(const side of [-1,1]){
   const z=v=>side*v;
   add('wall',[3,1.35,.05],[0,.36,z(1.46)]);
   add('dark',[.04,1.35,3],[side*1.48,.36,0]);
   add('enamel',[3,.36,.018],[0,-.07,z(1.425)]);
   add('copper',[3,.014,.014],[0,.113,z(1.41)]);
   // Precision bench with a light ceramic top, enamel drawers and a tool wall.
   add('dark',[1.63,.038,.29],[-.21,.03,z(1.18)]);
   add('ceramic',[1.64,.027,.30],[-.21,.062,z(1.18)]);
   add('perforated',[1.55,.32,.02],[-.21,.28,z(1.39)]);
   for(const x of [-.76,-.20,.35]){
     add('dark',[.45,.25,.23],[x,-.109,z(1.21)]);
     for(let i=0;i<4;i++){
       const y=-.208+i*.055;
       add('enamel',[.425,.048,.018],[x,y,z(1.083)]);
       add('steel',[.25,.009,.012],[x,y+.008,z(1.066)]);
     }
   }
   for(let i=0;i<7;i++){
     const x=-.85+i*.074,h=.071+.006*i;
     add('steel',[.011,h,.008],[x,.245,z(1.366)],[0,0,-.11]);
     add('steel',[.042,.042,.03],[x+.004,.245+h/2,z(1.36)],[0,0,0],'ring');
   }
   for(let i=0;i<5;i++){
     const x=.00+i*.066;
     add('steel',[.006,.065,.006],[x,.29,z(1.36)]);
     add(i%2?'red':'rubber',[.019,.052,.018],[x,.235,z(1.36)],[0,0,0],'round');
   }
   add('dark',[1.6,.034,.18],[-.21,.49,z(1.33)]);
   add('lamp',[1.46,.012,.022],[-.21,.468,z(1.25)]);
   // Rubber work mat, screw-top oil bottles, and casting and jaws of a bench vice.
   add('rubber',[.41,.006,.18],[-.24,.079,z(1.16)]);
   for(let i=0;i<4;i++){
     const x=.21+i*.064;
     add(i%2?'ivory':'blue',[.041,.069,.041],[x,.113,z(1.25)],[0,0,0],'round');
     add('rubber',[.023,.014,.023],[x,.154,z(1.25)],[0,0,0],'round');
   }
   add('blue',[.14,.025,.11],[-.81,.092,z(1.11)]);
   for(const x of [-.85,-.78]){
     add('blue',[.034,.042,.073],[x,.121,z(1.11)]);
     add('steel',[.038,.015,.083],[x,.15,z(1.11)]);
   }
   add('steel',[.005,.081,.005],[-.897,.113,z(1.11)],[.32,0,0],'round');
   // Daylit high windows opposite one another give the garage depth on orbit.
   add('pane',[.018,.44,1.82],[side*1.445,.48,.02]);
   for(const y of [.255,.49,.71])add('dark',[.025,.018,1.88],[side*1.422,y,.02]);
   for(const z of [-.91,-.45,0,.45,.95])add('dark',[.025,.47,.020],[side*1.420,.483,z]);
   for(let i=0;i<4;i++){
     add('rubber',[.20,.20,.13],[.97,-.227+i*.064,z(1.13)],[Math.PI/2,0,0],'ring');
   }
   add('dark',[1.78,.046,.073],[0,.78,z(.87)]);
   add('lamp',[1.72,.015,.061],[0,.751,z(.87)]);
 }
 // Suspended inspection grid and enamel drawer banks on both sides of the bench.
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const x=(i-2)*.43;
     add('steel',[.020,.035,1.85],[x,.83,0]);
     add('lamp',[.012,.011,.57],[x,.807,side*.56]);
     add('blue',[.405,.24,.11],[x,.02,side*1.25]);
     for(let j=0;j<3;j++)add('steel',[.26,.009,.015],[x,-.05+j*.066,side*1.18]);
   }
 }
 for(const [key,matrices] of batches){
   const [fixture,material,shape]=key.split(' '), mesh=new THREE.InstancedMesh(shapes[shape],mats[material],matrices.length);
   matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
   mesh.name='Officina / '+key;mesh.receiveShadow=true;mesh.userData.ownTexture=!!mats[material].map;
   if(fixture==='support')(root.userData.inspectionSupports??=[]).push(mesh);
   root.add(mesh);
 }
 podium(root);
 return root;
}
function podium(root){
 const own=(name,geometry,material)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name='Officina / support '+name;mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;root.userData.inspectionSupports.push(mesh);root.add(mesh);return mesh;};
 // Black lacquer, wide enough to hold the whole reflection of the car.
 const lathe=[[0,.2285],[.352,.2285],[.3585,.2262],[.360,.2215],[.352,.2065],[.335,.2005],[0,.2005]].map(p=>new THREE.Vector2(...p)).reverse();
 const disc=own('podium',new THREE.LatheGeometry(lathe,128),new THREE.MeshPhysicalMaterial({color:'#05070c',metalness:.0,roughness:.32,specularIntensity:.12}));
 disc.receiveShadow=true;root.userData.mirrors=[disc];root.userData.mirrorHeight=.2285;
 const light=color=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(2.4),toneMapped:true});
 const glow=[[.3555,.0011,.2284],[.338,.0022,.1985]].map(([r,t,y])=>new THREE.TorusGeometry(r,t,8,160).rotateX(Math.PI/2).translate(0,y,0));
 own('ring',mergeGeometries(glow),light('#d9ff4a'));glow.forEach(g=>g.dispose());
 const steel=new THREE.MeshStandardMaterial({color:'#dfe7f5',metalness:1,roughness:.24}),dark=new THREE.MeshBasicMaterial({color:'#010203'}),brass=new THREE.MeshStandardMaterial({color:'#c8a566',metalness:1,roughness:.32});
 // Engraved degree marks, like the turntable of a watchmaker.
 const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(.010,.0004,.0009),brass,72),m=new THREE.Object3D();
 for(let i=0;i<72;i++){const a=i*Math.PI/36,long=i%6===0;m.position.set(Math.cos(a)*(long?.338:.341),.2287,Math.sin(a)*(long?.338:.341));m.rotation.y=-a;m.scale.set(long?1.6:.8,1,long?1.5:1);m.updateMatrix();marks.setMatrixAt(i,m.matrix);}
 marks.name='Officina / support marks';marks.userData.ownGeometry=marks.userData.ownMaterial=true;root.userData.inspectionSupports.push(marks);root.add(marks);
 const groove=own('groove',new THREE.BoxGeometry(.655,.0006,.0062),dark);groove.position.y=.2286;
 const bars=[-1,1].map(side=>new THREE.BoxGeometry(.653,.0010,.0030).translate(0,.2287,side*.0072));own('rails',mergeGeometries(bars),steel);bars.forEach(g=>g.dispose());
}
// The photographed studio replaces the modelled walls once its strip is ready;
// without it the modelled workshop stays, so the garage always has a room.
export function setAtelierPhotograph(root,on){
 for(const mesh of root.children)if(mesh.name.startsWith('Officina / room '))mesh.visible=!on;
 let floor=root.getObjectByName('Pavimento studio');
 if(on&&!floor){
  const material=new THREE.MeshStandardMaterial({color:'#070b18',metalness:.25,roughness:.24,transparent:true});
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 studioPoint;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nstudioPoint=position.xy;');
   shader.fragmentShader='varying vec2 studioPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.35,1.5,length(studioPoint));\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=>'studio-floor53';
  floor=new THREE.Mesh(new THREE.CircleGeometry(1.55,64),material);floor.name='Pavimento studio';floor.rotation.x=-Math.PI/2;floor.position.y=-.258;floor.receiveShadow=true;
  floor.userData.ownGeometry=true;floor.userData.ownMaterial=true;root.add(floor);
 }
 if(floor)floor.visible=on;
}
// Underside inspection isolates the installed car from its lift. Keep depth
// testing on the car and architecture; only this removable support changes.
export function setAtelierInspection(root,underneath){
 if(!root||root.userData.underneath===underneath)return;
 root.userData.underneath=underneath;
 for(const support of root.userData.inspectionSupports??[])support.visible=!underneath;
}
// Long softboxes give silver rails and bodywork readable highlights on mobile as well.
export function reflectionMap(){
 const w=128,h=64,pixels=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const strip=(y>38&&y<43&&x%64<45)||(y>20&&y<51&&x%64<4);
   const v=strip?238:28+Math.round(y*.65),i=4*(y*w+x);pixels.set([v,Math.min(255,v+5),Math.min(255,v+10),255],i);
 }
 const map=new THREE.DataTexture(pixels,w,h);map.mapping=THREE.EquirectangularReflectionMapping;map.needsUpdate=true;return map;
}
