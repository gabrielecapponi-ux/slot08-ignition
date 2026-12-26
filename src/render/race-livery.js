import * as THREE from 'three';

// One shared, mipmapped decal atlas for all nine bodies and both render profiles.
const atlas=new THREE.Texture();let loading;
export const raceLiveryAtlas=()=>atlas;
export function prepareRaceLivery(){
 if(typeof document==='undefined')return Promise.resolve(null);
 if(!loading)loading=new THREE.TextureLoader().loadAsync(new URL('../../assets/liveries48/race-decals.webp?v=48.0.0',import.meta.url).href).then(map=>{
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.name='SLOT08 shared race markings';atlas.copy(map);atlas.needsUpdate=true;map.dispose();return atlas;
 }).catch(error=>{loading=null;throw error;});
 return loading;
}
const cache=new WeakMap();
const white=new THREE.Color('#ffffff');
const palettes=[['#fff4d8','#ff481a'],['#18222b','#00c6ed'],['#ffffff','#ffbf16'],['#ffffff','#e43029'],['#fff5dc','#174990'],['#ffffff','#1b956e'],['#20242b','#ffad25'],['#ffffff','#e72032'],['#101923','#06d4d7']];

// Clip stickers against the actual painted triangles. They inherit the same
// curved surface/normals: no rectangular cards across intakes, windows or air.
function clip(vertices,axis,bound,greater){
 const result=[];
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length],insideA=greater?a[axis]>=bound:a[axis]<=bound,insideB=greater?b[axis]>=bound:b[axis]<=bound;
  if(insideA)result.push(a);
  if(insideA!==insideB){const t=(bound-a[axis])/(b[axis]-a[axis]),p={};for(const k of Object.keys(a))p[k]=a[k]+(b[k]-a[k])*t;result.push(p);}
 }
 return result;
}
function patches(id,decal,hubY=.033,roof,excludeRoof=false){
 const list=[],[main,accent]=palettes[id]??palettes[0];
 const top=(x,z,length,width,tile,color='#ffffff')=>list.push({center:[x,0,z],u:[0,0,-1],v:[-1,0,0],normal:[0,1,0],width,height:length,tile,color});
 const side=(sign,x,y,width,height,tile,color='#ffffff')=>list.push({center:[x,y+hubY-.033,0],u:[sign,0,0],v:[0,1,0],normal:[0,0,sign],width,height,tile,color});
 // The selected paint remains visible around authored stripes; cosmetic choices
 // use the same clipping path instead of stacking another generic bonnet panel.
 const roofX=roof?.center.x??-.043,roofLength=Math.min(.064,(roof?.size.x??.064)*.88);
 const style=decal||id+1,ink=decal>=8?['#a6b1b9','#ed277d','#77d4cd'][decal-8]:main;
 if(style%3===0){
  for(const z of [-.023,.023]){top(.116,z,.098,.014,26,ink);if(!excludeRoof)top(roofX,z,roofLength,.012,26,ink);}
 }else if(style%3===1){
  top(.115,0,.097,.022,26,ink);if(!excludeRoof)top(roofX,0,roofLength,.020,26,ink);
  top(.115,.016,.097,.004,26,accent);if(!excludeRoof)top(roofX,.015,roofLength,.003,26,accent);
 }else{
  top(.115,-.027,.097,.024,26,ink);top(.115,-.010,.097,.004,26,accent);
  if(!excludeRoof)top(roofX,-.020,roofLength,.016,26,ink);
 }
 // Two door numbers, two team names, sill contingencies, and a bonnet sponsor.
 for(const sign of [-1,1]){
  side(sign,.032,.050,.029,.022,id);
  side(sign,-.019,.054,.056,.014,9+id);
  side(sign,0,.033,.110,.004,26,accent);
  for(let k=0;k<3;k++)side(sign,-.036+k*.027,.040,.023,.007,18+(id+k)%8);
 }
 top(.120,0,.017,.050,18+id%8);
 // The roof is absent on a Targa; clipping only painted meshes preserves its opening.
 if(!excludeRoof&&id!==6&&roof)top(roofX,0,Math.min(.028,roof.size.x*.65),Math.min(.034,roof.size.z*.65),id);
 // The roof number reads from behind, where the chase camera is.
 if(!excludeRoof&&id!==6&&roof){const number=list.at(-1);number.u=[0,0,1];number.v=[1,0,0];}
 return list;
}
export function raceLiveryGeometry(source,id=0,decal=0,{excludeRoof=false}={}){
 let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}
 const key=id+':'+decal+':'+Number(excludeRoof);
 if(variants.has(key)){const geometry=variants.get(key);variants.delete(key);variants.set(key,geometry);return geometry.clone();}
 source.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(source.matrixWorld).invert(),p=new THREE.Vector3(),n=new THREE.Vector3(),meshData=[];
 source.traverse(o=>{
  if(!o.isMesh||!o.visible||!/^GT_(body|roof)/.test(o.name)||excludeRoof&&/^GT_roof/.test(o.name)||!o.material.name.startsWith('MAT_lime_enamel'))return;
  const matrix=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),normals=new THREE.Matrix3().getNormalMatrix(matrix),a=o.geometry.attributes.position,na=o.geometry.attributes.normal,index=o.geometry.index,vertices=[];
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(matrix);if(na)n.fromBufferAttribute(na,i).applyMatrix3(normals).normalize();else n.set(0,1,0);vertices.push({x:p.x,y:p.y,z:p.z,nx:n.x,ny:n.y,nz:n.z});}
  meshData.push({vertices,index,count:index?.count??a.count});
 });
 const roofBounds=new THREE.Box3();source.traverse(o=>{if(o.isMesh&&/^GT_roof(?:_\d+)?$/.test(o.name))roofBounds.expandByObject(o);});
 const roof=roofBounds.isEmpty()?null:{center:source.worldToLocal(roofBounds.getCenter(new THREE.Vector3())),size:roofBounds.getSize(new THREE.Vector3())};
 const tyreBounds=new THREE.Box3();source.traverse(o=>{if(o.isMesh&&/^GT_tyre/.test(o.name))tyreBounds.expandByObject(o);});
 const hubY=tyreBounds.isEmpty()?.033:source.worldToLocal(tyreBounds.getCenter(new THREE.Vector3())).y;
 const pos=[],norm=[],uv=[],colors=[],clearance=.00010;
 for(const patch of patches(id,decal,hubY,roof,excludeRoof)){
  const tint=new THREE.Color(patch.color),normal=patch.normal,tc=patch.tile%8,tr=Math.floor(patch.tile/8);
  // Inset atlas coordinates by one texel to exclude neighbouring mip gutters.
  const u0=(tc*256+1)/2048,v0=1-(tr*128+127)/1024,uw=254/2048,vh=126/1024;
  for(const mesh of meshData)for(let i=0;i<mesh.count;i+=3){
   let tri=[];
   for(let j=0;j<3;j++){
    const a=mesh.vertices[mesh.index?mesh.index.getX(i+j):i+j],dx=a.x-patch.center[0],dy=a.y-patch.center[1],dz=a.z-patch.center[2];
    tri.push({...a,u:(dx*patch.u[0]+dy*patch.u[1]+dz*patch.u[2])/patch.width+.5,v:(dx*patch.v[0]+dy*patch.v[1]+dz*patch.v[2])/patch.height+.5});
   }
   if(tri.every(a=>a.u<0)||tri.every(a=>a.u>1)||tri.every(a=>a.v<0)||tri.every(a=>a.v>1))continue;
   if(tri.reduce((sum,a)=>sum+a.nx*normal[0]+a.ny*normal[1]+a.nz*normal[2],0)<1.2)continue;
   for(const [axis,bound,greater] of [['u',0,true],['u',1,false],['v',0,true],['v',1,false]]){tri=clip(tri,axis,bound,greater);if(tri.length<3)break;}
   for(let k=1;k<tri.length-1;k++)for(const a of [tri[0],tri[k],tri[k+1]]){
    n.set(a.nx,a.ny,a.nz).normalize();pos.push(a.x+n.x*clearance,a.y+n.y*clearance,a.z+n.z*clearance);norm.push(n.x,n.y,n.z);uv.push(u0+a.u*uw,v0+a.v*vh);colors.push(tint.r,tint.g,tint.b);
   }
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 // These CPU-only templates are never installed directly. Bound their memory
 // when a phone browses every paint/decal combination across the whole fleet.
 g.computeBoundingSphere();
 if(variants.size>=4){const oldest=variants.keys().next().value;variants.get(oldest).dispose();variants.delete(oldest);}
 variants.set(key,g);return g.clone();
}
export function addRaceLivery(root,car,look,source=root,options={}){
 const geometry=raceLiveryGeometry(source,car.chassis??0,look.decal??0,options);
 const material=new THREE.MeshPhysicalMaterial({name:'MAT_factory_livery48',color:white,vertexColors:true,map:atlas??null,metalness:0,roughness:.29,clearcoat:.92,clearcoatRoughness:.10,alphaTest:.42,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,depthWrite:false});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='GT_factory_livery48';mesh.renderOrder=1;mesh.userData.surfaceDecal=true;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);return mesh;
}
