import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sceneryModels} from './circuit-scenery-models.js';
import {sceneryMaterial} from './scenery-surface.js';

// A three-strip bevel catches light without subdividing the broad, planar face.
function softenedBox(){
  const geometry=new THREE.BoxGeometry(1,1,1,3,3,3),radius=.018;
  const p=geometry.attributes.position,n=geometry.attributes.normal;
  const point=new THREE.Vector3(),core=new THREE.Vector3(),outward=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    for(const axis of ['x','y','z'])if(Math.abs(point[axis])<.49)point[axis]=Math.sign(point[axis])*(.5-radius);
    core.copy(point).clampScalar(-.5+radius,.5-radius);
    outward.copy(point).sub(core).normalize();
    point.copy(core).addScaledVector(outward,radius);
    p.setXYZ(i,point.x,point.y,point.z);n.setXYZ(i,outward.x,outward.y,outward.z);
  }
  return geometry;
}

// An entire circuit shares a geometry per shape and a batch per finish. Blender
// local (X,Y,Z) is mapped to world (X,Z,-Y) before applying trackside yaw.
export function circuitSceneryMeshes(sites){
  const face=new THREE.PlaneGeometry(1,1);
  const cross=face.clone().rotateY(Math.PI/2);
  const foliage=mergeGeometries([face,cross]);
  face.dispose();cross.dispose();
  const geometries={
    box:new THREE.BoxGeometry(1,1,1),
    bevel:softenedBox(),
    post:new THREE.CylinderGeometry(.5,.5,1,10),
    spray:foliage
  };
  const root=new THREE.Group(),batches=new Map(),materials=new Map();
  root.name='Club facilities';
  const base=new THREE.Object3D(),part=new THREE.Object3D();
  for(const site of sites){
    base.position.set(site.x,site.z,site.y);
    base.rotation.y=site.yaw;base.scale.setScalar(site.scale);base.updateMatrix();
    for(const [sourceShape,finish,x,y,z,sx,sy,sz,qx,qy,qz,qw] of sceneryModels[site.type].parts){
      const soft=sourceShape==='box'&&(finish==='steps'||finish==='seats'||(finish==='blue'&&sx<.2));
      const shape=soft?'bevel':sourceShape,id=shape+'-'+finish;
      if(!batches.has(id))batches.set(id,{shape,finish,matrices:[]});
      part.position.set(x,z,-y);part.scale.set(sx,sz,sy);
      part.quaternion.set(qx,qz,-qy,qw);part.updateMatrix();
      batches.get(id).matrices.push(new THREE.Matrix4().multiplyMatrices(base.matrix,part.matrix));
    }
  }
  for(const {shape,finish,matrices} of batches.values()){
    if(!materials.has(finish)){
      const material=sceneryMaterial(finish);
      if(shape==='spray'){
        material.side=THREE.DoubleSide;
        material.alphaTest=.23;
        if(typeof Image!=='undefined'){
          material.map=new THREE.TextureLoader().load(new URL('../../assets/circuit/pine-needles.webp',import.meta.url).href);
          material.map.colorSpace=THREE.SRGBColorSpace;
        }
      }
      materials.set(finish,material);
    }
    const mesh=new THREE.InstancedMesh(geometries[shape],materials.get(finish),matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    if(shape==='spray')mesh.userData.ownTexture=true;
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.name='Club '+finish;root.add(mesh);
  }
  for(const shape of Object.keys(geometries)){
    if(![...batches.values()].some(batch=>batch.shape===shape))geometries[shape].dispose();
  }
  return root;
}
