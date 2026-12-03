/** Project the eight actual model bounds; scratch is reused by the camera rig. */
export function boundsFraming(camera,bounds,matrix,scratch,out={},margin=.78){
 const tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*camera.aspect;
 let retreat=0,tangent=0;
 for(let i=0;i<8;i++){
  const x=i&1?bounds.max.x:bounds.min.x,y=i&2?bounds.max.y:bounds.min.y,z=i&4?bounds.max.z:bounds.min.z;
  scratch.set(x,y,z).applyMatrix4(matrix).applyMatrix4(camera.matrixWorldInverse);
  retreat=Math.max(retreat,scratch.z+Math.abs(scratch.x)/(tanX*margin),scratch.z+Math.abs(scratch.y)/(tanY*margin),scratch.z+camera.near+.015);
  const depth=Math.max(camera.near,-scratch.z);
  tangent=Math.max(tangent,Math.abs(scratch.y)/(depth*margin),Math.abs(scratch.x)/(depth*margin*camera.aspect));
 }
 out.retreat=retreat;out.fov=2*Math.atan(tangent)*180/Math.PI;return out;
}
