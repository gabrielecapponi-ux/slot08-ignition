import * as THREE from 'three';
import {chipFlight} from '../motion/impact-flight.js';
import {PHYSICS} from '../core/config.js';

// Three small emitters share one texture. Sparks follow the point of impact in world space.
export class ImpactEffects {
  constructor(scene) {
    this.map=new THREE.TextureLoader().load(new URL('../../assets/impact-spark.png',import.meta.url).href);
    this.map.colorSpace=THREE.SRGBColorSpace;
    this.chipShape=new THREE.BoxGeometry(1,1,1);
    this.chipFinish=new THREE.MeshStandardMaterial({roughness:.44,metalness:.32});
    this.chipTransform=new THREE.Object3D();
    this.chipSample={};
    this.chipColor=new THREE.Color();
    this.emitters=Array.from({length:8},()=>{
      const positions=new Float32Array(14*3);
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
      const material=new THREE.PointsMaterial({map:this.map,size:.054,depthWrite:false,
        blending:THREE.AdditiveBlending,transparent:true,toneMapped:false});
      const mesh=new THREE.Points(geometry,material);
      mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
      const tails=new Float32Array(14*6),ribbon=new THREE.BufferGeometry();
      ribbon.setAttribute('position',new THREE.BufferAttribute(tails,3).setUsage(THREE.DynamicDrawUsage));
      const lines=new THREE.LineSegments(ribbon,new THREE.LineBasicMaterial({color:0xffa451,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
      lines.frustumCulled=false;mesh.add(lines);
      const chips=new THREE.InstancedMesh(this.chipShape,this.chipFinish,7);
      chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      chips.frustumCulled=false;chips.visible=false;scene.add(chips);
      return {mesh,positions,tails,lines,chips,crash:null,burst:-1};
    });
  }
  update(cars,enabled) {
    this.emitters.forEach((emitter,index)=>{
      const car=cars[index],crash=enabled&&car?.crash,mesh=emitter.mesh;
      mesh.visible=false;emitter.chips.visible=false;
      if(!crash){
        emitter.crash=null;
        if(!enabled||!car||car.skid<.22||car.state!=='slotted')return;
        const p=car.pose,phase=car.distance*5+index;
        if(Math.floor(phase)%3>(car.skid>.48?1:0))return;
        const t=(phase%1)*.14;
        for(let i=0;i<14;i++){
          const back=.09+t*(.8+(i%5)*.36),spread=Math.sin(i*2.4)*t*.42;
          emitter.positions[i*3]=p.x-p.tx*back+p.nx*spread;
          emitter.positions[i*3+1]=p.z+.083+t*(.5+i%3*.19)-t*t*3;
          emitter.positions[i*3+2]=p.y-p.ty*back+p.ny*spread;
        }
        this.streaks(emitter,p.x-p.tx*.09,p.z+.083,p.y-p.ty*.09);mesh.material.color.setRGB(1,.85,.54);
        mesh.geometry.attributes.position.needsUpdate=true;mesh.material.opacity=.8;mesh.visible=true;return;
      }
      const age=PHYSICS.recoverySeconds-car.recoverIn,burst=crash.contacts||0;
      if(emitter.crash!==crash){
        emitter.crash=crash;emitter.burst=-1;
        emitter.origin={x:crash.x,y:crash.z+.012,z:crash.y,start:age,heading:crash.launchAngle??crash.angle,speed:Math.hypot(crash.vx||0,crash.vy||0)};
        for(let i=0;i<emitter.chips.count;i++){
          this.chipColor.set(i%3===0?'#42464a':i%3===1?'#bcc8c8':car.color||'#d68743');
          emitter.chips.setColorAt(i,this.chipColor);
        }
        emitter.chips.instanceColor.needsUpdate=true;
      }
      this.scatter(emitter,age-emitter.origin.start);
      if(burst!==emitter.burst){
        Object.assign(emitter,{burst,start:age,x:crash.x,y:crash.z+.035,z:crash.y,heading:crash.angle});
      }
      const t=age-emitter.start;
      if(t>.38)return;
      for(let i=0;i<14;i++){
        const angle=emitter.heading+1.5+i*2.39996, speed=.33+(i%5)*.24;
        emitter.positions[i*3]=emitter.x+Math.cos(angle)*t*speed;
        emitter.positions[i*3+1]=emitter.y+Math.max(-.02,(.38+i%4*.19)*t-2.8*t*t);
        emitter.positions[i*3+2]=emitter.z+Math.sin(angle)*t*speed;
      }
      mesh.geometry.attributes.position.needsUpdate=true;
      this.streaks(emitter,emitter.x,emitter.y,emitter.z);
      mesh.material.color.setRGB(1,.94-t*1.4,.77-t*1.8);mesh.material.opacity=(1-t/.38)**1.4;mesh.visible=true;
    });
  }
  scatter(emitter,age){
    if(age<0||age>=.96)return;
    const {origin,chips}=emitter,transform=this.chipTransform;
    const cosine=Math.cos(origin.heading),sine=Math.sin(origin.heading);
    for(let i=0;i<chips.count;i++){
      const p=chipFlight(i,age,origin.speed,this.chipSample);
      transform.position.set(origin.x+cosine*p.x-sine*p.z,origin.y+p.y,origin.z+sine*p.x+cosine*p.z);
      transform.rotation.set(p.rotation*.64,-origin.heading+p.rotation,p.rotation*.32);
      transform.scale.set(.021+i%3*.006,.005,.013+(i%2)*.006).multiplyScalar(p.fade);
      transform.updateMatrix();chips.setMatrixAt(i,transform.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;chips.visible=true;
  }
  streaks(emitter,x,y,z){
    const {positions,tails,lines}=emitter;
    for(let i=0;i<14;i++){
      const a=i*3,k=i*6,length=.25+(i%4)*.058;
      tails[k]=positions[a];tails[k+1]=positions[a+1];tails[k+2]=positions[a+2];
      tails[k+3]=positions[a]+(x-positions[a])*length;
      tails[k+4]=positions[a+1]+(y-positions[a+1])*length;
      tails[k+5]=positions[a+2]+(z-positions[a+2])*length;
    }
    lines.geometry.attributes.position.needsUpdate=true;
  }
  destroy(){for(const {mesh,lines,chips} of this.emitters){chips.removeFromParent();chips.dispose();lines.geometry.dispose();lines.material.dispose();mesh.removeFromParent();mesh.material.dispose();mesh.geometry.dispose();}this.chipShape.dispose();this.chipFinish.dispose();this.map.dispose();}
}
