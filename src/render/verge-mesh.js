/** Slender tapered grass blades, modelled in metres. Shared by every instanced
 * roadside clump; 192 triangles replace the former broad, waist-high leaves. */
export const grassVertices=[];
export const grassIndices=[];
let seed=53471;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let blade=0;blade<32;blade++) {
  const angle=random()*Math.PI*2,radius=Math.sqrt(random())*.075;
  const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius,height=.045+random()*.072;
  const bend=.018+random()*.044,side=.0023+random()*.0034;
  const heading=angle+(random()-.5)*1.3,dx=Math.cos(heading),dz=Math.sin(heading);
  const sx=-dz*side,sz=dx*side,base=grassVertices.length/3;
  grassVertices.push(x-sx,0,z-sz,x,0,z,x+sx,0,z+sz,
    x+dx*bend*.28-sx*.55,height*.57,z+dz*bend*.28-sz*.55,
    x+dx*bend*.28,height*.61,z+dz*bend*.28,
    x+dx*bend*.28+sx*.55,height*.57,z+dz*bend*.28+sz*.55,
    x+dx*bend,height,z+dz*bend);
  // Two folded ribbons narrow to a single tip; no rectangular alpha cards.
  for(const [a,b,c] of [[0,1,3],[1,4,3],[1,2,4],[2,5,4],[3,4,6],[4,5,6]])grassIndices.push(base+a,base+b,base+c);
}
