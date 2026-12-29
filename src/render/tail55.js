import * as THREE from 'three';

// Three bodies left the mould with a blank tail. This one is laid on their own
// rear triangles: boot line, mesh grille, vents and diffuser, plus real lamps.
const W=1024,H=512,maps={};
const LAMPS=[[-.77,.60,.060],[-.52,.60,.052],[.52,.60,.052],[.77,.60,.060]];
function paint(){
 if(maps.color)return maps;
 const make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return [c,c.getContext('2d')];};
 const [c,x]=make(),[h,y]=make(),at=(u,v)=>[(u*.5+.5)*W,(1-v)*H];
 y.fillStyle='#808080';y.fillRect(0,0,W,H);
 const both=f=>{f(x,false);f(y,true);};
 const band=(ctx,half,top,low,sag)=>{ctx.beginPath();const [a,b]=at(-half,top),[d,e]=at(half,low);ctx.moveTo(a+26,b);ctx.quadraticCurveTo(W/2,b+sag,d-26,b);ctx.lineTo(d,(b+e)/2);ctx.lineTo(d-34,e);ctx.quadraticCurveTo(W/2,e+sag,a+34,e);ctx.lineTo(a,(b+e)/2);ctx.closePath();};
 // Grille recess with real hexagonal mesh, framed by a rolled lip.
 both((q,relief)=>{q.save();band(q,.92,.73,.47,10);q.fillStyle=relief?'#303030':'#0b0b0c';q.fill();q.clip();
  q.lineWidth=2.6;q.strokeStyle=relief?'#767676':'#2f3033';for(let j=-1;j<16;j++)for(let i=-1;i<62;i++){const px=i*18+(j%2)*9,py=120+j*10;q.beginPath();q.moveTo(px,py);q.lineTo(px+9,py+5);q.lineTo(px+9,py+10);q.stroke();q.beginPath();q.moveTo(px+9,py+5);q.lineTo(px+18,py);q.stroke();}
  q.restore();band(q,.92,.73,.47,10);q.lineWidth=relief?9:5;q.strokeStyle=relief?'#c4c4c4':'#17181a';q.stroke();});
 // Boot shut line, bumper joint, side vents.
 both((q,relief)=>{q.strokeStyle=relief?'#2a2a2a':'rgba(6,6,7,.94)';q.lineWidth=relief?7:4;q.lineJoin='round';
  q.beginPath();let p=at(-.66,1.0);q.moveTo(...p);p=at(-.60,.80);q.lineTo(...p);p=at(.60,.80);q.lineTo(...p);p=at(.66,1.0);q.lineTo(...p);q.stroke();
  q.beginPath();p=at(-1,.40);q.moveTo(...p);q.lineTo(...at(-.42,.40));q.lineTo(...at(-.37,.34));q.stroke();q.beginPath();q.moveTo(...at(1,.40));q.lineTo(...at(.42,.40));q.lineTo(...at(.37,.34));q.stroke();
  for(const s of [-1,1])for(let i=0;i<3;i++){q.beginPath();q.moveTo(...at(s*.86,.34-i*.045));q.lineTo(...at(s*.64,.33-i*.045));q.lineWidth=relief?9:8;q.stroke();}});
 // Recessed plate well.
 both((q,relief)=>{const [a,b]=at(-.30,.385),[d,e]=at(.30,.185);q.fillStyle=relief?'#4a4a4a':'rgba(12,12,13,.96)';q.beginPath();q.roundRect(a,b,d-a,e-b,14);q.fill();q.lineWidth=5;q.strokeStyle=relief?'#b8b8b8':'#1d1e20';q.stroke();});
 // Diffuser with upright fins.
 both((q,relief)=>{const [,b]=at(0,.15);q.fillStyle=relief?'#404040':'#101112';q.beginPath();q.moveTo(...at(-.70,0));q.lineTo(...at(-.58,.15));q.lineTo(...at(.58,.15));q.lineTo(...at(.70,0));q.fill();
  for(let i=-4;i<5;i++){const [a]=at(i*.125,0);q.fillStyle=relief?'#e0e0e0':'#26282a';q.fillRect(a-4,b+6,8,H-b);}});
 // Script badge between the lamps and the boot line.
 x.fillStyle='#c9ccd0';x.font='italic bold 34px Georgia,serif';x.textAlign='center';x.fillText('slot otto',W/2,at(0,.745)[1]);
 const src=y.getImageData(0,0,W,H).data,n=y.createImageData(W,H),g=(i,j)=>src[(Math.min(H-1,Math.max(0,j))*W+Math.min(W-1,Math.max(0,i)))*4]/255;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const dx=(g(i-1,j)-g(i+1,j))*2.2,dy=(g(i,j+1)-g(i,j-1))*2.2,l=Math.hypot(dx,dy,1),k=(j*W+i)*4;n.data[k]=(dx/l*.5+.5)*255;n.data[k+1]=(dy/l*.5+.5)*255;n.data[k+2]=(1/l*.5+.5)*255;n.data[k+3]=255;}
 y.putImageData(n,0,0);
 maps.color=new THREE.CanvasTexture(c);maps.color.colorSpace=THREE.SRGBColorSpace;maps.color.anisotropy=8;maps.normal=new THREE.CanvasTexture(h);maps.normal.anisotropy=8;return maps;
}
// Moulded rings, a dark reflector edge and one bulb behind the middle.
let lens=null;
function lensTexture(){
 if(lens)return lens;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#200';x.fillRect(0,0,128,128);
 for(let r=60;r>2;r-=4){x.beginPath();x.arc(64,64,r,0,7);const k=r<18?235:r>50?52:r%8?84:128;x.fillStyle='rgb('+k+','+Math.round(k*(r<18?.55:.22))+','+Math.round(k*(r<18?.35:.16))+')';x.fill();}
 lens=new THREE.CanvasTexture(c);lens.colorSpace=THREE.SRGBColorSpace;return lens;
}
const cache=new WeakMap();
export function tailGeometry(source){
 if(cache.has(source))return cache.get(source);
 source.updateMatrixWorld(true);const box=new THREE.Box3(),body=[];
 source.traverse(o=>{if(!o.isMesh)return;if(/^GT_tail_signature/.test(o.name))box.expandByObject(o);if(/^GT_body/i.test(o.name)&&/^MAT_(lime_enamel|carbon)/.test(o.material.name))body.push(o);});
 if(box.isEmpty()||!body.length){cache.set(source,null);return null;}
 const top=box.min.y+.0015,low=.010,half=.0745,pos=[],norm=[],uv=[],wear=[];
 for(const mesh of body){const g=mesh.geometry,a=g.attributes.position,n=g.attributes.normal,w=g.attributes.wear,ix=g.index,count=ix?.count??a.count;
  for(let i=0;i<count;i+=3){
   const t=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);
   if(t.some(k=>a.getX(k)>-.085)||t.reduce((s,k)=>s+n.getX(k),0)>-1.05||t.every(k=>a.getY(k)>top)||t.every(k=>a.getY(k)<low))continue;
   for(const k of t){pos.push(a.getX(k)+n.getX(k)*.00022,a.getY(k)+n.getY(k)*.00022,a.getZ(k)+n.getZ(k)*.00022);norm.push(n.getX(k),n.getY(k),n.getZ(k));uv.push(a.getZ(k)/half*.5+.5,(a.getY(k)-low)/(top-low));if(w)wear.push(w.getX(k)*255*.7,0,0,0);else wear.push(0,0,0,0);}
  }}
 if(!pos.length){cache.set(source,null);return null;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('wear',new THREE.BufferAttribute(new Uint8Array(wear),4,true));
 const lamps=[];for(const [u,v,r] of LAMPS){const y=low+v*(top-low),z=u*half;let best=null;for(let i=0;i<pos.length;i+=3){const d=Math.hypot(pos[i+1]-y,pos[i+2]-z);if(!best||d<best.d)best={d,i};}const i=best.i;lamps.push({x:pos[i],y,z,r:r*half*1.55,n:new THREE.Vector3(norm[i],norm[i+1],norm[i+2])});}
 const result={geometry:g,lamps};cache.set(source,result);return result;
}
/** Only bodies without a sculpted tail receive it. */
export const BLANK_TAILS=Object.freeze([0,1,5]);
export function addTail(root,source,car){
 if(typeof document==='undefined'||!BLANK_TAILS.includes(car.chassis??0)||source.getObjectByName('GT_shell63'))return null;
 const tail=tailGeometry(source);if(!tail)return null;const {color,normal}=paint(),group=new THREE.Group();group.name='Coda 55';
 const own=(mesh,name)=>{mesh.name=name;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;mesh.castShadow=false;group.add(mesh);return mesh;};
 const skin=own(new THREE.Mesh(tail.geometry.clone(),new THREE.MeshStandardMaterial({name:'MAT_tail55',map:color,normalMap:normal,normalScale:new THREE.Vector2(1.1,1.1),roughness:.52,metalness:.15,transparent:true,alphaTest:.25,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false})),'Pannello posteriore');skin.userData.surfaceDecal=true;skin.renderOrder=1;
 const glass=new THREE.MeshPhysicalMaterial({name:'Vetro fanale 55',color:'#5a0806',map:lensTexture(),emissive:'#ff2410',emissiveMap:lensTexture(),emissiveIntensity:.95,roughness:.10,clearcoat:1,clearcoatRoughness:.03}),steel=new THREE.MeshStandardMaterial({name:'Cornice fanale 55',color:'#8d9094',metalness:.95,roughness:.28});
 const back=new THREE.Vector3(0,0,1);
 for(const l of tail.lamps){
  const holder=new THREE.Group();holder.position.set(l.x,l.y,l.z);holder.quaternion.setFromUnitVectors(back,l.n.clone().lerp(new THREE.Vector3(-1,0,0),.6).normalize());group.add(holder);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(l.r,18,8,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.34),glass),ring=new THREE.Mesh(new THREE.TorusGeometry(l.r*1.05,l.r*.13,7,22),steel);
  {const a=bulb.geometry.attributes.position,t=bulb.geometry.attributes.uv;for(let i=0;i<a.count;i++)t.setXY(i,a.getX(i)/l.r*.47+.5,a.getY(i)/l.r*.47+.5);holder.translateZ(l.r*.10);}
  for(const m of [bulb,ring]){m.userData.ownGeometry=m.userData.ownMaterial=true;m.name=m===bulb?'Fanale tondo':'Cornice fanale';holder.add(m);}
 }
 root.add(group);return group;
}
