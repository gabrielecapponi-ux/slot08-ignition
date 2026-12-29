import {satin63} from '../game/paints63.js';
import * as THREE from 'three';
import {impactContact,debrisOrigin,fragmentFlight} from './impact-response.js';
import {PHYSICS} from '../core/config.js';

// Contact sparks share one preloaded texture; debris stays in world space.
const SPARKS = 10, SPARK_LIFE = .26;
export class ImpactEffects {
  constructor(scene) {
    this.map=new THREE.TextureLoader().load(new URL('../../assets/impact-spark.png',import.meta.url).href);
    this.map.colorSpace=THREE.SRGBColorSpace;
    this.chipShape=new THREE.TetrahedronGeometry(1,0);
    this.chipFinish=new THREE.MeshStandardMaterial({roughness:.68,metalness:.06});
    this.chipTransform=new THREE.Object3D();
    this.chipSample={};
    this.chipColor=new THREE.Color();
    this.emitters=Array.from({length:8},()=>{
      const positions=new Float32Array(SPARKS*3);
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
      const material=new THREE.PointsMaterial({map:this.map,size:.021,depthWrite:false,
        blending:THREE.AdditiveBlending,transparent:true,toneMapped:false});
      const mesh=new THREE.Points(geometry,material);
      mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
      const tails=new Float32Array(SPARKS*6),ribbon=new THREE.BufferGeometry();
      ribbon.setAttribute('position',new THREE.BufferAttribute(tails,3).setUsage(THREE.DynamicDrawUsage));
      const lines=new THREE.LineSegments(ribbon,new THREE.LineBasicMaterial({color:0xffa451,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending}));
      lines.frustumCulled=false;mesh.add(lines);
      const chips=new THREE.InstancedMesh(this.chipShape,this.chipFinish,7);
      chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      chips.frustumCulled=false;chips.visible=false;scene.add(chips);
      // Compile/upload the instance-color variant before the first incident.
      for(let i=0;i<chips.count;i++)chips.setColorAt(i,this.chipColor.set('#ffffff'));
      chips.instanceColor.setUsage(THREE.DynamicDrawUsage);
      return {mesh,positions,tails,lines,chips,crash:null,burst:0,origin:null,sparkStart:-Infinity,strength:0};
    });
  }
  update(cars,enabled) {
    this.emitters.forEach((emitter,index)=>{
      const car=cars[index],crash=car?.crash,mesh=emitter.mesh;
      const age=PHYSICS.recoverySeconds-(car?.recoverIn??PHYSICS.recoverySeconds);
      if(enabled&&crash&&emitter.crash===crash&&emitter.lastAge===age&&emitter.burst===(crash.contacts||0))return;
      mesh.visible=false;emitter.chips.visible=false;
      if(!enabled){emitter.crash=crash??null;emitter.burst=crash?.contacts||0;emitter.origin=null;emitter.sparkStart=-Infinity;emitter.lastAge=NaN;return;}
      // Sliding rubber emits smoke. Metal sparks belong to physical impacts.
      if(!crash){emitter.crash=null;return;}
      emitter.lastAge=age;
      if(emitter.crash!==crash){emitter.crash=crash;emitter.burst=0;emitter.origin=null;emitter.sparkStart=-Infinity;}
      const contact=impactContact(car,emitter.burst);
      if(contact){
        emitter.burst=contact.serial;
        if(!emitter.origin&&contact.fragments){
          emitter.origin=debrisOrigin(contact,crash,age,satin63(car.color));
          for(let i=0;i<emitter.chips.count;i++){
            this.chipColor.set(emitter.origin.rubber||i%3===0?'#303438':i%3===1?'#777b7b':satin63(car.color||'#d68743'));
            emitter.chips.setColorAt(i,this.chipColor);
          }
          emitter.chips.instanceColor.needsUpdate=true;
        }
        if(contact.sparks){
          emitter.sparkStart=age;emitter.x=contact.x;emitter.y=contact.z+.008;emitter.z=contact.y;
          emitter.heading=crash.angle||0;emitter.strength=contact.strength;
        }
      }
      if(emitter.origin)this.scatter(emitter,age-emitter.origin.start);
      const t=age-emitter.sparkStart;
      if(t<0||t>SPARK_LIFE)return;
      for(let i=0;i<SPARKS;i++){
        const angle=emitter.heading+1.5+i*2.39996, speed=(.25+(i%5)*.17)*(.5+emitter.strength);
        emitter.positions[i*3]=emitter.x+Math.cos(angle)*t*speed;
        emitter.positions[i*3+1]=emitter.y+Math.max(-.02,(.26+i%4*.13)*t-3.8*t*t);
        emitter.positions[i*3+2]=emitter.z+Math.sin(angle)*t*speed;
      }
      mesh.geometry.attributes.position.needsUpdate=true;
      this.streaks(emitter,emitter.x,emitter.y,emitter.z);
      mesh.material.color.setRGB(1,.94-t*1.4,.77-t*1.8);mesh.material.opacity=(.40+.32*emitter.strength)*(1-t/SPARK_LIFE)**1.8;emitter.lines.material.opacity=mesh.material.opacity*.8;mesh.visible=true;
    });
  }
  scatter(emitter,age){
    if(age<0||age>=.96)return;
    const {origin,chips}=emitter,transform=this.chipTransform;
    const cosine=Math.cos(origin.heading),sine=Math.sin(origin.heading);
    for(let i=0;i<chips.count;i++){
      const p=fragmentFlight(i,age,origin,this.chipSample);
      transform.position.set(origin.x+cosine*p.x-sine*p.z,origin.y+p.y,origin.z+sine*p.x+cosine*p.z);
      transform.rotation.set(p.rotation*.64,-origin.heading+p.rotation,p.rotation*.32);
      transform.scale.set(.014+i%3*.006,origin.rubber?.007:.0035,.009+(i%2)*.005).multiplyScalar(i<origin.count?p.fade*origin.strength:0);
      transform.updateMatrix();chips.setMatrixAt(i,transform.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;chips.visible=true;
  }
  streaks(emitter,x,y,z){
    const {positions,tails,lines}=emitter;
    for(let i=0;i<SPARKS;i++){
      const a=i*3,k=i*6,length=.16+(i%4)*.035;
      tails[k]=positions[a];tails[k+1]=positions[a+1];tails[k+2]=positions[a+2];
      tails[k+3]=positions[a]+(x-positions[a])*length;
      tails[k+4]=positions[a+1]+(y-positions[a+1])*length;
      tails[k+5]=positions[a+2]+(z-positions[a+2])*length;
    }
    lines.geometry.attributes.position.needsUpdate=true;
  }
  reset(){for(const emitter of this.emitters){emitter.crash=null;emitter.burst=0;emitter.origin=null;emitter.sparkStart=-Infinity;emitter.lastAge=NaN;emitter.mesh.visible=false;emitter.chips.visible=false;}}
  destroy(){for(const {mesh,lines,chips} of this.emitters){chips.removeFromParent();chips.dispose();lines.geometry.dispose();lines.material.dispose();mesh.removeFromParent();mesh.material.dispose();mesh.geometry.dispose();}this.chipShape.dispose();this.chipFinish.dispose();this.map.dispose();}
}
