import * as THREE from 'three';
import { effectiveParts } from '../game/workshop.js';
export function addCarStyle(root,car,kit){
 const look=effectiveParts(car);
 // Capture the stock body before upgrades: roof lights or a tall wing must not
 // pull a livery away from the actual coachwork.
 root.updateMatrixWorld(true);const support=[];root.traverse(o=>{if(o.isMesh)support.push(o);});
 const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0).transformDirection(root.matrixWorld),point=new THREE.Vector3(),inverse=root.matrixWorld.clone().invert();
 for(const key of ['wing','wheels','hood','aero','lights','exhaust'])if(look[key]&&kit){
  const part=kit.clone('PART_'+key+'_'+look[key]);root.add(part);
  if(key==='lights'&&look.lights>=2&&look.lights<=5){
   ray.set(new THREE.Vector3(.01,1,0).applyMatrix4(root.matrixWorld),down);
   const hit=ray.intersectObjects(support,false)[0],offset=hit?Math.min(0,hit.point.clone().applyMatrix4(inverse).y+.0007-.128):0;
   if(offset<-.003){
    // Old kit combines roof LEDs and underglow in one mesh. Alter only the
    // high vertices in an owned copy, preserving the shared workshop asset.
    part.updateMatrixWorld(true);part.traverse(o=>{if(!o.isMesh)return;
     o.geometry=o.geometry.clone();o.userData.ownGeometry=true;const vertices=o.geometry.attributes.position,localInverse=o.matrixWorld.clone().invert();
     for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
      if(point.y<=.12)continue;point.y+=offset;point.applyMatrix4(root.matrixWorld).applyMatrix4(localInverse);vertices.setXYZ(i,point.x,point.y,point.z);
     }
     vertices.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
    });
   }
  }
 }
 if(!look.decal)return;
 const mat=new THREE.MeshStandardMaterial({color:look.decal===7?'#18242c':look.decal===3?'#f4eee1':'#f4e5ca',roughness:.4,metalness:.15});
 const add=(x,z,width,length,color)=>{
  const roof=x<.02;if(roof){x=-.014;length=Math.min(length,.048);width=Math.min(width,.05);}
  // A small tessellated skin follows the curved roof/bonnet and avoids the old
  // rigid boxes floating over the windshield at the front edge of the roof.
  const geometry=new THREE.PlaneGeometry(length,width,8,4);geometry.rotateX(-Math.PI/2);
  const position=geometry.attributes.position,baseY=roof?.105:.073;
  for(let i=0;i<position.count;i++){
   point.set(position.getX(i)+x,1,position.getZ(i)+z).applyMatrix4(root.matrixWorld);
   ray.set(point,down);const hit=ray.intersectObjects(support,false)[0];
   const surface=hit?hit.point.clone().applyMatrix4(inverse).y+.0006:baseY;
   position.setY(i,surface-baseY);
  }
  geometry.computeVertexNormals();
  const m=new THREE.Mesh(geometry,color?new THREE.MeshStandardMaterial({color,roughness:.45}):mat);m.position.set(x,baseY,z);m.userData.ownGeometry=true;m.userData.ownMaterial=true;root.add(m);
 };
 if(look.decal===1){for(const z of [-.016,.016]){add(.085,z,.009,.083);add(-.008,z,.009,.075);}}
 else if(look.decal===3){for(const [z,color]of [[-.015,'#3b9e75'],[0,'#eee8d6'],[.015,'#e85b4c']]){add(.085,z,.014,.083,color);add(-.008,z,.014,.075,color);}}
 else if(look.decal===4){for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%2===0)add(.05+i*.013,(j-1)*.014,.014,.013);}
 else if(look.decal===5){add(.085,0,.058,.08);add(-.008,0,.05,.07);}
 else if(look.decal===6){for(let i=0;i<4;i++)add(.05+i*.019,(i%2?.014:-.014),.012,.024);}
 else{add(.085,0,look.decal===7?.063:.02,.083);add(-.008,0,look.decal===7?.063:.02,.075);}
}
export function hiddenStockPart(name,look){
 if(look.wing&&/GT_(wing|rear_wing)/.test(name))return true;
 if(look.wheels&&/GT_(tyre|alloy|wheel_spoke|brake_caliper)/.test(name))return true;
 if(look.aero&&/GT_(splitter|side_skirt)/.test(name))return true;
 if(look.decal&&/GT_(roof_stripe|hood_race_stripe|roof_number)/.test(name))return true;
 return false;
}
