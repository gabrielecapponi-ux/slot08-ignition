/** Depth-tested fallback for the actual GLB triangles. Centroid sorting alone
 * makes layered bodywork and glass cut through each other at oblique angles. */
export function rasterizeTriangles(image,points,faces,left=0,top=0){
 const {width:w,height:h,data}=image,depth=new Float64Array(w*h);depth.fill(Infinity);
 function triangle(f,transparent){
  const a=points[f.ia],b=points[f.ib],c=points[f.ic];
  const ax=a.x-left,ay=a.y-top,bx=b.x-left,by=b.y-top,cx=c.x-left,cy=c.y-top;
  const denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(denominator)<1e-9)return;
  const xmin=Math.max(0,Math.floor(Math.min(ax,bx,cx))),xmax=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
  const ymin=Math.max(0,Math.floor(Math.min(ay,by,cy))),ymax=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
  if(!f.rgb){const color=parseInt(f.shade.slice(1),16);f.rgb=[color>>16&255,color>>8&255,color&255];}
  const [r,g,blue]=f.rgb,alpha=f.opacity,texture=f.texture;
  const ownsEdge=(p,q)=>denominator>0?(p.y<q.y||p.y===q.y&&p.x>q.x):(q.y<p.y||q.y===p.y&&q.x>p.x);
  const edges=transparent?[ownsEdge(b,c),ownsEdge(c,a),ownsEdge(a,b)]:null;
  for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
   const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/denominator;
   const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/denominator,t=1-u-v;
   if(u< -1e-9||v< -1e-9||t< -1e-9)continue;
   if(transparent&&((Math.abs(u)<1e-9&&!edges[0])||(Math.abs(v)<1e-9&&!edges[1])||(Math.abs(t)<1e-9&&!edges[2])))continue;
   const at=y*w+x,z=u*a.z+v*b.z+t*c.z;if(z>depth[at]+1e-10)continue;
   const i=at*4;
   if(texture){
    const aw=u*(a.iw??1),bw=v*(b.iw??1),cw=t*(c.iw??1),sum=aw+bw+cw;
    const tx=(aw*f.uv[0]+bw*f.uv[2]+cw*f.uv[4])/sum,ty=(aw*f.uv[1]+bw*f.uv[3]+cw*f.uv[5])/sum;
    const px=Math.max(0,Math.min(texture.width-1,Math.floor(tx*texture.width))),py=Math.max(0,Math.min(texture.height-1,Math.floor((texture.flipY?1-ty:ty)*texture.height)));
    const sample=(py*texture.width+px)*4,rgba=texture.data;if(rgba[sample+3]<107)continue;
    const sr=r*rgba[sample]/255,sg=g*rgba[sample+1]/255,sb=blue*rgba[sample+2]/255;
    if(!transparent){data[i]=sr;data[i+1]=sg;data[i+2]=sb;data[i+3]=255;if(!f.decal)depth[at]=z;}
    else{const back=data[i+3]/255,out=alpha+back*(1-alpha),weight=back*(1-alpha);if(!out)continue;data[i]=(sr*alpha+data[i]*weight)/out;data[i+1]=(sg*alpha+data[i+1]*weight)/out;data[i+2]=(sb*alpha+data[i+2]*weight)/out;data[i+3]=out*255;}
   }else if(!transparent){depth[at]=z;data[i]=r;data[i+1]=g;data[i+2]=blue;data[i+3]=255;}
   else{
    const back=data[i+3]/255,opacity=alpha+back*(1-alpha),factor=back*(1-alpha);
    if(opacity<=0)continue;
    data[i]=(r*alpha+data[i]*factor)/opacity;data[i+1]=(g*alpha+data[i+1]*factor)/opacity;data[i+2]=(blue*alpha+data[i+2]*factor)/opacity;data[i+3]=opacity*255;
   }
  }
 }
 for(const f of faces)if(f.opacity>=1&&!f.decal)triangle(f,false);
 for(const f of faces)if(f.decal&&f.opacity>=1)triangle(f,false);
 for(const f of faces.filter(f=>f.opacity<1).sort((a,b)=>b.depth-a.depth))triangle(f,true);
 return image;
}

/** Still-only garage path: interpolate the real GLB vertex normals' lighting.
 * The race rasterizer above intentionally keeps its cheaper constant shading. */
export function rasterizeSmoothTriangles(image,points,faces,{occlusion}={}){
 const {width:w,height:h,data}=image,depth=new Float32Array(w*h);depth.fill(Infinity);
 function triangle(f,transparent){
  const a=points[f.ia],b=points[f.ib],c=points[f.ic],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
  if(!Number.isFinite(den)||Math.abs(den)<1e-9)return;
  const xmin=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),xmax=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x)));
  const ymin=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),ymax=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
  const [ca,cb,cc]=f.colors,alpha=Math.max(0,Math.min(1,f.opacity??1));
  const ownsEdge=(p,q)=>den>0?(p.y<q.y||p.y===q.y&&p.x>q.x):(q.y<p.y||q.y===p.y&&q.x>p.x);
  const edges=transparent?[ownsEdge(b,c),ownsEdge(c,a),ownsEdge(a,b)]:null;
  for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
   const u=((b.y-c.y)*(x+.5-c.x)+(c.x-b.x)*(y+.5-c.y))/den;
   const v=((c.y-a.y)*(x+.5-c.x)+(a.x-c.x)*(y+.5-c.y))/den,t=1-u-v;
   if(u< -1e-9||v< -1e-9||t< -1e-9)continue;
   if(transparent&&((Math.abs(u)<1e-9&&!edges[0])||(Math.abs(v)<1e-9&&!edges[1])||(Math.abs(t)<1e-9&&!edges[2])))continue;
   const at=y*w+x,z=u*a.z+v*b.z+t*c.z;if(z>depth[at]+1e-7)continue;
   const i=at*4,r=u*ca[0]+v*cb[0]+t*cc[0],g=u*ca[1]+v*cb[1]+t*cc[1],blue=u*ca[2]+v*cb[2]+t*cc[2];
   if(!transparent){depth[at]=z;data[i]=r;data[i+1]=g;data[i+2]=blue;data[i+3]=255;}
   else{
    const back=data[i+3]/255,out=alpha+back*(1-alpha),weight=back*(1-alpha);if(!out)continue;
    data[i]=(r*alpha+data[i]*weight)/out;data[i+1]=(g*alpha+data[i+1]*weight)/out;data[i+2]=(blue*alpha+data[i+2]*weight)/out;data[i+3]=out*255;
   }
  }
 }
 for(const f of faces)if((f.opacity??1)>=1)triangle(f,false);
 if(occlusion){
  const radius=Math.max(1,Math.min(6,occlusion.radius|0)),range=Math.max(1e-6,occlusion.depthRadius),strength=Math.max(0,Math.min(.3,occlusion.strength??.2));
  const offsets=[[radius,0],[0,radius],[radius,radius],[radius,-radius]];
  // Opposite samples cancel a plane's depth slope. Only a recess between
  // nearer surfaces is darkened; silhouettes cannot grow a dirty outline.
  for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
   const at=y*w+x,z=depth[at];if(!Number.isFinite(z))continue;let shade=0,count=0;
   for(const [dx,dy] of offsets){
    const a=depth[(y+dy)*w+x+dx],b=depth[(y-dy)*w+x-dx];
    if(!Number.isFinite(a+b)||Math.abs(z-a)>range*3||Math.abs(z-b)>range*3)continue;
    shade+=Math.max(0,Math.min(1,(z-(a+b)*.5-range*.08)/range));count++;
   }
   if(!count)continue;const factor=1-strength*shade/count,i=at*4;data[i]*=factor;data[i+1]*=factor;data[i+2]*=factor;
  }
 }
 const translucent=faces.filter(f=>(f.opacity??1)<1&&f.opacity>0);
 translucent.sort((a,b)=>(points[b.ia].z+points[b.ib].z+points[b.ic].z)-(points[a.ia].z+points[a.ib].z+points[a.ic].z));
 for(const f of translucent)triangle(f,true);
 return image;
}
