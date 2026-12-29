import {photoWorld56,worldPhoto} from './shelter56.js';
import {realLook,realConductor,realAsphalt,realKerb,realRail,realMarking,realUnderside,realPit} from './real55.js';
import {routeSigns49} from './route-signs49.js';
import {buildDetour63} from './detour63.js';
import {buildPit49} from './pit49.js';
import { buildSafetyRail, trackPoint } from './safety-rail.js';
import { createLandscape } from '../track/landscape.js';
import { courseDetails } from './course-details.js';
import * as THREE from 'three';
import { PHYSICS } from '../core/config.js';
import {routeSlot49} from '../track/routes49.js';

/** Longer circuits reuse the Blender GT while building their modular toy road
 * from the exact simulation path. Geometry is constructed only on track change. */
import {CARBON_REPEAT,carbonDeckURL,roadPaint,finishCarbon,temperCarbonEnvironment,GUIDE_HALF,RAIL_CENTER,RAIL_HALF} from './road-surface.js';
import {carbonWeaveTile,carbonNormalTile} from './material-grain.js';
import {installRoadReflection} from './road-reflections.js';
import {worldLook} from './world-look53.js';
import {buildStunts58} from './stunts58.js';
import {delineator61,postMaterial61,jumpMarks61} from './posts61.js';
import {signView63} from './detour63.js';
export function buildModularTrack(track,kit=null) {
  const e=track.extraWidth??0,lanes=track.lanes.map(l=>track.laneOffset(l));
  const mobile=globalThis.matchMedia?.('(pointer: coarse)')?.matches;
  const root = new THREE.Group(), n = Math.ceil(track.length / (mobile ? .14 : .09));
  const position=(p,d,h,lane=null)=>{d=lane===null?d*(p.route?.roadScale??1)*(p.landingWidth??1):routeSlot49(p,d,lane);d+=Math.sign(d)*(p.fork?.offset||0)/2;
    if(p.stuntRoll){const a=p.stuntRoll,side=d*Math.cos(a)+h*Math.sin(a);return [p.x+p.nx*side,p.z-d*Math.sin(a)+h*Math.cos(a),p.y+p.ny*side];}
    const pitch=p.loopPitch||0,shift=h*Math.sin(pitch);return [p.x+p.nx*d*Math.cos(p.bank||0)-p.tx*shift,p.z-d*Math.sin(p.bank||0)+h*Math.cos(pitch),p.y+p.ny*d*Math.cos(p.bank||0)-p.ty*shift];};
  const orient=(object,p)=>{object.rotation.order='YZX';object.rotation.set((p.bank||0)+(p.stuntRoll||0),-Math.atan2(p.ty,p.tx),Math.atan(p.grade||0));};
  const mat = (color, metalness = 0) => new THREE.MeshStandardMaterial({ color, metalness, roughness: metalness ? .32 : .83, side: THREE.DoubleSide });
  const asphalt = new THREE.MeshPhysicalMaterial({color:'#292e35',metalness:.06,roughness:.40,clearcoat:1,clearcoatRoughness:.18,side:THREE.DoubleSide}), rail = mat('#b8c1c3', .85), slot = mat('#090e14'), white = mat('#f4e8cf');
  const wet=track.weather==='rain',look=worldLook(track.theme);
  // Wheel wear spans the full deck; the separate weave repeats at a fixed physical scale.
  const size=256,pixels=new Uint8Array(size*size*4),finish=new Uint8Array(pixels.length);
  let seed=804;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<size;y++){
    const phase=y/size*2*Math.PI;
    const sweep=.004*Math.sin(phase)+.002*Math.sin(phase*3+.4);
    for(let x=0;x<size;x++){
      const across=(x/(size-1)-.5)*track.width;
      let wheel=Infinity;
      for(const lane of lanes)wheel=Math.min(wheel,Math.abs(Math.abs(across-sweep-lane)-.069));
      const tread=Math.exp(-((wheel/.021)**2));
      const scrub=Math.exp(-((wheel/.041)**2));
      const flecks=Math.sin(x*.83+Math.sin(phase)*1.3)*Math.cos(phase*2);
      const shade=208-21*scrub-tread*(27+4*flecks);
      const roughness=221-29*scrub-tread*(95+7*flecks);
      const i=4*(x+y*size);
      pixels.set([shade,shade,shade+1,255],i);
      finish.set([132-7*scrub-tread*(3+3*flecks),roughness,0,255],i);
    }
  }
  function treadTexture(data,edge=size){
    const texture=new THREE.DataTexture(data,edge,edge);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.generateMipmaps=true;
    texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
    texture.anisotropy=8;texture.needsUpdate=true;return texture;
  }
  asphalt.map=treadTexture(pixels);asphalt.map.colorSpace=THREE.SRGBColorSpace;
  const roughness=treadTexture(finish);
  asphalt.roughnessMap=roughness;
  asphalt.clearcoatRoughnessMap=roughness;
  asphalt.anisotropyMap=treadTexture(carbonWeaveTile(),32);
  asphalt.anisotropyMap.channel=1;
  const repeatY=Math.max(1,Math.round(track.length/1.48));
  const weavePeriod=CARBON_REPEAT/9;
  asphalt.anisotropyMap.repeat.set(track.width/weavePeriod,Math.max(1,Math.round(track.length/weavePeriod))/repeatY);
  asphalt.normalMap=treadTexture(carbonNormalTile(),128);asphalt.normalMap.channel=1;
  asphalt.normalMap.repeat.copy(asphalt.anisotropyMap.repeat);asphalt.normalScale.set(.24,.24);
  const carbon={value:null},carbonMix={value:0};
  if(typeof Image!=='undefined'){
    let finishCarbon;
    asphalt.userData.ready=new Promise(resolve=>{finishCarbon=resolve;});
    const swatch=new THREE.TextureLoader().load(carbonDeckURL,()=>{carbonMix.value=1;finishCarbon();},undefined,()=>finishCarbon());
    swatch.wrapS=swatch.wrapT=THREE.RepeatWrapping;swatch.anisotropy=8;
    carbon.value=swatch;
    asphalt.userData.carbonSwatch=swatch;
    asphalt.addEventListener('dispose',()=>swatch.dispose());
  }
  asphalt.addEventListener('dispose',()=>{roughness.dispose();asphalt.anisotropyMap?.dispose();asphalt.normalMap?.dispose();});
  asphalt.name='Carbonio intrecciato con resina lucida';
  finishCarbon(asphalt,wet,look);
  asphalt.onBeforeCompile=shader=>{
    temperCarbonEnvironment(shader);
    shader.uniforms.trackWet={value:Number(wet)};
    shader.uniforms.carbonSwatch=carbon;
    shader.uniforms.carbonMix=carbonMix;
    shader.vertexShader='varying vec3 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckPoint=position;');
    shader.fragmentShader='varying vec3 deckPoint;\nuniform float trackWet;\nuniform sampler2D carbonSwatch;\nuniform float carbonMix;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      #ifdef USE_ANISOTROPYMAP
        float twill=texture2D(anisotropyMap,vAnisotropyMapUv).b-.65;
        // The Blender swatch was lit neutrally. Use only its local relief contrast
        // beneath the live environment reflection, rather than baking the light twice.
        float laminate=texture2D(carbonSwatch,vAnisotropyMapUv*${(weavePeriod/CARBON_REPEAT).toFixed(6)}).g;
        diffuseColor.rgb*=clamp(1.+twill*.22+(laminate-.52)*carbonMix*2.6,.52,1.48);
      #endif
      float film=trackWet*smoothstep(-.21,.66,sin(deckPoint.x*3.8+sin(deckPoint.z*3.1))*cos(deckPoint.z*2.1-deckPoint.x*1.9));
      roughnessFactor=mix(roughnessFactor,.13,film*.8);
      diffuseColor.rgb*=1.-film*.16;`);
  };
  asphalt.customProgramCacheKey=()=>'carbon45-neutral-ibl';
  const real=realLook(track.theme);if(real)realAsphalt(asphalt,track,real);
  if(!real)installRoadReflection(asphalt); // Filmed roads mirror the whole picture instead: see Lens55.
  const conductorMat=new THREE.MeshPhysicalMaterial({color:'#90989e',metalness:1,roughness:wet?.30:.44,anisotropy:.58,anisotropyRotation:Math.PI/2,side:THREE.DoubleSide,vertexColors:true});
  conductorMat.envMapIntensity=.95;if(realLook(track.theme))realConductor(conductorMat);
  // Longitudinal brushed scratches: mipmapped roughness, never flashing geometry.
  const brushData=new Uint8Array(128*128*4);
  for(let x=0;x<128;x++){
    const groove=.5+.26*Math.sin(x*1.71)+.16*Math.sin(x*.51);
    for(let y=0;y<128;y++){const v=Math.round(160+groove*60+8*Math.sin(y*.09+x*.13));brushData.set([v,v,v,255],4*(x+y*128));}
  }
  const brush=new THREE.DataTexture(brushData,128,128);brush.wrapS=brush.wrapT=THREE.RepeatWrapping;brush.generateMipmaps=true;brush.minFilter=THREE.LinearMipmapLinearFilter;brush.magFilter=THREE.LinearFilter;brush.anisotropy=8;brush.needsUpdate=true;
  conductorMat.roughnessMap=brush;conductorMat.addEventListener('dispose',()=>brush.dispose());
  // Deck layers and conductors share stations during mesh construction.
  const samples=new Map();
  const sampled=s=>{let p=samples.get(s);if(!p){p=track.sample(s);samples.set(s,p);}return p;};
  // Share the same stations across the deck and both steel shoulders. Straight
  // spans need fewer vertices; bends, banks and stunt transitions need more.
  const stations=[0];
  for(let s=0;s<track.length;){
    const p=sampled(s),q=sampled(Math.min(track.length,s+.28));
    const busy=p.fork||q.fork||p.bridge||q.bridge||p.loopPitch||q.loopPitch||p.stuntRoll||q.stuntRoll||
      Math.max(Math.abs(p.curvature),Math.abs(q.curvature))>.06||Math.abs(p.bank-q.bank)>.008;
    const turning=p.stuntRoll||q.stuntRoll;
    s=Math.min(track.length,s+(turning?(mobile?.055:.04):busy?(mobile?.095:.065):(mobile?.27:.20)));
    stations.push(s);
  }
  const gap=s=>track.jump && s>=track.jump.start && s<track.jump.start+track.jump.length;
  if(track.jump){stations.push(track.jump.start,track.jump.start+track.jump.length);stations.sort((a,b)=>a-b);for(let i=stations.length-1;i>0;i--)if(Math.abs(stations[i]-stations[i-1])<1e-8)stations.splice(i,1);}
  const duplicateGuide=(lane,p)=>lane!==null&&p.route?.progress>=.999999&&(p.route.lanes===1?lane!==1:[0,3].includes(lane));
  function conductor(lane,side,sample=sampled,start=0,length=track.length,steps=n,base=.077){
    const routeLane=sample===sampled?Math.round((lane/PHYSICS.laneOffset+3)/2):null;
    const full=sample===sampled&&start===0&&length===track.length&&steps===n;
    if(full)steps=stations.length-1;
    const at=i=>full?stations[i]:start+i/steps*length;
    const vertices=[],indices=[],colors=[],uv=[];
    const center=lane+side*RAIL_CENTER;
    // A slightly crowned conductor with a bevel on both shoulders catches grazing light.
    const section=mobile?[[-.0060,0],[-.0040,.0037],[.0040,.0037],[.0060,0]]:[[-.0062,0],[-.0057,.0023],[-.0039,.0037],[0,.0042],[.0039,.0037],[.0057,.0023],[.0062,0]];
    for(let i=0;i<=steps;i++){
      const p=sample(at(i));
      for(const [offset,h] of section){
        const lateral=offset*RAIL_HALF/.0062;
        vertices.push(...position(p,center+lateral,base+h*.58,routeLane));
        uv.push(.5+lateral/(2*RAIL_HALF),at(i)*2);
        // The contact braid polishes the crown. The recessed shoulders retain tarnish.
        const exposed=Math.exp(-((offset/.0049)**4));
        const tone=.42+exposed*.56;
        colors.push(tone*(1.015-exposed*.015),tone,tone*(.93+exposed*.07));
      }
      if(i<steps&&!gap((at(i)+at(i+1))*.5)&&!duplicateGuide(routeLane,p))for(let j=0;j<section.length-1;j++){
        const a=i*section.length+j,b=a+section.length;indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,conductorMat);mesh.name='Binario in acciaio spazzolato';mesh.receiveShadow=true;root.add(mesh);
  }
  function ribbon(left, right, height, material, sample = sampled, start = 0, length = track.length, steps = n,routeLane=null) {
    if(track.fork&&left<0&&right>0&&sampled===sample){ribbon(left,-.0001,height,material,sample,start,length,steps);ribbon(.0001,right,height,material,sample,start,length,steps);return;}
    const full=sample===sampled&&start===0&&length===track.length&&steps===n;
    if(full)steps=stations.length-1;
    const at=i=>full?stations[i]:start+i/steps*length;
    const vertices = [], indices = [];
    // A twisting deck is not flat between two stations: one wide pair of triangles
    // cuts through the rails. Where it turns, the sheet is woven in narrow strips.
    const weave=full?Math.max(1,Math.ceil((right-left)/.045)):1,turn=p=>(p.stuntRoll||0)+(p.bank||0),twisted=[];
    if(weave>1)for(let i=0;i<steps;i++)twisted[i]=Math.abs(turn(sample(at(i+1)))-turn(sample(at(i))))>.006;
    const cells=i=>twisted[i-1]||twisted[i]?weave:1,start62=[];let total=0;
    for (let i = 0; i <= steps; i++) {
      const p = sample(at(i)),k=cells(i);start62.push(total);total+=k+1;
      for (let j=0;j<=k;j++) vertices.push(...position(p,left+(right-left)*j/k,height,routeLane));
    }
    for (let i = 0; i < steps; i++) if (!gap((at(i)+at(i+1))*.5)&&!duplicateGuide(routeLane,sample(at(i)))) {
      const a=start62[i],b=start62[i+1],ka=cells(i),kb=cells(i+1);
      if(twisted[i])for(let j=0;j<weave;j++)indices.push(a+j,a+j+1,b+j,a+j+1,b+j+1,b+j);
      else indices.push(a,a+ka,b,a+ka,b+kb,b);
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    if(material===asphalt)geometry.userData.rows=start62.map((first,i)=>[at(i),first,first+cells(i)]);
    if(material.userData?.along){const uv=[];for(let i=0;i<=steps;i++)for(let j=0,k=cells(i);j<=k;j++)uv.push(j/k,at(i));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
    if(material===asphalt){
      const uv=[],laminateUV=[];
      for(let i=0;i<=steps;i++){
        const s=at(i);
        // Rear tyres leave a wider line on the outside of bends; sample over one car length.
        const k=(sample(s-.14).curvature+2*sample(s).curvature+sample(s+.14).curvature)/4;
        const drift=.041*Math.tanh(2.4*k)/track.width;
        const v=(s-start)/length*Math.max(1,Math.round(length/1.48));
        const u0=left/track.width+.5,u1=right/track.width+.5;
        for(let j=0,k=cells(i);j<=k;j++){const u=u0+(u1-u0)*j/k;uv.push(u+drift,v);laminateUV.push(u,v);}
      }
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(laminateUV,2));
    }
    const mesh=new THREE.Mesh(geometry,material);
    if(material===asphalt){
      mesh.name='Piano in carbonio';mesh.userData.ownTexture=true;
    }
    mesh.receiveShadow=true;mesh.castShadow=material===asphalt;mesh.userData.raceDeck=material===asphalt;root.add(mesh);
  }
  const shoulder=mat(look?.shoulder??'#777773');ribbon(-.48-e,.48+e,.028,real?realPit(shoulder):shoulder);
  ribbon(-.38-e,.38+e,.058,slot); ribbon(-.35-e,.35+e,.075,asphalt);
  for (const lane of lanes) {
    ribbon(lane-GUIDE_HALF,lane+GUIDE_HALF,.076,slot,sampled,0,track.length,n,Math.round((lane/PHYSICS.laneOffset+3)/2));
    for (const side of [-1,1]) conductor(lane,side);
  }
  if(look){
    // Continuous painted edge lines make the racing surface readable at speed.
    const paint=new THREE.MeshStandardMaterial({color:look.line,roughness:.55,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,emissive:look.line,emissiveIntensity:look.glow});
    paint.name='Linea di bordo';if(real)realMarking(paint);
    for(const side of [-1,1])ribbon(side<0?-.338-e:.326+e,side<0?-.326-e:.338+e,.0757,paint);
  }
  const markingVertices=[],markingColors=[];
  for(const mark of roadPaint(track)){
    if(track.jump&&mark.start<track.jump.start+track.jump.length&&mark.end>track.jump.start)continue;
    const a=sampled(mark.start),b=sampled(mark.end),tone=new THREE.Color(mark.color);
    for(const [p,d] of [[a,mark.left],[b,mark.left],[a,mark.right],[a,mark.right],[b,mark.left],[b,mark.right]]){
      markingVertices.push(...position(p,d,.0758));
      const wear=.92+.08*Math.sin(p.s*17+d*21);
      markingColors.push(tone.r*wear,tone.g*wear,tone.b*wear);
    }
  }
  if(markingVertices.length){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(markingVertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(markingColors,3));
    g.computeVertexNormals();
    const ink=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.80,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    if(real)realMarking(ink,.7);
    const marking=new THREE.Mesh(g,ink);marking.receiveShadow=true;
    marking.name='Griglia e tacche di frenata serigrafate';root.add(marking);
  }
  const curves = [];
  for (let s = 0; s < track.length; s += .22) if (Math.abs(track.sample(s).curvature) > .05) curves.push(s);
  const curbSection=new THREE.Shape();
  curbSection.moveTo(-.104,-.020);curbSection.lineTo(.104,-.020);curbSection.lineTo(.104,.015);
  curbSection.lineTo(-.104,.015);curbSection.closePath();
  const box=new THREE.ExtrudeGeometry(curbSection,{depth:.055,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:2,steps:1});
  box.translate(0,0,-.0275);
  const transform = new THREE.Object3D();
  const paintChip=new Uint8Array(64*64*4);
  for(let i=0;i<paintChip.length;i+=4){
    const r=random(),v=r>.984?113+18*random():221+32*random();
    paintChip.set([v,v,v,255],i);
  }
  const fleck=new THREE.DataTexture(paintChip,64,64);fleck.wrapS=fleck.wrapT=THREE.RepeatWrapping;
  fleck.generateMipmaps=true;fleck.minFilter=THREE.LinearMipmapLinearFilter;fleck.magFilter=THREE.LinearFilter;fleck.needsUpdate=true;fleck.repeat.set(5,5);
  const edgePaint={
    alpine:['#20619e','#f0f8fc'],harbor:['#df692d','#e8e4d4'],night:['#19a9a8','#e0efe8'],
    orion:['#8058b5','#e6e5f7'],titan:['#17877f','#ddefe9'],solar:['#d85c26','#f5dfae']
  }[track.theme]??look?.kerb??['#c84430','#f0dabc'];
  const curbRed=mat(edgePaint[0]),curbIvory=mat(edgePaint[1]);curbRed.map=curbIvory.map=fleck;curbRed.roughness=.62;curbIvory.roughness=.64;
  if(look?.glow)for(const [i,paint] of [curbRed,curbIvory].entries()){paint.emissive.set(edgePaint[i]);paint.emissiveIntensity=look.glow;}
  if(real){realKerb(curbRed);realKerb(curbIvory);}
  for (let phase=0; phase<2; phase++) {
    const cells=curves.filter((_,i)=>i%2===phase), mesh=new THREE.InstancedMesh(box,phase?curbIvory:curbRed,cells.length*2);let j=0;
    for(const s of cells){
      const p=track.sample(s);
      for(const side of [-1,1]){
        transform.position.set(...position(p,side*(.36+e),.093));orient(transform,p);transform.updateMatrix();
        mesh.setMatrixAt(j,transform.matrix);
        const worn=.80+random()*.20;mesh.setColorAt(j++,new THREE.Color(worn,worn*.99,worn*.96));
      }
    }
    mesh.name='Cordoli smussati';mesh.userData.ownTexture=phase===0;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  // Alternating edge paint on the outer shoulder shows the full radius beyond the crest.
  if(track.base?.hairpins){
    const verts=[],ink=[];
    for(const bend of track.base.hairpins){
      const side=-Math.sign(track.sample(bend.start+.12).curvature);
      const count=Math.ceil((bend.end-bend.start+2)/.18);
      for(let i=0;i<count;i++){
        const s=bend.start-1+i*.18,a=track.sample(s),b=track.sample(s+.18);
        const rgb=new THREE.Color(i%4===0?'#f2e8cd':bend.climb?'#cc792b':'#338e9a');
        for(const [q,d] of [[a,.385],[a,.447],[b,.385],[b,.385],[a,.447],[b,.447]]){
          verts.push(...position(q,(d+e)*side,.084));ink.push(rgb.r,rgb.g,rgb.b);
        }
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(ink,3));g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,side:THREE.DoubleSide}));
    m.name='Banchina di valico';m.receiveShadow=true;root.add(m);
  }
  // Mould joins stop at the steel bands. Countersunk heads and slots are batched by finish.
  const seamTotal=Math.floor(track.length/1.2),seamStations=Array.from({length:seamTotal},(_,i)=>(i+.5)*track.length/seamTotal).filter(s=>!gap(s-.05)&&!gap(s)&&!gap(s+.05)),seamCount=seamStations.length;
  const spans=[];let left=-.348-e;for(const lane of lanes){if(track.fork&&left<0&&lane-.036>0){spans.push([left,-.001],[.001,lane-.036]);}else spans.push([left,lane-.036]);left=lane+.036;}spans.push([left,.348+e]);
  const seams=new THREE.InstancedMesh(new THREE.BoxGeometry(.009,.001,1),slot,seamCount*spans.length);
  const screwHeads=new THREE.InstancedMesh(new THREE.CylinderGeometry(.013,.015,.003,8),mat('#888b88',.65),seamCount*2);
  const screwSlots=new THREE.InstancedMesh(new THREE.BoxGeometry(.017,.001,.003),slot,seamCount*2);
  for(let i=0;i<seamCount;i++){
    const p=track.sample(seamStations[i]);orient(transform,p);
    spans.forEach(([start,end],j)=>{
      transform.position.set(...position(p,(start+end)/2,.076));transform.scale.set(1,1,(end-start)*(p.route?.roadScale??1));
      transform.updateMatrix();seams.setMatrixAt(i*spans.length+j,transform.matrix);
    });
    transform.scale.setScalar(1);
    for(let j=0;j<2;j++){
      const side=j?1:-1,fastener=track.sample(seamStations[i]+.044*side);
      orient(transform,fastener);transform.position.set(...position(fastener,side*(.452+e),.031));transform.updateMatrix();
      screwHeads.setMatrixAt(i*2+j,transform.matrix);
      transform.position.y+=.002;transform.rotateY(i*.73+j);transform.updateMatrix();screwSlots.setMatrixAt(i*2+j,transform.matrix);
    }
  }
  seams.name='Giunti stampati del modulo';screwHeads.name='Viti svasate del piano';root.add(seams,screwHeads,screwSlots);
  for(const gate of track.switches) for(const lane of track.lanes) {
    const target=track.switchTarget(gate,lane);if(target===lane)continue;
    const change={from:lane,to:target,start:gate.start,length:gate.end-gate.start};
    const sample=s=>{const p=track.pose(s,lane,change);return {...p,route:null,nx:-p.ty,ny:p.tx};};
    ribbon(-GUIDE_HALF,GUIDE_HALF,.0766,slot,sample,gate.start,change.length,50);
    for(const side of [-1,1])conductor(0,side,sample,gate.start,change.length,50,.0776);
  }
  const p=track.sample(.08), checker=new THREE.InstancedMesh(new THREE.BoxGeometry(.09,.003,track.width/8),real?realMarking(mat('#cfc8b6'),.8):white,8);
  for(let i=0;i<8;i++){const d=(i-3.5)*track.width/8,along=i%2*.09;transform.position.set(p.x+p.nx*d+p.tx*along,p.z+(real?.0757:.082),p.y+p.ny*d+p.ty*along);transform.scale.set(1,real?.1:1,1);transform.rotation.set(0,-Math.atan2(p.ty,p.tx),0);transform.updateMatrix();checker.setMatrixAt(i,transform.matrix);}transform.scale.setScalar(1);checker.receiveShadow=true;root.add(checker);
  root.add(real?realRail(buildSafetyRail(track,{light:mobile}),real):buildSafetyRail(track,{light:mobile}));
  root.add(buildStunts58(track,{mobile}));
  root.add(routeSigns49(track));root.add(buildDetour63(track));
  root.add(buildPit49(track,!!real));
  const underside=new THREE.MeshStandardMaterial({color:real?'#4b4843':0x526477,roughness:real?.86:.76,metalness:real?.2:.28,side:THREE.BackSide});
  if(real)realUnderside(underside);
  ribbon(-(.38+e),.38+e,.016,underside);
  // Opaque deck fascias are separate from the rail, with physical thickness.
  for(const side of [-1,1]){
   const v=[],idx=[];for(let i=0;i<stations.length;i++){const p=sampled(stations[i]);for(const h of [.018,.058])v.push(...position(p,side*(.38+e),h));if(i<stations.length-1&&!gap((stations[i]+stations[i+1])*.5)){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,slot);m.name='Fianchi del piano';m.castShadow=true;m.receiveShadow=true;root.add(m);
  }
  const field=createLandscape(track),roadPoints=field.samples,supports=[];
  for(let s=0;s<track.length;s+=1.6){
   const p=track.sample(s);if(p.z<=.25||p.airGap||p.stuntRoll)continue;
   for(const side of [-1,1]){
    const top=trackPoint(p,side*(.46+e),.012),ground=field.height(top.x,top.z),height=top.y-ground;
    // A pier must not occupy the swept footprint of another, lower road deck.
    const blocked=roadPoints.some(q=>q.z<p.z-.35&&Math.abs((top.x-q.x)*q.nx+(top.z-q.y)*q.ny)<.50+e+(q.fork?.offset||0)/2&&Math.abs((top.x-q.x)*q.tx+(top.z-q.y)*q.ty)<.25);
    if(!blocked&&height>.20)supports.push({p,side,top,ground,height});
   }
  }
  // Cross members read as a ceiling from the lower lane; one batch for the whole circuit.
  const elevated=roadPoints.filter((p,i)=>p.z>.45 && !p.airGap && !p.stuntRoll && !(i%2) && !p.fork && p.loopPitch===undefined);
  if(elevated.length){
    const beams=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.035,track.width+.05),mat('#647583',.37),elevated.length);
    elevated.forEach((p,i)=>{transform.position.set(p.x,p.z-.012,p.y);transform.rotation.set(p.bank||0,-Math.atan2(p.ty,p.tx),Math.atan(p.grade||0),'YXZ');transform.scale.set(1,1,1);transform.updateMatrix();beams.setMatrixAt(i,transform.matrix);});
    beams.receiveShadow=true;root.add(beams);
  }
  const supportsMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.043,.055,1,12),mat('#969c96',.25),supports.length);
  supports.forEach(({top,ground,height},i)=>{transform.position.set(top.x,ground+height/2,top.z);transform.scale.set(1,height,1);transform.rotation.set(0,0,0);transform.updateMatrix();supportsMesh.setMatrixAt(i,transform.matrix);});supportsMesh.name='Pilastri con appoggio a terra';supportsMesh.castShadow=true;supportsMesh.receiveShadow=true;root.add(supportsMesh);
  if(supports.length){
    const shoes=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,.030,.18),mat('#777c77'),supports.length);
    const seats=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.024,.11),mat('#535c60',.48),supports.length);
    const bolts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.009,.009,.008,6),rail,supports.length*4);
    supports.forEach(({p,top,ground},i)=>{
      transform.scale.setScalar(1);transform.rotation.set(0,-Math.atan2(p.ty,p.tx),0);
      transform.position.set(top.x,ground+.007,top.z);transform.updateMatrix();shoes.setMatrixAt(i,transform.matrix);
      for(let j=0;j<4;j++){
        const dx=(j&1?.066:-.066),dz=(j&2?.066:-.066);
        transform.position.set(top.x+p.tx*dx+p.nx*dz,ground+.026,top.z+p.ty*dx+p.ny*dz);
        transform.updateMatrix();bolts.setMatrixAt(4*i+j,transform.matrix);
      }
      orient(transform,p);transform.position.copy(top);transform.updateMatrix();seats.setMatrixAt(i,transform.matrix);
    });
    shoes.name='Piastre di fondazione';seats.name='Mensole del viadotto';
    for(const detail of [shoes,seats,bolts]){detail.castShadow=true;detail.receiveShadow=true;root.add(detail);}
  }
  root.userData.piers=supports.map(({top,ground})=>({top:top.toArray(),ground}));
  // A readable start gantry and illuminated edge markers give every circuit its own identity.
  const labelCanvas=document.createElement('canvas');labelCanvas.width=768;labelCanvas.height=160;
  const ctx=labelCanvas.getContext('2d');ctx.fillStyle=track.theme==='night'?'#162f44':'#183c34';ctx.fillRect(0,0,768,160);ctx.fillStyle='#d9f1a5';ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.fillText('SLOT 08 / WORLDS',384,46);ctx.fillStyle='#ffffff';ctx.font='bold 37px sans-serif';ctx.fillText(track.level.name.toUpperCase(),384,110,710);
  const texture=new THREE.CanvasTexture(labelCanvas);texture.colorSpace=THREE.SRGBColorSpace;
  const gate=track.sample(.08),angle=-Math.atan2(gate.ty,gate.tx),sign=new THREE.Mesh(new THREE.PlaneGeometry(1.5+2*e,.31),new THREE.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:'#ffffff',emissiveIntensity:.25,side:THREE.DoubleSide,roughness:.7}));sign.position.set(gate.x,gate.z+1.36,gate.y);sign.rotation.y=angle-Math.PI/2;sign.userData.ownTexture=true;root.add(sign);
  if (!e && kit?.items.has('PROP_mobile_gantry')) {
    kit.instance('PROP_mobile_gantry', [{x:gate.x,y:gate.y,z:gate.z,angle:angle-Math.PI/2}], root);
  } else {
  const gatePosts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.025,.035,1.4,8),rail,2);[-1,1].forEach((side,i)=>{transform.position.set(gate.x+gate.nx*side*(.75+e),gate.z+.7,gate.y+gate.ny*side*(.75+e));transform.scale.set(1,1,1);transform.rotation.set(0,0,0);transform.updateMatrix();gatePosts.setMatrixAt(i,transform.matrix);});root.add(gatePosts);
  }
  const lamps=[];for(let s=7;s<track.length;s+=7){const p=track.sample(s);if(!p.airGap&&!p.loopMetric&&!p.stuntRoll&&!track.tunnelAt?.(s,1)&&!signView63(track,s))lamps.push(p);}
  const glow=new THREE.MeshStandardMaterial({color:track.theme==='night'?'#95fff0':'#ffe8b4',emissive:track.theme==='night'?'#58dccb':'#ffcc7d',emissiveIntensity:track.theme==='night'?2:.4});
  const stakes=track.theme!=='night'; // Neon posts belong to the night city only.
  const lampsMesh=new THREE.InstancedMesh(stakes?delineator61():new THREE.BoxGeometry(.045,.35,.045),stakes?postMaterial61():glow,lamps.length*2);let lamp=0;for(const p of lamps)for(const side of[-1,1]){transform.position.set(...position(p,side*(.47+e),.203));transform.rotation.set(0,stakes?Math.PI/2-Math.atan2(p.ty,p.tx):0,0);transform.updateMatrix();lampsMesh.setMatrixAt(lamp++,transform.matrix);}lampsMesh.castShadow=true;root.add(lampsMesh);root.add(jumpMarks61(track));
  root.userData.startLights=[];
  // Enclosed lenses stay attached to the gantry in the low chase camera.
  const housingMaterial=new THREE.MeshStandardMaterial({color:'#162028',metalness:.35,roughness:.48});
  const housing=new THREE.Mesh(new THREE.BoxGeometry(.78,.112,.07),housingMaterial);
  housing.position.set(gate.x+gate.tx*.028,gate.z+1.09,gate.y+gate.ty*.028);housing.rotation.y=angle-Math.PI/2;root.add(housing);
  for(const side of [-1,1]){
    const hanger=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.15,6),housingMaterial);
    hanger.position.set(gate.x+gate.nx*side*.30+gate.tx*.028,gate.z+1.208,gate.y+gate.ny*side*.30+gate.ty*.028);root.add(hanger);
  }
  for(let i=0;i<5;i++){
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.036,12,8),new THREE.MeshStandardMaterial({color:'#3c1612',emissive:'#ff3b17',emissiveIntensity:0,roughness:.28}));
    const d=(i-2)*.14;bulb.position.set(gate.x+gate.nx*d,gate.z+1.09,gate.y+gate.ny*d);root.add(bulb);root.userData.startLights.push(bulb.material);
  }
  root.add(courseDetails(track));
  return root;
}
