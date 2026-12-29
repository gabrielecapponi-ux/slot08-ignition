import * as THREE from 'three';

/* Signs of the forks with a price: what the road asks, before it asks it, and an
 * arrow board standing where the two branches part. Data only from the track:
 * detour63, fork, monorail63. A few hundred triangles, two textures. */
const GOOD='#49e08a',LONG='#ff8a3c',INK='#101a24',PAPER='#f4f7f2';
function canvasTexture(w,h,draw){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');if(!c?.fillText)return null;
 draw(c,w,h);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const arrow=(c,x,y,dir,size,color)=>{c.strokeStyle=color;c.lineWidth=size*.24;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(x-dir*size*.5,y);c.lineTo(x+dir*size*.5,y);c.moveTo(x+dir*size*.12,y-size*.38);c.lineTo(x+dir*size*.5,y);c.lineTo(x+dir*size*.12,y+size*.38);c.stroke();};
/** Speed in a ring when speed decides, a fork when the slot decides. */
function board(d){return canvasTexture(512,512,(c,w,h)=>{
 const short=d.pair?1:-1;c.fillStyle=INK;c.fillRect(0,0,w,h);c.fillStyle=PAPER;c.fillRect(14,14,w-28,h-28);c.textAlign='center';c.textBaseline='middle';
 if(d.speed){
  c.fillStyle='#fff';c.strokeStyle='#e3262f';c.lineWidth=34;c.beginPath();c.arc(w/2,196,140,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle=INK;c.font='bold 132px Arial';c.fillText(String(d.kmh),w/2,204);
 }else{
  c.lineCap='round';c.lineWidth=30;c.strokeStyle=INK;c.beginPath();c.moveTo(w/2,330);c.lineTo(w/2,250);c.stroke();
  c.strokeStyle='#1b9a57';c.beginPath();c.moveTo(w/2,250);c.quadraticCurveTo(w/2+short*30,180,w/2+short*60,60);c.stroke();
  c.strokeStyle=LONG;c.beginPath();c.moveTo(w/2,250);c.bezierCurveTo(w/2-short*60,230,w/2-short*230,170,w/2-short*120,60);c.stroke();
 }
 c.fillStyle='#1b9a57';c.fillRect(14,370,w-28,h-384);c.fillStyle='#fff';c.font='bold 64px Arial';c.fillText('CORTA',w/2-short*70,h-70);arrow(c,w/2+short*150,h-70,short,96,'#fff');
});}
const tip=d=>canvasTexture(512,256,(c,w,h)=>{
 const short=d.pair?1:-1;c.fillStyle=INK;c.fillRect(0,0,w,h);const x=side=>w/2+side*128;
 arrow(c,x(short),92,short,130,GOOD);arrow(c,x(-short),92,-short,130,LONG);c.textAlign='center';c.textBaseline='middle';c.font='bold 48px Arial';
 c.fillStyle=GOOD;c.fillText('CORTA',x(short),206);c.fillStyle=LONG;c.fillText('+'+d.metres+' M',x(-short),206);
});
/** Where the two signs of a fork stand, as metres of the lap. */
export function signSpots63(track){const d=track.detour63,L=track.length;return d?[d.speed?9:7,.6].map(m=>((d.gate-m)%L+L)%L):[];}
/** The stretch in which a roadside post would stand between the driver and a sign. */
export const signView63=(track,s)=>signSpots63(track).some(q=>((q-s)%track.length+track.length)%track.length<3.4);
export function buildDetour63(track){
 const group=new THREE.Group();group.name='Bivio 63';const d=track.detour63,f=track.fork;if(!d||!f)return group;
 const half=.35+(track.extraWidth??0),steel=new THREE.MeshStandardMaterial({name:'Palo bivio 63',color:'#5d6a74',roughness:.55,metalness:.6});
 const face=(name,map)=>{const m=new THREE.MeshStandardMaterial({name,color:map?'#ffffff':PAPER,map,roughness:.5,emissive:map?'#ffffff':'#000000',emissiveMap:map,emissiveIntensity:.22});if(map)m.addEventListener('dispose',()=>map.dispose());return m;};
 const plate=face('Cartello bivio 63',board(d)),fork=face('Freccia bivio 63',tip(d));
 // A post needs free ground: no other stretch of road, no pit lane, no roof.
 const free=(x,y,z,s)=>{for(let q=0;q<track.length;q+=.4){const away=Math.abs(((q-s)%track.length+track.length*1.5)%track.length-track.length/2);if(away<2.5)continue;const p=track.sample(q);if(Math.abs(p.z-z)<1.1&&Math.hypot(p.x-x,p.y-y)<half+.30)return false;}return true;};
 const stand=(p,offset,width,height,rise,material,name)=>{
  const x=p.x+p.nx*offset,y=p.y+p.ny*offset,panel=new THREE.Mesh(new THREE.PlaneGeometry(width,height).rotateY(-Math.PI/2).translate(-.008,0,0),material),back=new THREE.Mesh(new THREE.BoxGeometry(.012,height+.02,width+.02),steel),pole=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,rise,8),steel);
  back.name=name;back.position.set(x,p.z+rise+height*.5-.04,y);back.rotation.y=-Math.atan2(p.ty,p.tx);back.add(panel);pole.position.set(x+p.tx*.015,p.z+rise*.5,y+p.ty*.015);back.castShadow=pole.castShadow=true;group.add(back,pole);
 };
 for(const s of signSpots63(track)){
  const p=track.sample(s),metres=((d.gate-s)%track.length+track.length)%track.length;if(p.tunnel||p.airGap||p.stuntRoll||p.loopMetric)continue;
  // Same side as the short way, so the sign itself already points there.
  for(const side of d.pair?[1,-1]:[-1,1]){const offset=side*(half*(p.route?.roadScale??1)+(p.pitOpening&&side>0?1.4:.42));if(!free(p.x+p.nx*offset,p.y+p.ny*offset,p.z,s))continue;stand(p,offset,.40,.40,.34,plate,metres>2?'Preavviso bivio 63':'Scambio 63');break;}
 }
 // Between the branches, as soon as there is ground for it.
 let at=null;for(let s=f.start;s<f.start+f.length*.5&&at===null;s+=.05)if((track.sample(s).fork?.offset??0)>1.05)at=s;
 if(at!==null)stand(track.sample(at),0,.46,.23,.16,fork,'Punta bivio 63');
 group.userData.ownTexture=true;return group;
}
