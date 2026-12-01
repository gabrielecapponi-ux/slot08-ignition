import * as THREE from 'three';

/** Visible road conditions and a small, bounded pool of AE-authored impact sprites. */
export class RaceEffects {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root); this.zones = new Map();
    this.texture = new THREE.TextureLoader().load(new URL('../../assets/fx/impact-atlas.png', import.meta.url).href, texture => { for(const p of this.sparks??[]) {p.map.source=texture.source;p.map.needsUpdate=true;} });
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.sparks = Array.from({length: 8}, () => {
      const map = this.texture.clone(); map.repeat.set(.25, .25);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthWrite: false, toneMapped: false}));
      sprite.visible = false; this.root.add(sprite); return {sprite, map, age: 1};
    });
    this.seen = new Map(); this.cursor = 0;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  makeZone(h, track) {
    const group = new THREE.Group(), vertices = [], indices = [], count = Math.ceil(h.length/.12);
    for (let i=0; i<=count; i++) {
      const p=track.pose(h.distance+h.length*i/count,h.lane), bank=p.bank||0;
      for (const side of [-1,1]) { const d=side*(.09+.018*Math.sin(i*2.7+h.id)); vertices.push(p.x+p.nx*d*Math.cos(bank),p.z+.083-d*Math.sin(bank),p.y+p.ny*d*Math.cos(bank)); }
      if(i<count) { const k=i*2; indices.push(k,k+2,k+1,k+1,k+2,k+3); }
    }
    const geometry=new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const material=new THREE.MeshPhysicalMaterial({color:h.color,roughness:['oil','water'].includes(h.type)?.12:.88,metalness:h.type==='oil'?.55:0,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,clearcoat:h.type==='water'?1:0});
    const patch=new THREE.Mesh(geometry,material); group.add(patch);
    if(['debris','gravel'].includes(h.type)) {
      const bits=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:h.type==='gravel'?'#c29a62':'#827865',roughness:.94}),32),o=new THREE.Object3D();
      for(let i=0;i<32;i++){const p=track.pose(h.distance+h.length*(i+.5)/32,h.lane),d=Math.sin(i*7+h.id)*.07; o.position.set(p.x+p.nx*d*Math.cos(p.bank||0),p.z+.098-d*Math.sin(p.bank||0),p.y+p.ny*d*Math.cos(p.bank||0));o.rotation.set(i,i*3,i*.4);o.scale.set(.012+i%3*.008,.012+i%4*.005,.01+i%5*.006);o.updateMatrix();bits.setMatrixAt(i,o.matrix);}bits.castShadow=true;group.add(bits);
    }
    let gust=null;
    if(h.type==='gust') {
      const positions=new Float32Array(8*6),bases=new Float32Array(8*3),axes=new Float32Array(8*3);
      for(let i=0;i<8;i++) {const p=track.pose(h.distance+h.length*(i+.5)/8,h.lane),j=i*3;
        bases.set([p.x,p.z+.16+(i%3)*.025,p.y],j);axes.set([p.nx*Math.cos(p.bank||0),-Math.sin(p.bank||0),p.ny*Math.cos(p.bank||0)],j);
        positions.set([p.x,p.z+.16,p.y,p.x,p.z+.16,p.y],i*6);
      }
      const flowGeometry=new THREE.BufferGeometry();flowGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      const lines=new THREE.LineSegments(flowGeometry,new THREE.LineBasicMaterial({color:'#c9f6ff',transparent:true,opacity:.6,depthWrite:false,toneMapped:false}));
      lines.frustumCulled=false;group.add(lines);gust={lines,positions,bases,axes};
    }
    const p=track.pose(h.distance,h.lane),warning=new THREE.Mesh(new THREE.RingGeometry(.12,.15,24),new THREE.MeshBasicMaterial({color:'#ffbd38',transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    const tangent=new THREE.Vector3(p.tx,Math.tan(p.pitch||0),p.ty).normalize(),side=new THREE.Vector3(p.nx*Math.cos(p.bank||0),-Math.sin(p.bank||0),p.ny*Math.cos(p.bank||0));
    const normal=side.cross(tangent).normalize();warning.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);warning.position.set(p.x,p.z+.09,p.y);group.add(warning);
    this.root.add(group);return {group,patch,warning,gust};
  }
  reset() { this.seen.clear();for(const p of this.sparks){p.age=1;p.sprite.visible=false;}for(const z of this.zones.values())this.disposeZone(z);this.zones.clear(); }
  disposeZone(z){z.group.removeFromParent();z.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.isInstancedMesh&&o.dispose();});}
  update(session,dt) {
    if(this.cars!==session.cars){this.cars=session.cars;this.reset();}
    const ids=new Set((session.hazards??[]).map(h=>h.id));
    for(const [id,z] of this.zones)if(!ids.has(id)){this.disposeZone(z);this.zones.delete(id);}
    for(const h of session.hazards??[]){let z=this.zones.get(h.id);if(!z){z=this.makeZone(h,session.track);this.zones.set(h.id,z);}z.patch.material.opacity=h.phase==='warning'?.2:h.type==='gust'?.18:.78;z.warning.material.opacity=this.reduced.matches?.7:.55+.3*Math.sin(session.elapsed*5);z.warning.visible=h.phase==='warning';
      if(z.gust) {const {lines,positions,bases,axes}=z.gust,time=this.reduced.matches?0:session.elapsed;
        for(let i=0;i<8;i++){const j=i*3,k=i*6,phase=(time*(.8+i*.035)+i*.23)%1,shift=(-.19+phase*.28)*(h.direction??1),length=.09*(h.direction??1);
          for(let axis=0;axis<3;axis++){positions[k+axis]=bases[j+axis]+axes[j+axis]*shift;positions[k+3+axis]=bases[j+axis]+axes[j+axis]*(shift+length);}
        }
        lines.geometry.attributes.position.needsUpdate=true;lines.material.opacity=h.phase==='warning'?.2:.6;
      }
    }
    if(dt<=0)return;
    for(const car of session.cars){const c=car.crash;if(!c){this.seen.delete(car.id);continue;}const event=car.crashes+':'+(c.bounces??0);if(this.seen.get(car.id)!==event){this.seen.set(car.id,event);if(!this.reduced.matches){const p=this.sparks[this.cursor++%this.sparks.length];p.age=0;p.sprite.position.set(c.x,c.z+.06,c.y);p.sprite.scale.setScalar(.65+Math.min(1,c.impact??.4)*.3);}}}
    for(const p of this.sparks){p.age+=dt;p.sprite.visible=p.age<16/24;if(!p.sprite.visible)continue;const frame=Math.min(15,Math.floor(p.age*24));p.map.offset.set((frame%4)/4,1/4*(3-Math.floor(frame/4)));}
  }
  destroy(){this.reset();for(const p of this.sparks){p.map.dispose();p.sprite.material.dispose();}this.texture.dispose();this.root.removeFromParent();}
}
