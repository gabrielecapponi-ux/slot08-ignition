import * as THREE from 'three';

// Original, deterministic pixel atlases. Created once per world/finish and shared
// by every instance. Pigment is sRGB; relief/roughness remain linear data.
const glyph={S:['11111','10000','10000','11111','00001','00001','11111'],L:['10000','10000','10000','10000','10000','10000','11111'],O:['01110','10001','10001','10001','10001','10001','01110'],T:['11111','00100','00100','00100','00100','00100','00100'],R:['11110','10001','10001','11110','10100','10010','10001'],U:['10001','10001','10001','10001','10001','10001','01110'],B:['11110','10001','10001','11110','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],Y:['10001','10001','01010','00100','00100','00100','00100'],'0':['01110','10011','10101','10101','11001','10001','01110'],'8':['01110','10001','10001','01110','10001','10001','01110']};
function texture(data,size,color){const t=new THREE.DataTexture(data,size,size);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
export function playgroundFinish(kind){
 const size=kind==='wood'?256:128,data=new Uint8Array(size*size*4),relief=new Uint8Array(size*size*4);
 const pixel=(x,y,rgb)=>{if(x<0||y<0||x>=size||y>=size)return;data.set([...rgb,255],((size-1-Math.floor(y))*size+Math.floor(x))*4);};
 const rect=(x,y,w,h,rgb)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixel(i,j,rgb);};
 const label=(word,x,y,scale,rgb)=>{for(const char of word){const rows=glyph[char];if(rows)rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')rect(x+i*scale,y+j*scale,scale,scale,rgb);}));x+=6*scale;}};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let rgb=[220,220,220],height=205;
  if(kind==='wood'){
   const plank=Math.floor(y/64),grain=Math.sin(y*1.7+Math.sin(x*.035+plank)*2.4)+.48*Math.sin(y*5.7+x*.012),longwave=Math.sin(x*.017+y*.21)*3;
   const seam=y%64<2,edge=y%64===2,v=seam?99:edge?230:205+[8,-7,4,-3][plank]+grain*9+longwave;rgb=[v,v*.978,v*.94];height=seam?65:edge?220:190+grain*14;
   // Repeated paired dowel marks identify assembled planks rather than noise.
   if([12,244].some(px=>Math.hypot(x-px,y%64-9)<1.6)){rgb=[104,100,92];height=85;}
  }else if(kind==='fabric'){
   const weave=((x%3===0?1:0)+(y%3===0?1:0))*8,seam=x%32<2||y%64<2,stitch=(x%32===3||x%32===29)&&y%6<3;
   const v=seam?159:stitch?230:214-weave+3*Math.sin(x*.11+y*.17);rgb=[v,v*.989,v*.955];height=seam?120:stitch?225:188-weave;
  }else if(kind==='screen'){
   const road=y>38&&Math.abs(x-64)<(y-28)*.43,v=y%3===0?.81:1;
   rgb=road?[17*v,24*v,34*v]:[10*v,(32+y*.18)*v,(66+y*.23)*v];
   if(road&&Math.abs(Math.abs(x-64)-(y-28)*.32)<1.7)rgb=[170,228,235];
   if(road&&Math.abs(x-64)<1.6&&y%16<8)rgb=[242,212,90];
  }else if(kind==='marquee')rgb=[12,25+y*.2,57+y*.3];
  else if(kind==='sideart'){
   const wave=(x+y*.6)%44;rgb=wave<9?[216,73,28]:wave<16?[245,184,48]:[22,57,99];
   if(y>96)rgb=(Math.floor(x/8)+Math.floor(y/8))%2?[225,232,224]:[20,30,44];
  }
  pixel(x,y,rgb.map(v=>Math.max(0,Math.min(255,Math.round(v)))));relief.set([height,height,height,255],((size-1-y)*size+x)*4);
 }
 if(kind==='screen'){label('READY',20,8,3,[97,222,228]);rect(48,85,32,17,[221,62,38]);rect(51,80,26,10,[221,62,38]);rect(56,83,16,6,[92,170,191]);rect(45,90,4,10,[7,12,17]);rect(79,90,4,10,[7,12,17]);}
 if(kind==='marquee'){label('TURBO',5,33,4,[248,224,142]);label('08',42,72,4,[101,219,229]);}
 if(kind==='sideart'){rect(12,21,104,64,[14,35,66]);label('SLOT',18,27,4,[226,232,224]);label('08',40,61,3,[252,194,61]);}
 return {map:texture(data,size,true),relief:['wood','fabric'].includes(kind)?texture(relief,size,false):null,size};
}
