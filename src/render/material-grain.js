// A four-pick 2/2 twill. Rounded tows alternate which bundle passes over the other.
export function carbonTow(x,y){
  const u=(x+y)/8,v=(y-x)/8;
  const warp=((Math.floor(u)-Math.floor(v)+64)%4)<2;
  const across=warp?u:v,along=warp?v:u;
  const crown=Math.sin(Math.PI*(across-Math.floor(across)))**.65;
  const filaments=Math.cos(2*Math.PI*across*3);
  return -22+34*crown+5*crown*filaments+5*Math.sin(along*Math.PI/2)*crown;
}
// One complete diagonal repeat, supersampled once before building the GPU mip chain.
export function carbonWeaveTile(){
  const edge=32,data=new Uint8Array(edge*edge*4);
  for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
    const warp=((Math.floor((x+y)/8)-Math.floor((y-x)/8)+64)%4)<2;
    const tow=.25*(carbonTow(x+.25,y+.25)+carbonTow(x+.75,y+.25)
                  +carbonTow(x+.25,y+.75)+carbonTow(x+.75,y+.75));
    data.set([warp?218:37,218,Math.round(165+tow*2.3),255],4*(y*edge+x));
  }
  return data;
}
// Tangent-space relief of the bundles under the smooth resin coat. The periodic
// height field gives the GPU a mipmapped normal map instead of per-pixel noise.
export function carbonNormalTile(edge=128){
  const data=new Uint8Array(edge*edge*4),step=.2;
  for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
    const u=(x+.5)/edge*32,v=(y+.5)/edge*32;
    const dx=(carbonTow(u+step,v)-carbonTow(u-step,v))*.025;
    const dy=(carbonTow(u,v+step)-carbonTow(u,v-step))*.025;
    const length=Math.hypot(dx,dy,1);
    data.set([Math.round(127.5-dx/length*127.5),Math.round(127.5-dy/length*127.5),Math.round(127.5+127.5/length),255],4*(y*edge+x));
  }
  return data;
}
// Zinc shoulders and a folded lip frame the painted retroreflective insert.
export function barrierPixel(x,y){
  const panel=x>56&&x<190&&y>43&&y<207,stripe=(x+Math.round(y*.28))%64<28;
  const grain=3*Math.cos(y*2*Math.PI*51/256)+2*Math.sin((x+3*y)*2*Math.PI/256);
  if(panel)return stripe?[241+grain,188+grain,37+grain]:[34+grain,39+grain,42+grain];
  const lip=10*Math.cos(2*Math.PI*y/64);
  return [135+grain+lip,149+grain+lip,155+grain+lip];
}
