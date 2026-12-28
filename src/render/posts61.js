import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const paint=(g,colour)=>{const c=new THREE.Color(colour),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k);return g.index?g.toNonIndexed():g;};
/** One height of the post: an oval tube, slightly narrower towards the top. */
function sleeve(a,b,grow=0,cap=false){
 const r=y=>.0165-.004*(y+.15)/.30+grow,g=new THREE.CylinderGeometry(r(b),r(a),b-a,16,1,!cap);g.scale(1,1,.66);g.translate(0,(a+b)/2,0);return g;
}
/** The roadside delineator every driver knows: white plastic, a slanted black
 * band, an amber reflector towards each direction and a foot in the ground. */
export function delineator61(){
 const parts=[paint(sleeve(-.15,.055),'#d9d8d2'),paint(sleeve(.055,.108,.0006),'#17181a'),paint(sleeve(.108,.138),'#d9d8d2')];
 const crown=new THREE.SphereGeometry(.0127,16,6,0,Math.PI*2,0,Math.PI/2);crown.scale(1,.7,.66);crown.translate(0,.138,0);parts.push(paint(crown,'#d9d8d2'));
 const foot=new THREE.CylinderGeometry(.026,.034,.016,16);foot.translate(0,-.142,0);parts.push(paint(foot,'#26272a'));
 for(const side of [-1,1]){const eye=new THREE.CylinderGeometry(.0052,.0052,.003,12);eye.rotateX(Math.PI/2);eye.scale(1,2.6,1);eye.translate(0,.081,side*.0105);parts.push(paint(eye,'#ff8a1f'));}
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
export const postMaterial61=()=>new THREE.MeshStandardMaterial({name:'Delineatore 61',vertexColors:true,roughness:.48,metalness:.02});

function face(text){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=128;c.height=192;const x=c.getContext('2d');if(!x?.save)return null;
 x.fillStyle='#ecebe4';x.fillRect(0,0,128,192);x.fillStyle='#c8231c';for(let i=0;i<(text==='100'?2:1);i++){x.save();x.translate(64,150-i*34);x.rotate(-.42);x.fillRect(-100,-9,200,18);x.restore();}
 x.fillStyle='#ecebe4';x.fillRect(0,0,128,92);x.fillStyle='#15161a';x.font='900 60px sans-serif';x.textAlign='center';x.fillText(text,64,72,112);x.strokeStyle='#15161a';x.lineWidth=7;x.strokeRect(5,5,118,182);
 // Dust and stone chips: nothing beside a road stays clean.
 for(let i=0;i<240;i++){x.fillStyle=i%3?'#6f665522':'#2b282333';const s=1+(i*7%5);x.fillRect(i*53%128,i*97%192,s,s);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
/** Countdown boards before a bend, drawn once per distance. */
export function brakeBoards61(places){
 const root=new THREE.Group(),o=new THREE.Object3D();root.name='Tabelle di frenata 61';if(!places.length)return root;
 const metal=new THREE.MeshStandardMaterial({color:'#8a8d8f',metalness:.7,roughness:.42});
 const post=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0065,.0065,.26,10),metal,places.length),back=new THREE.InstancedMesh(new THREE.BoxGeometry(.006,.150,.100),metal,places.length);
 places.forEach((p,i)=>{o.rotation.set(0,p.yaw,0);o.scale.setScalar(1);o.position.set(p.x,p.y+.02,p.z);o.updateMatrix();post.setMatrixAt(i,o.matrix);o.position.y=p.y+.125;o.translateX(-.011);o.updateMatrix();back.setMatrixAt(i,o.matrix);});
 post.castShadow=back.castShadow=true;root.add(post,back);
 for(const label of ['50','100']){
  const chosen=places.filter(p=>p.label===label);if(!chosen.length)continue;const map=face(label);
  const g=new THREE.PlaneGeometry(.096,.146);g.rotateY(-Math.PI/2);
  const mesh=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({map,color:map?'#ffffff':'#ecebe4',roughness:.5}),chosen.length);
  chosen.forEach((p,i)=>{o.rotation.set(0,p.yaw,0);o.position.set(p.x,p.y+.125,p.z);o.translateX(-.0146);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.name='Frenata a '+label;mesh.userData.ownTexture=!!map;root.add(mesh);
 }
 return root;
}
/** A jump must announce itself: arrows painted on the run-up and a striped
 * steel lip on both edges of the gap. Paint only, laid over the real road. */
export function jumpMarks61(track,{top=.0772}={}){
 const root=new THREE.Group(),jump=track.jump;root.name='Segnaletica del salto 61';if(!jump)return root;
 const verts=[],ink=[],yellow=new THREE.Color('#f2b51d'),black=new THREE.Color('#141414'),white=new THREE.Color('#e9e6dc'),half=track.width/2-.03;
 const point=(s,d,h)=>{const p=track.sample(s),roll=p.bank||0;return [p.x+p.nx*d,p.z+top+h-d*Math.sin(roll),p.y+p.ny*d];};
 const quad=(a,b,c,d,colour)=>{verts.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)ink.push(colour.r,colour.g,colour.b);};
 const strip=(from,to,skew)=>{const n=Math.max(8,Math.round(half*2/.075));for(let i=0;i<n;i++){const a=-half+2*half*i/n,b=-half+2*half*(i+1)/n,shift=x=>Math.max(-half,Math.min(half,x+skew));quad(point(from,a,.0016),point(to,shift(a),.0016),point(to,shift(b),.0016),point(from,b,.0016),i%2?black:yellow);}};
 const landing=jump.start+jump.length;strip(jump.start-.11,jump.start-.006,.05);strip(landing+.006,landing+.09,-.05);
 // Between two slots, three chevrons that point at the edge.
 const lanes=track.lanes.map(l=>{const p=track.sample(jump.start-1),q=track.pose(jump.start-1,l);return (q.x-p.x)*p.nx+(q.y-p.y)*p.ny;}).sort((a,b)=>a-b),gaps=lanes.slice(1).map((d,i)=>(d+lanes[i])/2),w=Math.min(.062,(lanes[1]-lanes[0])*.32);
 for(const d of gaps)for(const [k,s] of [.42,.72,1.02].entries()){const at=jump.start-s,tint=white.clone().multiplyScalar(.95-.12*k);
  for(const side of [-1,1])quad(point(at,d,.0014),point(at-.045,d,.0014),point(at-.125,d+side*w,.0014),point(at-.08,d+side*w,.0014),tint);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(ink,3));g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.receiveShadow=true;mesh.name='Frecce e bordo del salto';root.add(mesh);
 return root;
}
