import * as THREE from 'three';

export function windMaterial(material,clock,strength){
 material.onBeforeCompile=shader=>{
  shader.uniforms.windTime=clock;
  shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase=0.0;
   #ifdef USE_INSTANCING
    phase=dot(instanceMatrix[3].xz,vec2(.81,.57));
   #endif
   float stemWeight=max(0.0,position.y)*smoothstep(0.0,.38,max(0.0,position.y));
   transformed.x+=stemWeight*${strength.toFixed(3)}*(sin(windTime*1.35+phase)+.23*sin(windTime*2.7+phase*1.6));
   transformed.z+=stemWeight*${(strength*.32).toFixed(4)}*sin(windTime*1.08+phase*.79);`);
 };
 material.customProgramCacheKey=()=>`natural-wind-v2:${strength}`;
 return material;
}

const naturalKits=new WeakSet();
/** The older botanical atlas baked teal into its pine needles. Warm only plant
 * materials, before instances are made; leave architecture, cars and sky alone. */
export function naturalizePlants(kit){
 if(!kit?.items||naturalKits.has(kit))return;
 naturalKits.add(kit);const replaced=new Set();
 for(const [name,scale,tint]of [['pine',.82,'#fff0a8'],['oak',.86,'#e6d7a4'],['palm',.91,'#eadcb1'],['fern',.78,'#e0d1a2']]){
  const root=kit.items.get('PROP_'+name);if(!root)continue;
  const copies=new Map();
  root.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const adapt=m=>{
    if(!/spray|leaf|needle|foliage/i.test(m.name))return m;
    if(!copies.has(m)){
     const next=m.clone();next.color.set(m.map?tint:'#51613b');next.roughness=.91;next.metalness=0;
     next.envMapIntensity=.36;next.emissive?.set(0);next.emissiveIntensity=0;
     next.alphaToCoverage=!!m.alphaTest;copies.set(m,next);replaced.add(m);
    }
    return copies.get(m);
   };
   o.material=Array.isArray(o.material)?o.material.map(adapt):adapt(o.material);
  });
  root.scale.multiplyScalar(scale);root.updateMatrixWorld(true);
  if(kit.footprints?.has('PROP_'+name))kit.footprints.set('PROP_'+name,kit.footprints.get('PROP_'+name)*scale);
 }
 // New materials share the atlas. Dispose only obsolete material programs,
 // never the image still used by the replacements or other catalogue meshes.
 const retained=new Set();for(const root of kit.items.values())root.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>retained.add(m));});
 for(const material of replaced)if(!retained.has(material))material.dispose();
}

function barkMaterial(weather){
 const width=32,height=256,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const seam=Math.sin(x*.91+Math.sin(y*.049)*.35),grain=Math.sin(x*2.67+y*.37)*Math.sin(y*.71+x*.2);
  const value=Math.round(207+19*seam+11*grain-24*Math.max(0,seam-.55));
  data.set([value,value,value,255],(y*width+x)*4);
 }
 const map=new THREE.DataTexture(data,width,height,THREE.RGBAFormat);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const bump=map.clone();bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;
 const material=new THREE.MeshStandardMaterial({color:weather==='rain'?'#514334':'#776654',map,bumpMap:bump,bumpScale:.0018,roughness:.96});
 material.addEventListener('dispose',()=>bump.dispose());return material;
}

// One wood mesh and one foliage mesh per species. Folded leaves replace flat
// diamonds; staggered branches avoid repeated conical whorls or perfect rings.
export function plantStand(species,sites,parent,weather,clock={value:0}){
 if(!sites?.length)return;
 let seed=species==='oak'?844:species==='pine'?819:812;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const wood=[],woodUV=[],leaves=[],tones=[],v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const tri=(arr,a,b,c)=>arr.push(...a.toArray(),...b.toArray(),...c.toArray());
 function branch(a,b,r0,r1){
  const axis=b.clone().sub(a).normalize(),u=axis.clone().cross(Math.abs(axis.z)>.9?v(0,1,0):v(0,0,1)).normalize(),w=axis.clone().cross(u);
  const sides=7,ring=(base,r,i)=>base.clone().addScaledVector(u,r*Math.cos(i*Math.PI*2/sides)).addScaledVector(w,r*Math.sin(i*Math.PI*2/sides));
  for(let i=0;i<sides;i++){
   const p=ring(a,r0,i),q=ring(a,r0,i+1),c=ring(b,r1,i),d=ring(b,r1,i+1);tri(wood,p,q,c);tri(wood,q,d,c);
   woodUV.push(i/sides,a.y*2,(i+1)/sides,a.y*2,i/sides,b.y*2,(i+1)/sides,a.y*2,(i+1)/sides,b.y*2,i/sides,b.y*2);
  }
 }
 function leaf(a,b,width,tint){
  const axis=b.clone().sub(a),side=v(-axis.z,0,axis.x).normalize().multiplyScalar(width);
  const mid=a.clone().lerp(b,.47),ridge=mid.clone();ridge.y+=width*.3;
  const left=mid.clone().add(side),right=mid.clone().sub(side);
  const color=new THREE.Color(tint).multiplyScalar(.78+random()*.32);
  for(const [p,q,r]of [[a,left,ridge],[ridge,left,b],[a,ridge,right],[ridge,b,right]]){
   tri(leaves,p,q,r);for(let i=0;i<3;i++)tones.push(color.r,color.g,color.b);
  }
 }
 const pine=species==='pine',oak=species==='oak',height=pine?1.62:oak?1.36:1.45;
 const lean=v((random()-.5)*.11,height,(random()-.5)*.09);
 branch(v(0,0,0),lean,oak?.055:.039,.009);
 const count=oak?30:pine?40:13;
 for(let i=0;i<count;i++){
  const t=(i+random()*.7)/count,angle=i*2.39996+(random()-.5)*.72,dx=Math.cos(angle),dz=Math.sin(angle);
  const base=oak?.38+t*.80:pine?.25+t*1.28:height-.10+t*.10;
  const reach=(oak?.46*Math.sqrt(1-(t-.25)**2):pine?.49*(1-t)+.035:.56+random()*.13)*(.80+random()*.30);
  const rise=oak?.15+random()*.12:pine?-.055-random()*.035:.20;
  const a=v(lean.x*base/height,base,lean.z*base/height),b=a.clone().add(v(dx*reach*.52,rise,dz*reach*.52)),tip=a.clone().add(v(dx*reach,rise+(oak?.13:-.11),dz*reach));
  branch(a,b,oak?.021:.010,.007);branch(b,tip,.007,.0025);
  const leafCount=oak?32:pine?23:26;
  for(let k=0;k<leafCount;k++){
   const along=random(),stem=b.clone().lerp(tip,along),side=k%2?1:-1;
   if(oak){
    const theta=random()*Math.PI*2,r=.15*Math.sqrt(random());stem.add(v(r*Math.cos(theta),(random()-.5)*.17,r*Math.sin(theta)));
    leaf(stem,stem.clone().add(v(.065*Math.cos(theta),.01-random()*.045,.065*Math.sin(theta))),.022,stem.y>1?'#7b8852':'#56613a');
   }else{
    if(along<.5)stem.copy(a).lerp(b,along*2);else stem.copy(b).lerp(tip,along*2-1);
    const span=(1-along*.82)*(pine?.105:.19);
    leaf(stem,stem.clone().add(v(dx*.045-dz*span*side,-span*.39,dz*.045+dx*span*side)),pine?.015:.012,pine?'#4f6040':'#71804a');
   }
  }
 }
 const mesh=(vertices,colors,material,uv)=>{
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  if(colors)geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  if(uv)geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geo.computeBoundingSphere();
  const obj=new THREE.InstancedMesh(geo,material,sites.length),pose=new THREE.Object3D(),instanceTint=new THREE.Color();
  sites.forEach((p,i)=>{const variation=Math.sin(i*12.9898+p.x*3.1+p.y*.71)*.045;
   pose.position.set(p.x,p.z??0,p.y);pose.rotation.set(variation*.22,p.angle??0,-variation*.18);pose.scale.setScalar(p.scale??1);pose.scale.y*=1+variation;pose.updateMatrix();obj.setMatrixAt(i,pose.matrix);
   instanceTint.setRGB(1+variation,1+variation*.35,.96+variation*.25);obj.setColorAt(i,instanceTint);
  });
  obj.castShadow=true;obj.receiveShadow=true;obj.name=species;if(material.map)obj.userData.ownTexture=true;parent.add(obj);
 };
 mesh(wood,null,barkMaterial(weather),woodUV);
 mesh(leaves,tones,windMaterial(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:weather==='rain'?.64:.93,envMapIntensity:.30}),clock,.014));
}
