// Photograph the verge in track coordinates. A narrow horizontal band approximates
// perspective with one affine texture lookup and one canvas draw call.
const themes=['forest','alpine','coast','desert','canyon','night','harbor'];
const tiles=new Map(),patterns=new WeakMap();
let atlas;
function groundPattern(ctx,theme){
  const index=themes.indexOf(theme);
  if(index<0||typeof Image==='undefined'||!ctx.createPattern)return;
  if(!atlas){
    atlas=new Image();
    atlas.src=new URL('../../assets/biomes/location-ground.webp',import.meta.url).href;
  }
  if(!atlas.complete||!atlas.naturalWidth)return;
  if(!tiles.has(theme)){
    const tile=document.createElement('canvas'),edge=atlas.naturalWidth/4;
    tile.width=tile.height=edge;
    tile.getContext('2d').drawImage(atlas,index%4*edge,Math.floor(index/4)*edge,edge,edge,0,0,edge,edge);
    tiles.set(theme,tile);
  }
  let entries=patterns.get(ctx);
  if(!entries){entries=new Map();patterns.set(ctx,entries);}
  if(!entries.has(theme))entries.set(theme,ctx.createPattern(tiles.get(theme),'repeat'));
  return entries.get(theme);
}

export function drawGroundPhoto(ctx,theme,w,h,cx,cy,focal,pitch,eyeX,eyeY,height,tx,ty){
  const texture=groundPattern(ctx,theme);
  if(!texture?.setTransform)return;
  const sin=Math.sin(pitch),cos=Math.cos(pitch),horizon=cy-focal*Math.tan(pitch);
  const first=Math.max(0,Math.floor(horizon+h*.055));
  if(first>=h)return;
  const band=Math.max(3,Math.ceil((h-first)/24)),texel=3.6/tiles.get(theme).width;
  const ahead=y=>{
    const ray=(cy-y)/focal;
    return height*(cos+ray*sin)/(sin-ray*cos);
  };
  ctx.fillStyle=texture;
  for(let top=first;top<h;top+=band){
    const bottom=Math.min(h,top+band),middle=(top+bottom)*.5;
    const start=ahead(top),slope=(ahead(bottom)-start)/(bottom-top);
    const depth=height/(sin-(cy-middle)/focal*cos),lateral=depth/focal;
    texture.setTransform({a:ty*texel/lateral,b:tx*texel/slope,c:-tx*texel/lateral,d:ty*texel/slope,
      e:cx-(eyeX*ty-eyeY*tx)/lateral,f:top-(eyeX*tx+eyeY*ty+start)/slope});
    ctx.globalAlpha=Math.min(1,Math.max(0,(middle-horizon-h*.05)/(h*.23)));
    ctx.fillRect(0,top,w,bottom-top);
  }
  ctx.globalAlpha=1;
}
