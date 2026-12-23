import * as THREE from 'three';
import { hasLocationPhoto } from '../track/photo-biomes.js';
import { drawSector } from '../track/sectors.js';
export const ATMOSPHERES={
 titan:{top:'#497684',horizon:'#b8ebe4',sun:'#ffe4b1',low:'#658893'},
 orion:{top:'#292f64',horizon:'#afc3ea',sun:'#e4deff',low:'#646489'},
 solar:{top:'#883c5f',horizon:'#ffc086',sun:'#fff1a6',low:'#a46b63'},
 forest:{top:'#347b92',horizon:'#d4e9c6',sun:'#fff2b3',low:'#6b8c72'},
 alpine:{top:'#3974ad',horizon:'#e5f1f0',sun:'#ffffff',low:'#90acbd'},
 harbor:{top:'#466aa4',horizon:'#f4b993',sun:'#ffe7ab',low:'#667e9b'},
 coast:{top:'#1985b5',horizon:'#c8efe2',sun:'#fff1c2',low:'#62969b'},
 canyon:{top:'#625a99',horizon:'#f5ae79',sun:'#ffe0a3',low:'#aa766c'},
 desert:{top:'#4e9bb9',horizon:'#ffe0a5',sun:'#fff7d9',low:'#c6a77a'},
 night:{top:'#080f2c',horizon:'#354a78',sun:'#dfedff',low:'#1d2c4c'},
};
export function skyTexture(theme,variant=0,mobile=false,sector){
 const a=ATMOSPHERES[theme]??ATMOSPHERES.forest,c=document.createElement('canvas');c.width=mobile?1024:2048;c.height=mobile?512:1024;
 const ctx=c.getContext('2d');ctx.scale(c.width/2048,c.height/1024);const g=ctx.createLinearGradient(0,0,0,1024);g.addColorStop(0,a.top);g.addColorStop(.48,a.horizon);g.addColorStop(.65,a.low);g.addColorStop(1,a.low);ctx.fillStyle=g;ctx.fillRect(0,0,2048,1024);
 let seed=108+variant;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 if(theme==='night')for(let i=0;i<260;i++){ctx.globalAlpha=.3+rnd()*.65;ctx.fillStyle='#eff7ff';ctx.beginPath();ctx.arc(rnd()*2048,rnd()*420,.7+rnd()*1.2,0,Math.PI*2);ctx.fill();}
 ctx.globalAlpha=1;const sx=420+variant*61%850,sy=512-1024*lightingProfile(theme,variant).altitude/Math.PI;
 const glow=ctx.createRadialGradient(sx,sy,4,sx,sy,150);glow.addColorStop(0,a.sun+'99');glow.addColorStop(1,a.sun+'00');ctx.fillStyle=glow;ctx.fillRect(sx-150,sy-150,300,300);ctx.fillStyle=a.sun;ctx.beginPath();ctx.arc(sx,sy,theme==='night'?16:25,0,Math.PI*2);ctx.fill();
 if(['orion','titan','solar'].includes(theme)){
   // The orbital body is baked once into the world panorama and its reflections.
   const x=1320+(variant%4)*66,y=244,r=theme==='titan'?105:67;
   ctx.save();ctx.translate(x,y);ctx.rotate(-.32);
   const face=ctx.createRadialGradient(-r*.48,-r*.52,1,r*.22,r*.22,r*1.32);
   face.addColorStop(0,a.sun);face.addColorStop(.49,a.horizon);face.addColorStop(.85,a.top);face.addColorStop(1,a.low);
   ctx.strokeStyle=a.horizon+'a8';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,r*1.86,r*.23,0,Math.PI,Math.PI*2);ctx.stroke();
   ctx.fillStyle=face;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
   for(let j=0;j<4;j++){ctx.lineWidth=j===1?4:1.5;ctx.beginPath();ctx.ellipse(0,0,r*(1.73+j*.055),r*(.21+j*.009),0,0,Math.PI);ctx.stroke();}
   ctx.restore();
 }else if(theme==='night'||theme==='alpine'){
   ctx.save();
   for(let x=0;x<2048;x+=3){
    const phase=x*Math.PI/1024,base=239+47*Math.sin(phase*2)+21*Math.sin(phase*5+.4);
    const length=50+36*(1+Math.cos(phase*3));
    const veil=ctx.createLinearGradient(0,base-length,0,base+9);
    veil.addColorStop(0,'#75e3ff00');veil.addColorStop(.84,theme==='night'?'#65ffcc54':'#edf8ff2b');veil.addColorStop(1,'#c1ffed00');
    ctx.fillStyle=veil;ctx.fillRect(x,base-length,3,length+9);
   }
   ctx.restore();
 }
 if(theme!=='night')for(let i=0;i<20;i++){
   const x=rnd()*2048,y=175+rnd()*207,w=45+rnd()*118,stretch=.12+rnd()*.10;
   // Feather overlapping cloud lobes. Wrap both sides of the panorama seam.
   for(let j=0;j<8;j++){
     const xx=x+(rnd()-.5)*w*1.7,yy=y+(rnd()-.5)*12,r=w*(.27+rnd()*.50);
     for(const offset of [-2048,0,2048]){
       if(xx+offset+r<0||xx+offset-r>2048)continue;
       ctx.save();ctx.translate(xx+offset,yy);ctx.scale(1,stretch);
       const vapour=ctx.createRadialGradient(0,0,0,0,0,r);vapour.addColorStop(0,'#fff8e126');vapour.addColorStop(.55,'#fff8e115');vapour.addColorStop(1,'#fff8e100');
       ctx.fillStyle=vapour;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
     }
   }
 }
 ctx.globalAlpha=1;
 // Periodic silhouettes preserve the seam as the race camera turns through 360°.
 const coastal=['coast','harbor'].includes(theme),rugged=['alpine','canyon','desert'].includes(theme);
 for(let layer=0;layer<5;layer++){
   const paint=ctx.createLinearGradient(0,380+layer*17,0,590+layer*20);
   paint.addColorStop(0,layer<2?a.low+'92':a.low);
   paint.addColorStop(1,layer<2?a.horizon+'10':a.top);
   ctx.fillStyle=paint;ctx.beginPath();ctx.moveTo(0,1024);
   for(let x=0;x<=2048;x+=4){
     const angle=x*Math.PI/1024,phase=layer*.93+variant*.36;
     const ridge=Math.abs(Math.sin(angle*3+phase)*.57+Math.cos(angle*7-phase)*.28);
     const detail=Math.sin(angle*19+phase)*.09+Math.cos(angle*37+phase)*.04;
     const height=(ridge+detail)*(rugged?100:coastal?24:63);
     ctx.lineTo(x,481+layer*23-height);
   }
   ctx.lineTo(2048,1024);ctx.closePath();ctx.fill();
 }
 if(coastal){
   const water=ctx.createLinearGradient(0,496,0,700);
   water.addColorStop(0,a.horizon+'48');water.addColorStop(1,a.top+'d4');
   ctx.fillStyle=water;ctx.fillRect(0,496,2048,528);
   ctx.fillStyle=a.sun+'35';
   for(let i=0;i<52;i++){
     const x=sx+(rnd()-.5)*(.3+i*.08)*90,y=500+i*2;
     ctx.fillRect(x,y,3+rnd()*23,1);
   }
 }
 if(theme==='forest'){
   // A distant fir line connects the miniature landscape to the sky without stretching a photo.
   for(let layer=0;layer<2;layer++){
     ctx.fillStyle=layer===0?'#537b7899':'#355951b3';
     for(let x=4;x<2048;x+=8){
       const angle=x*Math.PI/1024,y=495+layer*19+Math.sin(angle*3+variant)*13;
       const height=(7+rnd()*16)*(1+layer*.54),half=height*.29;
       ctx.beginPath();ctx.moveTo(x,y-height);
       for(const side of [1,-1]){
         const tiers=side===1?[.4,.64,.85,1]:[1,.85,.64,.4];
         for(const t of tiers){
           ctx.lineTo(x+side*half*t,y-height*(1-t));
           ctx.lineTo(x+side*half*t*.57,y-height*(1-t)-1.4);
         }
       }
       ctx.closePath();ctx.fill();
     }
   }
 }
 if(Number.isInteger(sector)&&theme!=='forest')drawSector(ctx,2048,1024,sector);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
}

// One key light supplies the only shadow map. The hemisphere and reverse fill
// retain detail inside cockpits and on the shaded faces of buildings.
const LIGHT={
 playroom:['#fff3de','#f4f4f2','#a38d71',2.25,.78,.28,38],
 garden:['#fff2dc','#d6e8ed','#71935a',2.5,.9,.30,36],
 seaside:['#fff1d2','#d2eff6','#cab17d',2.65,.96,.32,40],
 orbital:['#ffffff','#d7dde8','#a6a4a0',2.6,.72,.34,45],
 underwater:['#e9fff7','#b8e4e6','#9caa98',2.1,.78,.32,44],
 arcade:['#ffd6f4','#a9a4ff','#3b2c8a',1.9,.95,.6,52],
 paddock:['#fff4e2','#cfe6ff','#a7a5a2',2.75,.96,.34,42],
 galleon:['#ffc98a','#ffd9c4','#b98a5c',2.9,.96,.36,24],
 titan:['#ffe0b2','#a7e2e4','#759297',3.17,1.04,.40,24],
 orion:['#e4ddff','#a6bcf2','#615b80',2.65,.93,.54,33],
 solar:['#ffd38e','#ffc6be','#8e5355',3.23,1.01,.40,20],
 forest:['#fff0d9','#c0d8ed','#605442',2.55,1.04,.36,32],
 alpine:['#fff0d2','#c7e2ff','#8a9597',3.0,1.11,.43,39],
 harbor:['#ffc98e','#afc9e3','#696061',3.22,1.05,.34,24],
 coast:['#ffdea1','#b4dff2','#a39478',3.05,1.13,.37,31],
 canyon:['#ffc88d','#b7c7df','#926351',3.23,1.02,.34,26],
 desert:['#ffe3b0','#bfdbea','#a29077',3.12,1.11,.38,34],
 night:['#b6d9ff','#879bbd','#555263',1.91,.78,.53,29],
};
export function lightingProfile(theme,variant,indoors=false){
 const [key,sky,bounce,power,ambient,fill,altitude]=LIGHT[theme]??LIGHT.forest;
 const sunU=hasLocationPhoto(theme)?.32:(420+variant*61%850)/2048;
 return {key:indoors?'#ffdcab':key,sky:indoors?'#bdd2e1':sky,bounce:indoors?'#826c54':bounce,
   power:indoors?3.0:power,ambient:indoors?1.08:ambient,fill:indoors?.46:fill,
   azimuth:indoors?2.55:2*Math.PI*(sunU-.5),altitude:(indoors?33:altitude)*Math.PI/180};
}
