/** Rounds a low-polygon machined part: tubes, wheels and soft chamfers become
 * true curves, while edges sharper than `angle` stay crisp. Loop subdivision
 * with creases, on plain triangle positions. Returns new positions (no index).
 * @param {Float32Array} position @param {ArrayLike<number>|null} index */
export function refineTriangles(position,index,levels=1,angle=.84,maxTriangles=90000){
 let verts=[],tris=[];const weld=new Map(),count=index?.length??position.length/3;
 let span=0;for(let i=0;i<position.length;i++)span=Math.max(span,Math.abs(position[i]));
 const grain=1e5/(span||1);
 const id=i=>{const x=position[i*3],y=position[i*3+1],z=position[i*3+2],k=Math.round(x*grain)+','+Math.round(y*grain)+','+Math.round(z*grain);let v=weld.get(k);if(v===undefined){v=verts.length;verts.push([x,y,z]);weld.set(k,v);}return v;};
 for(let i=0;i<count;i+=3){const a=id(index?index[i]:i),b=id(index?index[i+1]:i+1),c=id(index?index[i+2]:i+2);if(a!==b&&b!==c&&a!==c)tris.push([a,b,c]);}
 const key=(a,b)=>a<b?a*4194304+b:b*4194304+a;
 const normal=([a,b,c])=>{const A=verts[a],B=verts[b],C=verts[c],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
 let sharp=null;const limit=Math.cos(angle);
 for(let level=0;level<levels&&tris.length*4<=maxTriangles;level++){
  const edges=new Map();
  tris.forEach((t,f)=>{for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],k=key(a,b);let e=edges.get(k);if(!e)edges.set(k,e={a,b,faces:[],far:[]});e.faces.push(f);e.far.push(t[(i+2)%3]);}});
  const normals=sharp?null:tris.map(normal),areas=sharp?null:tris.map(([a,b,c])=>{const A=verts[a],u=verts[b].map((x,i)=>x-A[i]),w=verts[c].map((x,i)=>x-A[i]);return Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])||1e-12;}),next=new Set(),around=verts.map(()=>[]),creases=verts.map(()=>[]);
  for(const [k,e] of edges){
   e.sharp=e.faces.length!==2||(sharp?sharp.has(k):normals[e.faces[0]].reduce((s,v,i)=>s+v*normals[e.faces[1]][i],0)<limit);
   // A chamfer is far narrower than the face it cuts; a tube has equal sides.
   if(!sharp&&!e.sharp){const [f,g]=e.faces,dot=normals[f].reduce((s,v,i)=>s+v*normals[g][i],0);if(dot<.82){const l=areas[f]/areas[g];if(l>2.2||l<.45)e.sharp=true;}}
   around[e.a].push(e.b);around[e.b].push(e.a);if(e.sharp){creases[e.a].push(e.b);creases[e.b].push(e.a);}
  }
  const moved=verts.map((v,i)=>{
   const c=creases[i],n=around[i].length;
   if(c.length===2){
    const p=verts[c[0]],q=verts[c[1]],u=p.map((x,j)=>x-v[j]),w=q.map((x,j)=>x-v[j]);
    const turn=(u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/((Math.hypot(...u)*Math.hypot(...w))||1);
    // A long side meeting a short chamfer is a cut corner, not a curve.
    const lu=Math.hypot(...u),lw=Math.hypot(...w);
    return turn>-.6||Math.max(lu,lw)>Math.min(lu,lw)*2.2?v:v.map((x,j)=>x*.75+(p[j]+q[j])*.125);
   }
   if(c.length>2||n<3)return v;
   const beta=n===3?3/16:3/(8*n);
   return v.map((x,j)=>{let s=0;for(const o of around[i])s+=verts[o][j];return x*(1-n*beta)+s*beta;});
  });
  const middle=new Map();
  for(const [k,e] of edges){
   const A=verts[e.a],B=verts[e.b],m=moved.length;
   if(e.sharp){moved.push(A.map((x,j)=>(x+B[j])/2));next.add(key(e.a,m)).add(key(e.b,m));}
   else{const C=verts[e.far[0]],D=verts[e.far[1]];moved.push(A.map((x,j)=>(x+B[j])*.375+(C[j]+D[j])*.125));}
   middle.set(k,m);
  }
  const finer=[];
  for(const [a,b,c] of tris){const x=middle.get(key(a,b)),y=middle.get(key(b,c)),z=middle.get(key(c,a));finer.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]);}
  verts=moved;tris=finer;sharp=next;
 }
 const out=new Float32Array(tris.length*9);let o=0;
 for(const t of tris)for(const i of t){const v=verts[i];out[o++]=v[0];out[o++]=v[1];out[o++]=v[2];}
 return out;
}
