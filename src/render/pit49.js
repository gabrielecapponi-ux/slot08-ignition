import {realPit} from './real55.js';
import * as THREE from 'three';
import {pitPose49} from '../track/pit-lane49.js';

/** Static service roads, built once per circuit. Three draws, no animation pool. */
// Faded service paint for the filmed worlds, toy colours elsewhere.
const FILM={'#ddf17b':'#8f8a78','#c6f568':'#7d807c','#ffb04e':'#7a4320','#f5f1dc':'#a39e90','#f2edcc':'#969080','#a4aeb7':'#77736c','#29323c':'#2c2b29'};
export function buildPit49(track,film=false){
 const root=new THREE.Group();root.name='Box riparazioni · 5 secondi';
 const spec=track.pitLane;if(!spec)return root;
 const deck=[],guide=[],trim=[],colors=[];
 const point=(p,offset,height)=>[p.x-p.ty*offset,p.z+height,p.y+p.tx*offset];
 const quad=(dst,a,b,c,d)=>dst.push(...a,...b,...c,...a,...c,...d);
 const addColor=(count,color)=>{const c=new THREE.Color(film?FILM[color]??color:color);for(let n=0;n<count;n++)colors.push(c.r,c.g,c.b);};
 const sides=track.laneCount===4?[-1,1]:[-1];
 for(const side of sides){
  const lane=side===1?3:0,path={entryDistance:spec.entry,stallDistance:spec.stall,exitDistance:spec.exit,fromLane:lane,exitLane:lane,offset:Math.abs(spec.offset)*side};
  // The service road stops at the kerb: only its slot runs on into the lane, so
  // no slab with a square end lies across the racing surface.
  const kerb=(p,s,offset,height)=>{
   const v=point(p,offset,height),c=track.pose(s,lane),middle=track.laneOffset(lane);
   const across=((v[0]-c.x)*c.nx+(v[2]-c.y)*c.ny+middle)*side,short=track.width/2-across;
   if(short>0){v[0]+=c.nx*short*side;v[2]+=c.ny*short*side;}
   return v;
  };
  const ribbon=(dst,offset,width,height,stop=false)=>{
   const at=stop?kerb:(p,s,o,h)=>point(p,o,h);
   let previous=pitPose49(track,spec.entry,path),from=spec.entry;
   for(let i=1;i<=48;i++){
    const to=spec.entry+(spec.exit-spec.entry)*i/48,current=pitPose49(track,to,path);
    quad(dst,at(previous,from,offset-width/2,height),at(previous,from,offset+width/2,height),at(current,to,offset+width/2,height),at(current,to,offset-width/2,height));previous=current;from=to;
   }
  };
  ribbon(deck,0,spec.width,.0768,true);ribbon(guide,0,.013,.0783);
  for(const sign of [-1,1]){
   ribbon(trim,sign*(spec.width/2-.022),.015,.079,true);addColor(48*6,'#ddf17b');
   ribbon(trim,sign*.013,.008,.0786);addColor(48*6,'#a4aeb7');
  }
  const pose=pitPose49(track,spec.stall,path),normal=new THREE.Vector3(-pose.ty,0,pose.tx),forward=new THREE.Vector3(pose.tx,0,pose.ty);
  const box=(along,across,height,sx,sy,sz,color)=>{
   const g=new THREE.BoxGeometry(sx,sy,sz).toNonIndexed(),p=g.getAttribute('position');
   for(let i=0;i<p.count;i++){
    const x=along+p.getX(i),y=height+p.getY(i),z=across+p.getZ(i);
    trim.push(pose.x+forward.x*x+normal.x*z,pose.z+y,pose.y+forward.z*x+normal.z*z);
   }
   addColor(p.count,color);g.dispose();
  };
  // Open work bay: no roof can hide the car or the chase camera.
  for(let i=0;i<=(spec.bays??8);i++){
   const p=pitPose49(track,spec.entry+.8+i*(spec.baySpacing??.4),path),a=point(p,-.16,.080),b=point(p,.16,.080);
   const d=[a[0]+p.tx*.015,a[1],a[2]+p.ty*.015],c=[b[0]+p.tx*.015,b[1],b[2]+p.ty*.015];
   quad(trim,a,b,c,d);addColor(6,'#f2edcc');
  }
  box(0,side*(spec.width/2+.065),.16,.45,.16,.12,'#29323c');
  box(0,side*(spec.width/2+.067),.247,.43,.015,.13,'#c6f568');
  for(const along of [-.52,.52]){box(along,side*(spec.width/2+.035),.19,.045,.22,.045,'#ffb04e');box(along,side*(spec.width/2+.035),.27,.05,.035,.05,'#f5f1dc');}
 }
 const mesh=(positions,material,color=null)=>{
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  if(color)geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();const m=new THREE.Mesh(geometry,material);m.receiveShadow=true;root.add(m);
 };
 const lane=new THREE.MeshStandardMaterial({color:film?'#34322f':'#3c4651',roughness:film?.92:.72,metalness:.04,side:THREE.DoubleSide});mesh(deck,film?realPit(lane):lane);
 mesh(guide,new THREE.MeshStandardMaterial({color:'#070d12',roughness:.82,side:THREE.DoubleSide}));
 mesh(trim,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.53,metalness:.12,side:THREE.DoubleSide}),colors);
 root.userData.pit49={draws:3,sides:sides.length};
 return root;
}
