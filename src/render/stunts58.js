import * as THREE from 'three';
import {createLandscape} from '../track/landscape.js';
import {LOOP_LANE} from '../track/absurd53.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Steelwork that visibly carries every loop and roll: hoops with legs around a
 * roll, a braced tower and an outer spine for a loop. One draw call per part. */
const at=(p,d,h)=>{const roll=p.stuntRoll||0,pitch=p.loopPitch||0,side=d*Math.cos(roll)+h*Math.sin(roll),shift=h*Math.sin(pitch);
 return new THREE.Vector3(p.x+p.nx*side-p.tx*shift,p.z-d*Math.sin(roll)+h*Math.cos(pitch)*Math.cos(roll),p.y+p.ny*side-p.ty*shift);};
const Y=new THREE.Vector3(0,1,0);
/** Distance between the sight line a-b and the bar c-d. */
const u=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3();
export function sightGap61(a,b,c,d){
 u.subVectors(b,a);v.subVectors(d,c);w.subVectors(a,c);
 const A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),den=A*C-B*B,clamp=x=>Math.min(1,Math.max(0,x));
 let s=den>1e-9?clamp((B*E-C*D)/den):0;const t=clamp((B*s+E)/C);s=clamp((B*t-D)/A);
 return {gap:w.addScaledVector(u,s).addScaledVector(v,-t).length(),along:s};
}
export function buildStunts58(track,{steel,lamp,mobile=false}={}){
 const root=new THREE.Group();root.name='Strutture delle acrobazie';
 const zones=track.base?.stunts53??(track.base?.loopZone?[{...track.base.loopZone,kind:'loop',count:Math.round((track.base.loopZone.end-track.base.loopZone.start)/track.base.loopZone.span)}]:[]);
 const field=createLandscape(track),half=track.width/2+.10,beams=[],rings=[],bulbs=[],curves=[];
 const floor=(x,z)=>field.height(x,z);
 const beam=(a,b,r=.022)=>{if(a.distanceTo(b)>.02)beams.push([a,b,r]);};
 // A leg may never land on another piece of road.
 const free=(x,z,top)=>!field.nearby(x,z).some(q=>q.z<top-.2&&Math.abs((x-q.x)*q.nx+(z-q.y)*q.ny)<half+.12&&Math.abs((x-q.x)*q.tx+(z-q.y)*q.ty)<.3);
 const leg=(top,r=.03)=>{const y=floor(top.x,top.z);if(top.y-y>.05&&free(top.x,top.z,top.y))beam(top,new THREE.Vector3(top.x,y,top.z),r);};
 for(const zone of zones){
  if(zone.kind==='roll'){
   const n=Math.max(4,Math.round((zone.end-zone.start)/2.1)),R=half+.16;
   for(let i=1;i<n;i++){
    const p=track.sample(zone.start+(zone.end-zone.start)*i/n);
    if(Math.abs(Math.sin((p.stuntRoll||0)/2))<.12)continue;
    const c=new THREE.Vector3(p.x,p.z,p.y),yaw=-Math.atan2(p.ty,p.tx)+Math.PI/2;
    rings.push([c,yaw,R]);
    for(const side of [-1,1])beam(at(p,side*(half-.06),0),at(p,side*R,0),.018);
    for(const side of [-1,1]){const x=p.x+p.nx*side*R*.72,z=p.y+p.ny*side*R*.72;leg(new THREE.Vector3(x,p.z-R*.69,z),.026);}
    for(const a of [.5,2.64])bulbs.push(new THREE.Vector3(p.x+p.nx*Math.cos(a)*R,p.z+Math.sin(a)*R,p.y+p.ny*Math.cos(a)*R));
   }
  }else if(zone.kind==='loop'){
   for(let k=0;k<zone.count;k++){
    const from=zone.start+zone.span*(k+.24),length=zone.span*.52,spine=[[],[]],n=mobile?26:40;
    for(let i=0;i<=n;i++){const p=track.sample(from+length*i/n);[-1,1].forEach((side,j)=>spine[j].push(at(p,side*half*.62,-.11)));
     if(i%2===0){beam(at(p,-half,-.075),at(p,half,-.075),.016);}
     if(i%4===2)for(const side of [-1,1])bulbs.push(at(p,side*(half+.02),-.02));}
    curves.push(spine);
    // Side towers with braces, tied together above the crown.
    const crown=track.sample(from+length*.5),wide=half+(track.base?.stunts53?LOOP_LANE:.88)/2+.24,top=[];
    for(const side of [-1,1]){
     const head=new THREE.Vector3(crown.x+crown.nx*side*wide,crown.z+.20,crown.y+crown.ny*side*wide);top.push(head);
     for(const reach of [-.78,.78]){
      const foot=new THREE.Vector3(head.x+crown.tx*reach*zone.radius,0,head.z+crown.ty*reach*zone.radius);foot.y=floor(foot.x,foot.z);
      if(free(foot.x,foot.z,crown.z))beam(head,foot,.034);
     }
     for(const u of [.38,.68]){const y=crown.z*(1-u),w=.78*zone.radius*u;beam(new THREE.Vector3(head.x-crown.tx*w,y+.20*(1-u),head.z-crown.ty*w),new THREE.Vector3(head.x+crown.tx*w,y+.20*(1-u),head.z+crown.ty*w),.018);}
     beam(head,at(crown,side*half,-.09),.022);
    }
    beam(top[0],top[1],.030);
   }
  }
 }
 if(!beams.length&&!rings.length)return root;
 const metal=steel??new THREE.MeshStandardMaterial({color:'#7d848a',metalness:.75,roughness:.42}),glow=lamp??new THREE.MeshStandardMaterial({color:'#fff1d0',emissive:'#ffc877',emissiveIntensity:2.6,roughness:.4});
 const dummy=new THREE.Object3D(),dir=new THREE.Vector3();
 const bars=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,mobile?6:8),metal,beams.length);
 beams.forEach(([a,b,r],i)=>{dir.subVectors(b,a);const l=dir.length();dummy.position.addVectors(a,b).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(Y,dir.divideScalar(l));dummy.scale.set(r,l,r);dummy.updateMatrix();bars.setMatrixAt(i,dummy.matrix);});
 // A bar standing between the lens and the car thins to a thread, like a
 // camera operator who steps around a post, and grows back once it is clear.
 const thin=new Float32Array(beams.length).fill(1),kept=bars.instanceMatrix.array.slice();
 root.userData.clearView61=(eye,car,dt)=>{let changed=false;const ease=1-Math.exp(-dt*12);
  for(let i=0;i<beams.length;i++){const [a,b,r]=beams[i];let goal=1;if(eye){const {gap,along}=sightGap61(eye,car,a,b);if(along<.93&&gap<.16+r)goal=.06;}
   if(Math.abs(goal-thin[i])<.004)continue;thin[i]+=(goal-thin[i])*ease;changed=true;
   for(const c of [0,1,2,8,9,10])bars.instanceMatrix.array[i*16+c]=kept[i*16+c]*thin[i];}
  if(changed)bars.instanceMatrix.needsUpdate=true;return changed;};
 bars.name='Travi delle acrobazie';bars.castShadow=bars.receiveShadow=true;root.add(bars);
 if(rings.length){
  const hoops=new THREE.InstancedMesh(new THREE.TorusGeometry(1,.028,6,mobile?28:44),metal,rings.length);
  rings.forEach(([c,yaw,R],i)=>{dummy.position.copy(c);dummy.quaternion.setFromAxisAngle(Y,yaw);dummy.scale.setScalar(R);dummy.updateMatrix();hoops.setMatrixAt(i,dummy.matrix);});
  hoops.name='Cerchi degli avvitamenti';hoops.castShadow=true;hoops.receiveShadow=true;root.add(hoops);
 }
 for(const pair of curves){
  const both=pair.map(line=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),mobile?40:72,.03,6)),tube=new THREE.Mesh(mergeGeometries(both),metal);both.forEach(g=>g.dispose());tube.name='Dorsale dell’anello';tube.castShadow=true;root.add(tube);}
 if(bulbs.length){
  const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,8,6),glow,bulbs.length);dummy.quaternion.identity();dummy.scale.setScalar(1);
  bulbs.forEach((p,i)=>{dummy.position.copy(p);dummy.updateMatrix();lamps.setMatrixAt(i,dummy.matrix);});lamps.name='Luci delle acrobazie';root.add(lamps);
 }
 return root;
}
