import * as THREE from 'three';
export const ATMOSPHERES={
 forest:{top:'#2376ba',horizon:'#d4e6ec',sun:'#fff3cd',low:'#96b3a5'},
 alpine:{top:'#286fbc',horizon:'#dcecf3',sun:'#fff8e4',low:'#a8bfcc'},
 harbor:{top:'#3676b6',horizon:'#f0d0b1',sun:'#ffebc2',low:'#94abb4'},
 coast:{top:'#137fc4',horizon:'#d6edef',sun:'#fff4d3',low:'#93bdc6'},
 canyon:{top:'#347db5',horizon:'#f1d2b4',sun:'#ffe7bd',low:'#bb9c86'},
 desert:{top:'#358bc1',horizon:'#f4ddbc',sun:'#fff4d3',low:'#c4b092'},
 night:{top:'#07132d',horizon:'#355279',sun:'#edf4ff',low:'#293e56'},
};

/** Continuous equirectangular sky, built once per circuit without external media. */
export function skyTexture(theme,variant=0){
 const a=ATMOSPHERES[theme]??ATMOSPHERES.forest,c=document.createElement('canvas');c.width=2048;c.height=1024;
 const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,1024);
 g.addColorStop(0,a.top);g.addColorStop(.24,a.top);g.addColorStop(.50,a.horizon);g.addColorStop(.57,a.low);g.addColorStop(1,a.low);ctx.fillStyle=g;ctx.fillRect(0,0,2048,1024);
 let seed=108+variant;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const night=theme==='night',sx=420+variant*61%850,sy=night?245:335;
 if(night)for(let i=0;i<250;i++){ctx.globalAlpha=.2+rnd()*.6;ctx.fillStyle='#eff7ff';ctx.beginPath();ctx.arc(rnd()*2048,rnd()*420,.35+rnd()*.65,0,Math.PI*2);ctx.fill();}
 ctx.globalAlpha=1;
 const glow=ctx.createRadialGradient(sx,sy,4,sx,sy,190);glow.addColorStop(0,a.sun+'bb');glow.addColorStop(.12,a.sun+'50');glow.addColorStop(1,a.sun+'00');ctx.fillStyle=glow;ctx.fillRect(sx-190,sy-190,380,380);
 ctx.fillStyle=a.sun;ctx.beginPath();ctx.arc(sx,sy,night?10:8,0,Math.PI*2);ctx.fill();
 // Broken layers of soft vapour replace the evenly spaced solid cloud ellipses.
 // Draw wrapped copies so the panorama seam is invisible when the camera turns.
 if(!night)for(let cluster=0;cluster<16;cluster++){
  const x=rnd()*2048,y=120+rnd()*285,spread=55+rnd()*130;
  for(let puff=0;puff<16;puff++){
   const px=x+(rnd()-.5)*spread*2,py=y+(rnd()-.5)*15,r=9+rnd()*23;
   for(const shift of [-2048,0,2048]){
    ctx.save();ctx.translate(px+shift,py);ctx.scale(2.5,1);
    const cloud=ctx.createRadialGradient(0,0,0,0,0,r);cloud.addColorStop(0,'rgba(255,254,247,.12)');cloud.addColorStop(.5,'rgba(247,251,255,.055)');cloud.addColorStop(1,'rgba(247,251,255,0)');ctx.fillStyle=cloud;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
   }
  }
 }
 // Atmospheric mountain layers have an irregular continuous profile. Coast and
 // harbor keep their distant sea horizon open.
 if(!['coast','harbor'].includes(theme))for(let layer=0;layer<3;layer++){
  const amplitude=theme==='alpine'?65:theme==='canyon'?34:18;
  ctx.fillStyle=a.low;ctx.globalAlpha=.20+layer*.16;ctx.beginPath();ctx.moveTo(0,560);
  for(let x=0;x<=2048;x+=4){
   const angle=x/2048*Math.PI*2,phase=variant*.7+layer*1.7;
   const ridge=Math.abs(Math.sin(angle*3+phase))*.4+Math.abs(Math.sin(angle*7+phase*.8))*.27+Math.abs(Math.sin(angle*13+phase*1.2))*.2+Math.abs(Math.sin(angle*29+phase))*.09+Math.abs(Math.sin(angle*53+phase))*.04;
   ctx.lineTo(x,515+layer*8-ridge*amplitude*(1-layer*.15));
  }
  ctx.lineTo(2048,650);ctx.lineTo(0,650);ctx.fill();
 }
 ctx.globalAlpha=1;
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
}
