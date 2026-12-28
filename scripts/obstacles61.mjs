import {addPlaygroundLandmarks} from '../src/render/playground-landmarks.js';
/** Convex areas closed to walking animals; the test measures against the same. */
export async function obstacles61(track,{pack,assembleWorldDetail51,createLandscape,stackSites61,THREE}){
 const polys=[],e=track.extraWidth??0,half=(track.width??.7)/2+e+.42,marine=track.theme==='underwater',n=Math.ceil(track.length/.3);
 const box=(x,y,w,d,a=0)=>{const c=Math.cos(a),s=Math.sin(a);polys.push([[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([u,v])=>{const p=u*w/2,q=v*d/2;return[x+p*c+q*s,y-p*s+q*c];}));};
 for(let i=0;i<n;i++){const p=track.sample(i*track.length/n),wide=p.fork?.offset>.001?half+Math.abs(p.fork.offset)+.2:half;box(p.x,p.y,track.length/n+.12,wide*2,-Math.atan2(p.ty,p.tx));}
 if(track.pitLane){const l=track.pitLane;for(let s=l.entry-.5;s<l.exit+.5;s+=.4){const p=track.sample(s);box(p.x,p.y,.7,(half+Math.abs(l.offset)+(l.width??.42)+.3)*2,-Math.atan2(p.ty,p.tx));}}
 for(const tier of['','-mobile']){
  const filmed=['playroom','garden'].includes(track.theme),world=assembleWorldDetail51(track,await pack((filmed?'worlds56/':'worlds59/')+track.theme+tier+'.glb.gz'),{compact:!!tier});
  for(const p of world.placements)if(p.grounded)polys.push(Array.from({length:10},(_,i)=>[p.x+Math.cos(i*Math.PI/5)*p.footprint*1.05,p.y+Math.sin(i*Math.PI/5)*p.footprint*1.05]).flat());
  for(const s of stackSites61(track,createLandscape(track),undefined,world.placements))box(s.x,s.y,.9,.9);world.destroy();
 }
 if(marine){const b=track.bounds,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,r=Math.hypot((b.maxX-b.minX)/2,(b.maxY-b.minY)/2)+2.75;polys.push(Array.from({length:40},(_,i)=>[cx+Math.cos(i*Math.PI/20)*r,cy+Math.sin(i*Math.PI/20)*r]).flat());return polys;}
 if(track.theme==='seaside'){const b=track.bounds,shore=(track.shorelineY??b.maxY+16)-3.6;polys.push([b.minX-20,shore,b.maxX+20,shore,b.maxX+20,shore+60,b.minX-20,shore+60]);}
 // Built landmarks: cells of 25 cm that contain anything between 4 and 60 cm.
 const root=new THREE.Group();addPlaygroundLandmarks(track,root,{detailed:true});root.updateMatrixWorld(true);const cells=new Set(),v=[0,1,2].map(()=>new THREE.Vector3()),m=new THREE.Matrix4(),q=new THREE.Vector3(),size=.25;
 root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,ix=g.index,count=ix?ix.count:p.count;for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){m.copy(o.matrixWorld);if(o.isInstancedMesh){const i=new THREE.Matrix4();o.getMatrixAt(k,i);m.multiply(i);}
  for(let i=0;i<count;i+=3){for(let c=0;c<3;c++)v[c].fromBufferAttribute(p,ix?ix.getX(i+c):i+c).applyMatrix4(m);if(Math.min(v[0].y,v[1].y,v[2].y)>.6||Math.max(v[0].y,v[1].y,v[2].y)<.04)continue;
   const long=Math.max(v[0].distanceTo(v[1]),v[1].distanceTo(v[2]),v[2].distanceTo(v[0])),steps=Math.min(200,Math.max(1,Math.ceil(long/.15)));
   for(let a=0;a<=steps;a++)for(let b=0;b<=steps-a;b++){q.copy(v[0]).multiplyScalar(a/steps).addScaledVector(v[1],b/steps).addScaledVector(v[2],1-(a+b)/steps);if(q.y>.04&&q.y<.6)cells.add(Math.floor(q.x/size)+','+Math.floor(q.z/size));}}}});
 for(const c of cells){const[x,y]=c.split(',').map(Number);box((x+.5)*size,(y+.5)*size,size,size);}
 return polys;
}
