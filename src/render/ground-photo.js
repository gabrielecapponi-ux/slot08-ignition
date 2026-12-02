import {scanImage,terrainName,terrainScale} from './terrain-scans.js';

const patterns=new WeakMap(),shoulders=new Map();
function pattern(ctx,key,image){
  if(!image||!ctx.createPattern)return null;
  let cache=patterns.get(ctx);
  if(!cache){cache=new Map();patterns.set(ctx,cache);}
  if(!cache.has(key))cache.set(key,ctx.createPattern(image,'repeat'));
  return cache.get(key);
}

// Intersect rays with the horizontal ground plane. Subdividing scan bands preserves lateral parallax
// without the two broad affine panels that stretched near-screen ground.
export function drawGroundPhoto(ctx,theme,w,h,cx,cy,focal,pitch,eyeX,eyeY,height,tx,ty){
  const name=terrainName(theme),image=scanImage(name);
  const texture=pattern(ctx,name,image);
  if(!texture?.setTransform)return;
  const sin=Math.sin(pitch),cos=Math.cos(pitch),horizon=cy-focal*Math.tan(pitch);
  const first=Math.max(0,Math.floor(horizon+h*.045));
  if(first>=h)return;
  const texel=terrainScale(theme)/image.naturalWidth;
  // The ray pyramid changes rapidly near the horizon and slowly near the lens.
  // Increasing band height by distance below the horizon bounds stretching.
  const slopeDepth=cos/focal;
  const depthAt=y=>height/(sin-(cy-y)*slopeDepth);
  const aheadAt=(y,depth)=>depth*(cos+(cy-y)*sin/focal);
  ctx.fillStyle=texture;
  for(let top=first;top<h;){
    const step=Math.max(2,Math.ceil((top-horizon)*.072));
    const bottom=Math.min(h,top+step),middle=(top+bottom)*.5;
    const near=depthAt(bottom),far=depthAt(top),depth=depthAt(middle);
    const start=aheadAt(top,far),along=(aheadAt(bottom,near)-start)/(bottom-top);
    const lateral=depth/focal,delta=(near-far)/(focal*(bottom-top));
    ctx.globalAlpha=Math.min(1,Math.max(0,(middle-horizon-h*.045)/(h*.17)));
    const columns=w>1000?4:3;
    for(let side=0;side<columns;side++){
      const left=Math.floor(side*w/columns),right=Math.floor((side+1)*w/columns);
      const dx=(left+right)*.5-cx;
      // Inverse Jacobian of the ray-plane map at the centre of this strip.
      const shear=dx*delta/(lateral*along);
      texture.setTransform({a:(ty/lateral-shear*tx)*texel,b:tx*texel/along,
        c:(-tx/lateral-shear*ty)*texel,d:ty*texel/along,
        e:cx-(eyeX*ty-eyeY*tx)/lateral+shear*(eyeX*tx+eyeY*ty+aheadAt(middle,depth)),
        f:top-(eyeX*tx+eyeY*ty+start)/along});
      ctx.fillRect(left,top,right-left,bottom-top);
    }
    top=bottom;
  }
  ctx.globalAlpha=1;
}

function shoulderImage(name){
  const scan=scanImage(name);
  if(!scan)return null;
  if(shoulders.has(name))return shoulders.get(name);
  const tile=document.createElement('canvas'),w=192,h=768;
  tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d');
  ctx.drawImage(scan,0,0,scan.width*w/h,scan.height,0,0,w,h);
  const image=ctx.getImageData(0,0,w,h),data=image.data;
  for(let y=0;y<h;y++){
    const phase=y/h*Math.PI*2;
    const edge=.79+.075*Math.sin(phase*3+.7)+.045*Math.sin(phase*11)+.027*Math.sin(phase*27);
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4,u=x/(w-1),grain=Math.imul(x+37*y,0x45d9f3b)>>>24;
      const blend=Math.min(1,Math.max(0,(edge-u+(grain/255-.5)*.10)*9));
      data[i+3]=Math.round(255*blend*blend*(3-2*blend));
      const shadow=.85+.15*Math.min(1,u*3);
      for(let c=0;c<3;c++)data[i+c]*=shadow;
    }
  }
  ctx.putImageData(image,0,0);shoulders.set(name,tile);return tile;
}
export function appendRoadVerge(shapes,track,a,b,half,project,span){
  if(!terrainName(track.theme)||a.bridge||b.bridge||a.tunnel||b.tunnel||a.loopMetric||b.loopMetric)return;
  const name=['coast','desert'].includes(track.theme)?'sand':'ballast';
  const tile=shoulderImage(name);
  if(!tile)return;
  // Keep gravel on the ground at bridge approaches. Its longitudinal UV is
  // measured in track space so banking and a rotating camera cannot slide it.
  const opacity=Math.min(1,Math.max(0,(.55-Math.max(a.z,b.z))*5));
  if(!opacity)return;
  const length=(b.s-a.s+track.length)%track.length;
  if(length<.001)return;
  for(const sign of [-1,1]){
    function edge(s,outer){
      const offset=(s.fork?.offset||0)*.5,inner=half+.026+offset;
      const width=.30+Math.min(.36,Math.abs(s.curvature||0)*.32)+.045*Math.sin(s.s*1.4+sign)+.035*Math.sin(s.s*3.1-sign*.7);
      const d=sign*(inner+(outer?width:0));
      return project(s.x+s.nx*d,s.y+s.ny*d,s.z-.025-d*Math.sin(s.bank||0));
    }
    const p=[edge(a,false),edge(b,false),edge(b,true),edge(a,true)];
    if(p.some(v=>!v)||p.every(v=>v.depth>18))continue;
    const across=tile.width,along=length*tile.height/1.8;
    const c=(p[1].x-p[0].x)/along,d=(p[1].y-p[0].y)/along;
    const v=(a.s*tile.height/1.8)%tile.height;
    shapes.push({verge:tile,points:p,span,height:-.025,depth:(p[0].depth+p[1].depth)*.5,
      opacity,uv:{a:(p[3].x-p[0].x)/across,b:(p[3].y-p[0].y)/across,c,d,e:p[0].x-c*v,f:p[0].y-d*v}});
  }
}
export function drawRoadVerge(ctx,s){
  const {width,height}=ctx.canvas;
  if(s.points.every(v=>v.x<0)||s.points.every(v=>v.x>width)||
    s.points.every(v=>v.y<0)||s.points.every(v=>v.y>height))return;
  const texture=pattern(ctx,s.verge,s.verge);
  if(!texture?.setTransform)return;
  texture.setTransform(s.uv);ctx.fillStyle=texture;ctx.globalAlpha=s.opacity;
  ctx.beginPath();ctx.moveTo(s.points[0].x,s.points[0].y);
  for(let i=1;i<4;i++)ctx.lineTo(s.points[i].x,s.points[i].y);
  ctx.closePath();ctx.fill();ctx.globalAlpha=1;
}
