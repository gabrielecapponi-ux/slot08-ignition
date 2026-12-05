import {addRaceLivery} from './race-livery.js';
import {sidewallPrint} from './sidewall.js';
import {pinVertices,pinTriangles} from './hood-fastener.js';
import * as THREE from 'three';
import { effectiveParts } from '../game/workshop.js';
import {finishPaint} from './paint-finish.js';
export function addCarStyle(root,car,kit,compact=false,source,options={}){
 const look=effectiveParts(car);
 // Body and glass already have private paint materials at this point.
 // Soften the clear varnish under the overhead strips and let the seat and
 // roll cage render through both sides of the window in close-up.
 root.traverse(node=>{
   if(!node.isMesh || !node.userData.ownMaterial)return;
   const material=node.material;
   if(material.isMeshPhysicalMaterial && material.name.startsWith('MAT_lime_enamel')){
     finishPaint(material);
   }else if(material.name.startsWith('MAT_smoked_glass')){
     material.depthWrite=false;
     material.roughness=.11;material.envMapIntensity=1.22;
     if(material.isMeshPhysicalMaterial){material.clearcoat=1;material.clearcoatRoughness=.055;material.ior=1.51;}
   }
 });


 // Cast each edge onto the selected body: the deck and canopy heights differ
 // between a touring car and a prototype. Stripes follow those surfaces.
 root.updateMatrixWorld(true);
 const panels=[];
 root.traverse(o=>{if(o.isMesh&&o.visible&&o.material.name.startsWith('MAT_lime_enamel'))panels.push(o);});
 const ray=new THREE.Raycaster(),direction=new THREE.Vector3(0,-1,0);
 const surfaceHit=(x,z)=>{
   ray.set(new THREE.Vector3(x,.30,z),direction);
   const hit=ray.intersectObjects(panels,false)[0];
   return hit?hit.point.y+.00065:null;
 };
 const surface=(x,z,guess)=>surfaceHit(x,z)??guess+.00065;
 for(const key of ['wing','wheels','hood','aero','lights','exhaust']){
   if(!look[key]||!kit)continue;
   const part=kit.clone('PART_'+key+'_'+look[key],compact);
   if(key==='hood'&&panels.length){
     const box=new THREE.Box3().setFromObject(part);
     if(!box.isEmpty())part.position.y=surface(.075,0,.070)-box.min.y+.001;
   }
   if(part.userData.workshop40){
     if(key==='wing')part.position.y=surface(-.12,0,.071)-.072;
     if(key==='lights'&&look.lights>=2&&look.lights<=5)part.position.y=surface(-.010,0,.114)-.114;
     if(key==='wheels'&&source){
       source.updateMatrixWorld(true);
       const boxes=Array.from({length:4},()=>new THREE.Box3()),v=new THREE.Vector3();
       source.traverse(n=>{
         if(!n.isMesh||!/^GT_tyre/.test(n.name))return;
         const a=n.geometry.attributes.position;
         for(let i=0;i<a.count;i++){
           v.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);
           boxes[2*Number(v.x>0)+Number(v.z>0)].expandByPoint(v);
         }
       });
       for(const hub of part.children){
         const box=boxes[2*Number(hub.position.x>0)+Number(hub.position.z>0)];
         if(!box.isEmpty()){
           box.getCenter(hub.position);
           // Match tyre diameter to each homologated chassis; rim design and
           // all authored spoke geometry remain unchanged.
           const radius=(box.max.y-box.min.y)/2;
           hub.scale.setScalar(radius/.033);
         }
       }
     }
   }
   root.add(part);
 }
 if(!look.wheels)sidewallPrint(root,true);
 if((source??root).userData.fleetRevision>=48){addRaceLivery(root,car,look,source??root,options);return;}
 // Flush black louvres and their satin trailing lips follow the actual bonnet.
 if(panels.length){
   const verts=[],colors=[],indices=[];
   for(const side of [-1,1])for(let slot=0;slot<3;slot++){
     const x=.053+slot*.008;
     for(const [dx,tint] of [[0,.027],[.0026,.035],[.0036,.32]]){
       for(const edge of [0,1]){
         const px=x+edge*.003+dx,pz=side*(.027+edge*.018);
         verts.push(px,surface(px,pz,.07)+.0003,pz);colors.push(tint,tint*1.06,tint*1.1);
       }
     }
     const k=verts.length/3-6;indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
   const vents=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.39,side:THREE.DoubleSide}));
   vents.name='Feritoie cofano';vents.userData.ownGeometry=vents.userData.ownMaterial=true;root.add(vents);
 }
 // Cast fasteners onto each chassis and align them with the actual bonnet slope.
 if(panels.length){
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pinVertices,3));geo.setIndex(pinTriangles);geo.computeVertexNormals();
   const steel=new THREE.MeshStandardMaterial({color:'#c9d2cd',metalness:.9,roughness:.24});
   for(const side of [-1,1]){
     const x=.084,z=side*.047,y=surface(x,z,.07),pin=new THREE.Mesh(geo,steel);
     pin.name='Chiusura cofano a quarto di giro';pin.position.set(x,y,z);
     pin.rotation.z=Math.atan2(surface(x+.002,z,y)-surface(x-.002,z,y),.004);
     pin.userData.ownMaterial=true;pin.userData.ownGeometry=true;root.add(pin);
   }
 }

 const mainColor=look.decal===7?'#18242c':look.decal===3?'#f4eee1':'#f4e5ca';
 const add=(x,z,width,length,color,lift=0)=>{
   const steps=Math.max(2,Math.ceil(length/.008)),verts=[],indices=[];
   for(let i=0;i<steps;i++){
     const x0=x-length/2+length*i/steps,x1=x-length/2+length*(i+1)/steps;
     const cells=[[x0,z-width/2],[x0,z+width/2],[x1,z-width/2],[x1,z+width/2]];
     const heights=cells.map(([px,pz])=>surfaceHit(px,pz));
     // A Targa's open cockpit must stay open: no floating strip across the seats.
     if(heights.some(y=>y===null))continue;
     const k=verts.length/3;
     cells.forEach(([px,pz],j)=>verts.push(px,heights[j]+lift,pz));
     indices.push(k,k+1,k+2,k+1,k+3,k+2);
   }
   if(!indices.length)return;
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:color??mainColor,roughness:.38,metalness:.15}));
   mesh.name='Livrea proiettata sulla carrozzeria';mesh.userData.surfaceDecal=true;
   mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;root.add(mesh);
 };
 // One projected number panel, including the ink, in a single draw call.
 if(panels.length){
   const vertices=[],colors=[];
   const patch=(x,z,length,width,ink,lift)=>{
     const tint=new THREE.Color(ink);
     for(const [u,v] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
       const px=x+u*length,pz=z+v*width;
       vertices.push(px,surface(px,pz,.071)+lift,pz);colors.push(tint.r,tint.g,tint.b);
     }
   };
   patch(.063,.023,.036,.028,'#eeeae1',.0008);
   patch(.063,.023,.006,.028,'#e35331',.0014);
   const glyphs=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
   const digits=[...(['08','21','32','47','63','76','88','91','99'][car.chassis??0]??'08')].map(n=>glyphs[Number(n)]);
   digits.forEach((glyph,col)=>[...glyph].forEach((pixel,i)=>{
     if(pixel==='1')patch(.073+(4-Math.floor(i/3))*.0044,.026+col*.012+(i%3)*.0033,.0045,.0034,'#12212c',.0018);
   }));
   // Rear scrutineering plate and rain-light optics follow each body's tail profile.
   const tailRay=new THREE.Raycaster(),forward=new THREE.Vector3(1,0,0);
   const tail=new THREE.Box3().setFromObject(root),rearX=tail.min.x-.03;
   const pad=(z,y,width,height,pigment,offset)=>{
     const tint=new THREE.Color(pigment),v=[];
     for(const [u,t] of [[0,0],[1,0],[0,1],[1,1]]){
       const pz=z+width*u,py=y+height*t;
       tailRay.set(new THREE.Vector3(rearX,py,pz),forward);
       const hit=tailRay.intersectObjects(panels,false)[0];
       if(!hit||hit.point.x>-.045)return;
       v.push([hit.point.x-offset,py,pz]);
     }
     for(const i of [0,1,2,1,3,2]){vertices.push(...v[i]);colors.push(tint.r,tint.g,tint.b);}
   };
   pad(-.023,.048,.046,.014,'#1a2026',.0012);
   pad(-.021,.049,.007,.011,'#e3692f',.0017);
   for(const [col,glyph] of digits.entries())for(let i=0;i<glyph.length;i++){
     if(glyph[i]==='1')pad(-.007+col*.012+(2-i%3)*.0028,.050+(4-Math.floor(i/3))*.002,.0029,.0021,'#f5eee2',.0022);
   }
   pad(-.009,.031,.018,.009,'#211719',.0018);
   for(let row=0;row<2;row++)for(let col=0;col<5;col++)
     pad(-.0078+col*.0032,.032+row*.0035,.0024,.0026,row?'#ff7967':'#e33138',.0024);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
   const panel=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,side:THREE.DoubleSide}));
   panel.userData.ownGeometry=panel.userData.ownMaterial=true;root.add(panel);
 }
 if(!look.decal)return;
 if(look.decal>=8){
   const accent=['#a6b1b9','#ed277d','#77d4cd'][look.decal-8];
   for(const x of [-.015,.092]){
     add(x,-.014,.022,.057,accent);add(x,.004,.004,.057,'#25292d');
   }
   for(const side of [-1,1])for(let i=0;i<3;i++)add(-.076+i*.007,side*(.051+i*.004),.017,.004,accent);
 }else if(look.decal===1){for(const z of [-.016,.016]){add(.085,z,.009,.083);add(-.008,z,.009,.075);}}
 else if(look.decal===3){for(const [z,color]of [[-.015,'#3b9e75'],[0,'#eee8d6'],[.015,'#e85b4c']]){add(.085,z,.014,.083,color);add(-.008,z,.014,.075,color);}}
 else if(look.decal===4){for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%2===0)add(.05+i*.013,(j-1)*.014,.014,.013);}
 else if(look.decal===5){add(.085,0,.058,.08);add(-.008,0,.05,.07);}
 else if(look.decal===6){for(let i=0;i<4;i++)add(.05+i*.019,(i%2?.014:-.014),.012,.024);}
 else{add(.085,0,look.decal===7?.063:.02,.083);add(-.008,0,look.decal===7?.063:.02,.075);}
}
export function hiddenStockPart(name,look){
 if(look.wing&&/GT_(wing|rear_wing|rear_spoiler)/.test(name))return true;
 if(look.wheels&&/GT_(tyre|alloy|wheel_spoke|brake_caliper)/.test(name))return true;
 if(look.aero&&/GT_(splitter|side_skirt)/.test(name))return true;
 if(look.exhaust&&/^GT_tailpipe/.test(name))return true;
 if(look.lights>=5&&/^GT_auxiliary/.test(name))return true;
 if(look.decal&&/GT_(roof_stripe|hood_race_stripe|roof_number|factory_livery46)/.test(name))return true;
 return false;
}
