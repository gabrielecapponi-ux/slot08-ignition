import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {joinLamps56,joinRails56,joinShadows56,joinTrim56}=await import('../src/render/phone56.js');
const triangles=root=>{let n=0;root.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;};

test('a car casts one joined shadow of the same size and keeps every visible part',()=>{
 const root=new THREE.Group();root.position.set(3,1,2);root.rotation.y=.7;
 for(let i=0;i<6;i++){const m=new THREE.Mesh(i%2?new THREE.BoxGeometry(.1,.1,.2):new THREE.SphereGeometry(.05,8,6).toNonIndexed(),new THREE.MeshStandardMaterial());m.position.set(i*.1,.1,0);m.scale.x=i===3?-1:1;m.castShadow=i!==5;root.add(m);}
 const box=new THREE.Box3().setFromObject(root,true),before=triangles(root),mesh=joinShadows56(root);
 let casters=0;root.traverse(o=>{if(o.isMesh&&o.castShadow)casters++;});assert.equal(casters,1);assert.equal(mesh.material.colorWrite,false);assert.ok(mesh.userData.ownGeometry&&mesh.userData.ownMaterial);
 assert.equal(triangles(root)-before,mesh.geometry.index.count/3);assert.equal(root.children.length,7);
 const after=new THREE.Box3().setFromObject(root,true);assert.ok(after.min.distanceTo(box.min)<1e-5&&after.max.distanceTo(box.max)<1e-5);
});
test('tail lamps and lanes of rail join without moving or losing a triangle',()=>{
 const root=new THREE.Group(),glass=new THREE.MeshStandardMaterial();for(let i=0;i<4;i++){const holder=new THREE.Group(),m=new THREE.Mesh(new THREE.SphereGeometry(.02,8,6),glass);holder.position.set(0,.1,i*.05);m.name='Fanale tondo';m.userData.ownMaterial=true;holder.add(m);root.add(holder);}
 const box=new THREE.Box3().setFromObject(root),n=triangles(root);joinLamps56(root);assert.equal(triangles(root),n);const list=[];root.traverse(o=>o.isMesh&&list.push(o));assert.equal(list.length,1);assert.equal(list[0].material,glass);assert.ok(new THREE.Box3().setFromObject(root).min.distanceTo(box.min)<1e-6);
 const track=new THREE.Group(),steel=new THREE.MeshStandardMaterial();for(let lane=0;lane<4;lane++){const g=new THREE.PlaneGeometry(1,.1,6,1).translate(0,lane,0),index=g.index.array;for(let k=0;k<3;k++){const part=new THREE.BufferGeometry();for(const [name,a] of Object.entries(g.attributes))part.setAttribute(name,a);part.setIndex(new THREE.BufferAttribute(index.slice(k*12,k*12+12),1));const m=new THREE.Mesh(part,steel);m.name='Binario in acciaio spazzolato';track.add(m);}}
 const total=triangles(track);assert.equal(joinRails56(track),9);assert.equal(track.children.length,3);assert.equal(triangles(track),total);for(const m of track.children)assert.ok(m.geometry.attributes.position.count<=32);
});
test('rivals join only opaque fixed trim; paint, glass, lamps and wheels stay themselves',()=>{
 const root=new THREE.Group(),add=(name,o={},parent=root)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1),new THREE.MeshStandardMaterial({name,...o}));m.position.x=root.children.length*.3;parent.add(m);return m;};
 for(const n of ['MAT_carbon','MAT_seat','MAT_mirror','MAT_cockpit'])add(n);add('MAT_lime_enamel');add('MAT_smoked_glass',{transparent:true});add('MAT_forged').userData.carSurface='wheel';const w=new THREE.Group();w.name='PART_wheels_1';root.add(w);add('MAT_steel',{},w);
 const n=triangles(root);assert.equal(joinTrim56(root),3);assert.equal(triangles(root),n);const names=[];root.traverse(o=>o.isMesh&&names.push(o.material.name));
 assert.deepEqual(names.sort(),['MAT_forged','MAT_lime_enamel','MAT_smoked_glass','MAT_steel','Meccanica unita 56'].sort());
});
test('a joined part keeps its own shine: steel is metal, cloth is not',()=>{
 const root=new THREE.Group(),kinds=[['MAT_steel',.9,.24],['MAT_seat',0,.8],['MAT_carbon',.2,.4]];
 kinds.forEach(([name,metalness,roughness],i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1),new THREE.MeshStandardMaterial({name,metalness,roughness}));m.position.x=i*.3;root.add(m);});
 joinTrim56(root);const mesh=root.children.find(o=>o.name==='Meccanica unita 56'),p=mesh.geometry.attributes.position,c=mesh.geometry.attributes.color;assert.equal(c.itemSize,4);
 for(let i=0;i<p.count;i++){const [,metal,rough]=kinds[Math.round(p.getX(i)/.3)],a=c.getW(i);assert.equal(a>=.5,metal>.5);assert.ok(Math.abs((a*2)%1-rough)<.01);}
});
