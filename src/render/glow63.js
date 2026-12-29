import * as THREE from 'three';
import {BARRIER} from '../physics/barriers.js';
import {trackPoint} from './safety-rail.js';
import {worldLook} from './world-look53.js';

/** Light brighter than white, on an iPhone too. Safari shows HDR *pictures*, not
 * an HDR 3D canvas: so every lamp of the race wears a small HDR picture, laid
 * over the canvas and moved with it. The game itself is drawn as always.
 * Screens without HDR never load any of this. */
export const GLOW63=Object.freeze({pool:30,every:4,tints:['bianca','rossa','ambra','rosa','ciano','verde']});
/** Lamps found in the photographs of the worlds: place along the strip, height and size in degrees, tint, strength. */
export const LAMPS63=Object.freeze({
 playroom:[[.6978,11.4,3.4,'ambra',1],[.3325,24.2,3.2,'bianca',.35]],
 garden:[[.3491,7.4,2.6,'ambra',.8],[.6216,12.1,2.2,'ambra',.8]],
 seaside:[[.5747,8.3,1.8,'ambra',1]],
 orbital:[[.8784,2.3,1.6,'ambra',.9],[.3979,2.5,1.4,'ambra',.8],[.3071,7.1,1.6,'bianca',.8]],
 underwater:[[.2241,31,4,'ciano',.6],[.7329,31,4,'ciano',.6]],
 arcade:[[.3989,14.9,2.2,'ambra',1],[.0386,15.9,2.2,'ambra',1],[.6284,12.8,2.4,'ambra',1],[.0776,6.9,1.5,'bianca',.6],[.2134,25,2.2,'bianca',.8],[.7788,25.8,1.8,'bianca',.8]],
 paddock:[[.2368,15.8,2.8,'ambra',1]],
 galleon:[[.689,10.4,1.8,'ambra',.9],[.8198,.8,1.6,'ambra',.8],[.3442,.8,1.4,'bianca',.6],[.1313,1.4,1.6,'ambra',.9]]
});
export const glowScreen63=(w=globalThis)=>!!w.matchMedia?.('(dynamic-range: high)').matches&&!!w.CSS?.supports?.('dynamic-range-limit','no-limit');
/** The strip covers half a turn and repeats: every lamp hangs in two places. */
export function lampDirections63(theme){
 return (LAMPS63[theme]??[]).flatMap(([u,degrees,size,tint,power])=>[0,1].map(k=>{const a=(u+k)*Math.PI,e=degrees*Math.PI/180;return {dir:[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)],size:size*Math.PI/180,tint,power};}));
}
/** Nearest available light for a colour of the game. */
export function tintOf63(colour){
 const c=new THREE.Color(colour),h={};c.getHSL(h,THREE.SRGBColorSpace);if(h.s<.35)return 'bianca';
 const d=h.h*360;return d<14||d>=345?'rossa':d<62?'ambra':d<160?'verde':d<268?'ciano':'rosa';
}
const url=name=>new URL('../../assets/hdr63/'+name+'.png',import.meta.url).href;
export class Glow63{
 constructor(game,renderer){this.game=game;this.renderer=renderer;this.state='spento';this.tick=0;this.v=new THREE.Vector3();this.w=new THREE.Vector3();this.list=[];}
 async start(){
  if(this.state!=='spento')return this.state;this.state='avvio';
  const root=this.root=document.createElement('div');root.id='glow63';root.setAttribute('aria-hidden','true');
  this.sprites=Array.from({length:GLOW63.pool},()=>{const img=new Image(64,64);img.alt='';img.decoding='async';img.draggable=false;img.style.visibility='hidden';root.append(img);return {img,name:'',shown:false,alpha:0,key:null};});
  this.game.after(root);this.measure();this.watch=typeof ResizeObserver==='function'?new ResizeObserver(()=>this.measure()):null;this.watch?.observe(this.game);
  try{await Promise.all(GLOW63.tints.flatMap(t=>[t,t+'-tubo']).map(n=>{const i=new Image();i.src=url(n);return i.decode();}));if(this.state==='avvio')this.state='attivo';}catch(error){this.stop('non disponibile');this.reason=String(error?.message??error);}
  return this.state;
 }
 measure(){const b=this.game.getBoundingClientRect();this.width=b.width;this.height=b.height;this.root.style.cssText=`left:${this.game.offsetLeft}px;top:${this.game.offsetTop}px;width:${b.width}px;height:${b.height}px`;}
 /** Where a point of the world falls on the canvas; false behind the lens. */
 place(x,y,z,out){
  const camera=this.renderer.camera,v=this.v.set(x,y,z).applyMatrix4(camera.matrixWorldInverse),depth=-v.z;if(depth<.12)return false;
  v.applyMatrix4(camera.projectionMatrix);out.x=(v.x*.5+.5)*this.width;out.y=(.5-v.y*.5)*this.height;out.depth=depth;out.scale=this.height*.5*camera.projectionMatrix.elements[5]/depth;return true;
 }
 gather(session){
  const list=this.list;list.length=0;const r=this.renderer,camera=r.camera,at={},to={};
  const add=(key,name,x,y,w,h,power,turn=0,sx=x,sy=y)=>{if(power>.02&&x>-w&&y>-h&&x<this.width+w&&y<this.height+h)list.push({key,name,x,y,w,h,power,turn,sx,sy});};
  // Headlights and tail lights: the same places the race already draws.
  const flares=r.carLights?.flares;
  if(flares?.visible){const m=flares.instanceMatrix.array,c=flares.instanceColor.array;
   for(let i=0;i<flares.count;i++){const k=i*16,size=Math.hypot(m[k],m[k+1],m[k+2]);if(size<.022||!this.place(m[k+12],m[k+13],m[k+14],at)||at.depth>9)continue;
    const front=i%4<2,burn=c[i*3],px=Math.max(5,size*at.scale*(front?2.1:1.7));add('c'+i,front?'bianca':'rossa',at.x,at.y,px,px,front?.80:Math.min(.92,.42+burn*.20));}}
  // The arc under the player's own car, when it really burns.
  const arc=r.sparks;if(arc?.glow>.12&&this.place(arc.spot.x,arc.spot.y,arc.spot.z,at)){const px=Math.max(8,.13*at.scale);add('arco','ambra',at.x,at.y,px,px,.75*arc.glow);}
  // The two light tubes beside the player, in short overlapping pieces.
  const track=session.track,power=r.mood?.neon??0;
  if(power&&r.neon?.visible!==false){
   const look=worldLook(track.theme),names=look?.tubes??[look?.kerb?.[0]??'#ff3527',look?.kerb?.[1]??'#2f7bff'],rail=BARRIER.offset+(track.extraWidth??0)+.018,step=.55,base=session.player.distance-.35;
   for(const side of [-1,1]){const tint=tintOf63(names[side<0?0:1])+'-tubo';let last=null;
    for(let n=0;n<=8;n++){
     const s=((base+n*step)%track.length+track.length)%track.length,p=track.sample(s),open=p.airGap||p.pitOpening&&(side<0||p.pitOpening===4);
     const q=open?null:trackPoint(p,side*rail,.246,side);let now=null;if(q&&this.place(q.x,q.y,q.z,to))now={x:to.x,y:to.y,scale:to.scale};
     if(now&&last){const dx=now.x-last.x,dy=now.y-last.y,long=Math.hypot(dx,dy);if(long>9&&long<this.width*1.4)add('n'+side+n,tint,(now.x+last.x)/2,(now.y+last.y)/2,long*2,Math.max(6,.085*(now.scale+last.scale)/2),Math.min(.8,.55*power)*Math.min(1,n/2,(9-n)/3),Math.atan2(dy,dx));}
     last=now;
    }}
  }
  // The lamps of the room, exactly where the photograph has them.
  if(this.theme!==track.theme){this.theme=track.theme;this.lamps=lampDirections63(track.theme);}
  if(r.dome?.mesh.visible)for(const [i,l] of this.lamps.entries()){const e=camera.position;if(this.place(e.x+l.dir[0]*200,e.y+l.dir[1]*200,e.z+l.dir[2]*200,at)){const px=l.size*200*at.scale*1.6;add('l'+i,l.tint,at.x,at.y,px,px,.62*l.power);}}
  return list;
 }
 /** How much the picture really burns there: a lamp behind a chair gives no light. */
 burning(x,y){
  const b=this.renderer.cinema?.beacon;if(!b?.ready)return 1;
  const i=Math.floor(x/this.width*b.width),j=Math.floor((1-y/this.height)*b.height);let top=0;
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const q=i+a,w=j+c;if(q>=0&&w>=0&&q<b.width&&w<b.height)top=Math.max(top,b.data[(w*b.width+q)*4]);}
  const t=Math.min(1,Math.max(0,(top/255-.29)/.16));return t*t*(3-2*t);
 }
 frame(on,session,dt=.016){
  if(this.state!=='attivo')return;const cinema=this.renderer.cinema;if(cinema)cinema.beaconWanted=on;
  const list=on&&cinema?this.gather(session):(this.list.length=0,this.list),free=[],taken=new Map();
  for(const s of this.sprites)if(s.key&&!taken.has(s.key))taken.set(s.key,s);else free.push(s);
  if(list.length>GLOW63.pool){list.sort((a,b)=>b.power*b.w-a.power*a.w);list.length=GLOW63.pool;}
  const wanted=new Set(list.map(g=>g.key));for(const [key,s] of taken)if(!wanted.has(key)){s.key=null;s.alpha=0;free.push(s);}
  const ease=1-Math.exp(-dt*14);
  for(const g of list){
   const s=taken.get(g.key)??free.pop();if(!s)break;s.key=g.key;
   if(s.name!==g.name){s.name=g.name;s.img.src=url(g.name);}
   s.alpha+=(g.power*this.burning(g.sx,g.sy)-s.alpha)*ease;const show=s.alpha>.015;
   if(show){s.img.style.opacity=s.alpha.toFixed(3);s.img.style.transform=`translate3d(${(g.x-32).toFixed(1)}px,${(g.y-32).toFixed(1)}px,0)${g.turn?` rotate(${g.turn.toFixed(3)}rad)`:''} scale(${(g.w/64).toFixed(3)},${(g.h/64).toFixed(3)})`;}
   if(show!==s.shown){s.shown=show;s.img.style.visibility=show?'visible':'hidden';}
  }
  for(const s of free)if(s.shown){s.shown=false;s.img.style.visibility='hidden';}
 }
 stop(state='spento'){this.watch?.disconnect();this.root?.remove();if(this.renderer?.cinema)this.renderer.cinema.beaconWanted=false;this.sprites=[];this.state=state;}
}
