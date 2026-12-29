import {satin63} from '../game/paints63.js';
import {cameraStunt} from '../track/stunt-zones53.js';
import {appendPitChase49,pitGeometry49,railOpen49,railLift49} from './pit-canvas49.js';
import {routeSlot49} from '../track/routes49.js';
import {prepareTerrainImages,terrainName} from './terrain-scans.js';
import {surfaceFragments} from './surface-fragments.js';
import {getNextLaneGate} from '../track/lane-gate.js';
import {appendSwitchPoints} from './switch-points.js';
import {appendCircuitScenery,drawCircuitScenery,prepareCircuitScenery} from './circuit-scenery.js';
import {drawGroundPhoto,appendRoadVerge,drawRoadVerge} from './ground-photo.js';
import {CARBON_REPEAT,carbonDeckURL,GUIDE_HALF,RAIL_CENTER,RAIL_HALF,roadPaint} from './road-surface.js';
import {appendImpactChips} from './impact-canvas.js';
import {drawObstacle51} from './obstacles-canvas51.js';
import {racePose} from './race-pose.js';
import { drawSector } from '../track/sectors.js';
import { THEMES } from '../track/themes.js';
import {biomePhoto} from '../track/photo-biomes.js';
import {MOBILE_DISPLAY} from './quality.js';
const photos=new Map();
function photoImage(theme){
 const compact=typeof window!=='undefined'&&window.matchMedia?.(MOBILE_DISPLAY).matches;
 const url=biomePhoto(theme,{compact});if(!url||typeof Image==='undefined')return null;
 if(!photos.has(url)){
  const image=new Image();image.src=url;photos.set(url,image);
  // Keep the current and previous circuit only, including after WebGL fallback.
  while(photos.size>2){const [old,obsolete]=photos.entries().next().value;obsolete.src='';photos.delete(old);}
 }
 const image=photos.get(url);photos.delete(url);photos.set(url,image);return image;
}
function photoBackdrop(theme){const image=photoImage(theme);return image?.complete&&image.naturalWidth?image:null;}
export async function prepareChaseBackdrop(theme){
 const image=photoImage(theme);if(!image)return null;
 if(image.decode)await image.decode().catch(()=>{});
 else if(!image.complete)await new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true});});
 return image.naturalWidth?image:null;
}
const horizons=new Map();
const sampledRoads=new WeakMap();
// A translucent twill tile is projected with the road, so its yarns stay attached on bends.
const deckPatterns=new WeakMap();
export const CARBON_CANVAS_EDGE=256;
let twillTile,swatchReady;
function prepareTwill(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 if(!swatchReady)swatchReady=new Promise(resolve=>{
  const swatch=new Image();
  swatch.onerror=()=>resolve(null);
  swatch.onload=()=>{
   try{
    const tile=document.createElement('canvas');tile.width=tile.height=CARBON_CANVAS_EDGE;
    const ink=tile.getContext('2d');ink.drawImage(swatch,0,0,tile.width,tile.height);
    const pixels=ink.getImageData(0,0,tile.width,tile.height);
    for(let i=0;i<pixels.data.length;i+=4){
     const relief=pixels.data[i+1]-107;
     pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=relief>0?255:0;
     pixels.data[i+3]=Math.min(90,Math.abs(relief)*(relief>0?.75:1.5));
    }
    ink.putImageData(pixels,0,0);twillTile=tile;resolve(tile);
   }catch{resolve(null);}
  };
  swatch.src=carbonDeckURL;
 });
 return swatchReady;
}
export function deckPattern(ctx){
 if(!ctx.createPattern||typeof Image==='undefined')return null;
 prepareTwill();if(!twillTile)return null;
 if(!deckPatterns.has(ctx)){const pattern=ctx.createPattern(twillTile,'repeat');deckPatterns.set(ctx,pattern?.setTransform?pattern:null);}
 return deckPatterns.get(ctx);
}
export async function prepareChaseTrack(track,{yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 await Promise.all([prepareTwill(),prepareTerrainImages([terrainName(track.theme),'ballast','sand']),prepareCircuitScenery(track)]);
 pitGeometry49(track);
 const count=Math.ceil(track.length/.22);
 let road=sampledRoads.get(track);
 if(!road){road={samples:new Array(count),step:track.length/count};sampledRoads.set(track,road);}
 // Fill the sampling cache during the loading screen, in small event-loop slices.
 for(let i=0;i<count;i++){road.samples[i]??=track.sample(i*road.step);if(i%128===127)await yieldTask();}
 roadPaint(track);
}
function roadWindow(track,distance){
  let road=sampledRoads.get(track);
  if(!road){
    const count=Math.ceil(track.length/.22);
    road={samples:new Array(count),step:track.length/count};sampledRoads.set(track,road);
  }
  const first=Math.floor((distance-3.2)/road.step),count=road.samples.length;
  return i=>{
    const at=((first+i)%count+count)%count;
    return road.samples[at]??=track.sample(at*road.step);
  };
}
// Perspective race view for devices without WebGL. The road comes from the same
// sampled course as the physics, including banks, forks and elevated crossings.
export function drawChase(ctx, canvas, session, studio, alpha=1, view='chase') {
  const {width:w,height:h}=canvas, {track,player}=session;
  let p=player.crash??racePose(player,alpha), heading=p.launchAngle??p.guideAngle??p.angle;
  const subject=p;
  const local=player.pose.s,zone=cameraStunt(track,local),side=zone&&!player.crash&&local>=zone.start-1.5&&local<=zone.end+.7;
  const drone=view==='drone',covered=!!track.tunnelAt?.(player.distance,1.15);
  let reach=covered?.72:drone?.82:1.45;
  const elevation=covered?.34:drone?.70:.82;
  if(side){
    const i=Math.max(0,Math.min(Math.round((zone.end-zone.start)/zone.span)-1,Math.floor((local-zone.start)/zone.span)));
    p=track.sample(zone.axial?local:zone.start+(i+.5)*zone.span);
    reach=Math.max(4.8,3.8*h/w)*zone.radius;
    p={...p,z:p.z-(zone.axial?0:zone.radius)+reach*.22};heading=Math.atan2(-p.ny,-p.nx);
  }
  const tx=Math.cos(heading), ty=Math.sin(heading);
  const focal=Math.min(h*.97,w*1.16), pitch=side?.22:covered?.36:drone?.49:.32;
  const cosPitch=Math.cos(pitch),sinPitch=Math.sin(pitch);
  let centerX=w*.5,centerY=h*.49;
  function project(x,y,z){
    const ahead=(x-p.x)*tx+(y-p.y)*ty+reach, up=z-p.z-(side?0:elevation);
    const depth=ahead*cosPitch-up*sinPitch;
    if(depth<.12)return null;
    return {x:centerX+((x-p.x)*ty-(y-p.y)*tx)*focal/depth,
      y:centerY-(up*cosPitch+ahead*sinPitch)*focal/depth,depth};
  }
  // Keep the original look down the road. Shift the framing only as much as
  // the physical outline needs on a tight turn, a loop or a narrow viewport.
  let anchor=project(subject.x,subject.y,subject.z+.055);
  if(!anchor){p=subject;anchor=project(subject.x,subject.y,subject.z+.055);}
  const bodyRadius=.21*focal/Math.max(.22,anchor.depth-.21);
  const padX=Math.min(w*.45,w*.06+bodyRadius),padY=Math.min(h*.40,h*.08+bodyRadius);
  centerX+=Math.max(padX,Math.min(w-padX,anchor.x))-anchor.x;
  centerY+=Math.max(padY,Math.min(h-padY,anchor.y))-anchor.y;
  ctx.setTransform(1,0,0,1,0,0);
  const horizonY=Math.max(0,Math.min(h,centerY-focal*Math.tan(pitch)));
  const photo=photoBackdrop(track.theme);
  if(!photo){
    const sky=ctx.createLinearGradient(0,0,0,Math.max(1,horizonY));
    const palette=THEMES[track.theme]??THEMES.forest;
    sky.addColorStop(0,palette.sky);sky.addColorStop(.75,palette.accent);sky.addColorStop(1,palette.hill);
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizonY);
    ctx.fillStyle=palette.ground;ctx.fillRect(0,horizonY,w,h-horizonY);
  }
  if(photo){
    const period=Math.PI*w/Math.atan(w/(2*focal));
    const yaw=heading/(2*Math.PI);
    const shift=(((yaw+.5)*period-centerX)%period+period)%period;
    const photoH=Math.max(Math.PI*focal,2*(h-horizonY)),top=horizonY-photoH*.5;
    ctx.drawImage(photo,-shift,top,period,photoH);
    if(period-shift<w)ctx.drawImage(photo,period-shift,top,period,photoH);
    drawGroundPhoto(ctx,track.theme,w,h,centerX,centerY,focal,pitch,p.x-tx*reach,p.y-ty*reach,Math.max(.25,p.z+(side?0:elevation)+.12),tx,ty);
  }else if(session.meeting){
    const id=session.meeting.world;
    if(!horizons.has(id)){
      const horizon=document.createElement('canvas');horizon.width=768;horizon.height=384;
      drawSector(horizon.getContext('2d'),768,384,id);horizons.set(id,horizon);
    }
    const panorama=horizons.get(id),period=Math.max(w,h*2.4),shift=((heading/(2*Math.PI)%1+1)%1)*period;
    ctx.drawImage(panorama,-shift,0,period,h);
    if(period-shift<w)ctx.drawImage(panorama,period-shift,0,period,h);
  }
  const shapes=[],bands=new Map();
  // Join adjacent rail faces into continuous ribbons before filling. Retain
  // depth sorting in short spans where the road folds back over itself.

  let span;
  const projectedStations=new WeakMap();
  function projectRoad(s,d,height){
    let row=projectedStations.get(s);
    if(!row){
      const roll=s.stuntRoll||0,cr=Math.cos(roll),sr=Math.sin(roll),bank=Math.sin((s.bank||0)+roll);
      const ahead=(s.x-p.x)*tx+(s.y-p.y)*ty+reach,up=s.z-p.z-(side?0:elevation);
      const lateral=(s.x-p.x)*ty-(s.y-p.y)*tx,na=s.nx*tx+s.ny*ty,nl=s.nx*ty-s.ny*tx;
      row={depth:ahead*cosPitch-up*sinPitch,vertical:up*cosPitch+ahead*sinPitch,lateral,
        dd:na*cr*cosPitch+bank*sinPitch,dh:na*sr*cosPitch-cr*sinPitch,
        vd:-bank*cosPitch+na*cr*sinPitch,vh:cr*cosPitch+na*sr*sinPitch,
        ld:nl*cr,lh:nl*sr,heights:new Map()};projectedStations.set(s,row);
    }
    let offsets=row.heights.get(height);if(!offsets){offsets=new Map();row.heights.set(height,offsets);}
    if(offsets.has(d))return offsets.get(d);
    const depth=row.depth+d*row.dd+height*row.dh;
    const q=depth<.12?null:{x:centerX+(row.lateral+d*row.ld+height*row.lh)*focal/depth,
      y:centerY-(row.vertical+d*row.vd+height*row.vh)*focal/depth,depth};
    offsets.set(d,q);return q;
  }
  function strip(a,b,left,right,color,height=0,textured=false,forkSide=0,routeLane=null,endHeight=height){
    const xy=(s,d,h)=>{const shift=forkSide*(s.fork?.offset||0)/2,raw=d-shift;return projectRoad(s,(routeLane===null?raw*(s.route?.roadScale??1)*(s.landingWidth??1):routeSlot49(s,raw,routeLane))+shift,h);};
    const shift=forkSide*((b.fork?.offset||0)-(a.fork?.offset||0))*.5;
    const points=[xy(a,left,height),xy(b,left+shift,endHeight),xy(b,right+shift,endHeight),xy(a,right,height)];
    if(points.some(q=>!q))return;
    if(points.every(q=>q.x<0)||points.every(q=>q.x>w)||
       points.every(q=>q.y<0)||points.every(q=>q.y>h))return;
    const depth=(points[0].depth+points[1].depth)/2;
    if(!textured){
      const key=left+' '+right+' '+height+' '+color,previous=bands.get(key);
      if(previous?.end===a&&!a.loopMetric&&!a.stuntRoll&&!a.fork?.offset){
        previous.left.push(points[1]);previous.right.push(points[2]);
        previous.end=b;previous.depth=Math.min(previous.depth,depth);
        return;
      }
      const band={left:[points[0],points[1]],right:[points[3],points[2]],color,depth,end:b,span,height};
      bands.set(key,band);shapes.push(band);return;
    }
    const shape={points,color,depth,span,height};
    if(shape.depth>0&&shape.depth<6){
      const pixelsPerMetre=CARBON_CANVAS_EDGE/CARBON_REPEAT;
      const across=(right-left)*pixelsPerMetre,along=((b.s-a.s+track.length)%track.length)*pixelsPerMetre;
      if(along>.01){
        const xx=(points[3].x-points[0].x)/across,xy=(points[3].y-points[0].y)/across;
        const yx=(points[1].x-points[0].x)/along,yy=(points[1].y-points[0].y)/along;
        const u=(left*pixelsPerMetre)%CARBON_CANVAS_EDGE,v=(a.s*pixelsPerMetre)%CARBON_CANVAS_EDGE;
        shape.texture={a:xx,b:xy,c:yx,d:yy,e:points[0].x-xx*u-yx*v,f:points[0].y-xy*u-yy*v};
      }
    }
    shapes.push(shape);
  }
  const sample=roadWindow(track,side?zone.start-2:player.distance),half=.37+track.extraWidth;
  const selected=(player.switchQueued||player.change)?getNextLaneGate(track,player):null;
  const laneOffsets=track.lanes.map(lane=>track.laneOffset(lane));
  const wetRail=track.weather==='rain',weave=deckPattern(ctx);
  const paint=roadPaint(track);
  let a=sample(0),markIndex=paint.findIndex(m=>m.start>=a.s);
  if(markIndex<0)markIndex=paint.length;
  // A single cursor draws only markings in the visible road window.
  function paintUntil(station){
    while(markIndex<paint.length&&paint[markIndex].start<station){
      const mark=paint[markIndex++],branch=Math.sign(mark.left),shift=branch*(mark.a.fork?.offset||0)/2;
      strip(mark.a,mark.b,mark.left+shift,mark.right+shift,mark.color,.0025,false,branch);
    }
  }
  const spill=track.activeSurface;
  const fragments=spill?surfaceFragments(track,spill):[];
  let spanEnd=0;
  for(let i=1;i<=125;){
    const b=sample(i);
    if(i>=spanEnd||b.loopMetric||b.stuntRoll){
      bands.clear();spanEnd=i+(i<28?6:15);
      span={depth:0,total:0,stations:0};
    }
    const center=project(b.x,b.y,b.z);
    if(center){span.total+=center.depth;span.depth=span.total/++span.stations;}
    // Preserve near-field curvature; distant road strips span fewer screen pixels.
    const stride=i<32||b.tunnel||b.fork?.offset||b.loopMetric||b.stuntRoll?1:i<72?2:3;
    i=i===125?126:Math.min(125,i+stride);
    if(track.jump&&a.s>=track.jump.start&&a.s<track.jump.start+track.jump.length){a=b;continue;}
    appendRoadVerge(shapes,track,a,b,half,project,span);
    appendSwitchPoints(shapes,track,a.s,b.s,span,project,selected);
    const shine=(a.nx*.64+a.ny*.77)**2;
    const deckLight=8*shine+3*Math.sin(a.s*2.1)*Math.cos(a.s*.79);
    const base=Math.round((wetRail&&!a.tunnel?38:43)+deckLight);
    const deck='rgb('+base+','+(base+(wetRail?9:4))+','+(base+(wetRail?15:6))+')';
    const split=a.fork?.offset||b.fork?.offset;
    if(!split)strip(a,b,-half,half,deck,0,true);
    for(const sign of [-1,1]){
      const offset=sign*(a.fork?.offset||0)/2;
      if(split)strip(a,b,offset,offset+sign*half,deck,0,true,sign);
      strip(a,b,offset+sign*half,offset+sign*(half+.07),Math.floor(a.s/.44)%2?'#dda947':'#37414a',.045,false,sign);
    }
    for(const inside of [false,true])for(const sign of [-1,1]){
      if(inside&&!track.fork||railOpen49(a,sign,inside))continue;
      const outward=inside?-sign:sign,d=sign*((inside?.018:.415+track.extraWidth)+(a.fork?.offset||0)/2);
      const liftA=inside?railLift49(a):1,liftB=inside?railLift49(b):1;
      strip(a,b,d,d+outward*.023,'#9aa9ad',.077+(.208-.077)*liftA,false,sign,null,.077+(.208-.077)*liftB);
      strip(a,b,d,d+outward*.031,'#687781',.077+(.115-.077)*liftA,false,sign,null,.077+(.115-.077)*liftB);
    }
    if(a.tunnel&&!covered){
      const wet=['coast','titan'].includes(track.theme);
      strip(a,b,-half-.22,half+.22,Math.floor(a.s/.22)%3===0?['#9bd7d7','#a8c6eb','#dda375'][Math.floor(a.s/2)%3]:wet?'#215969':'#454950',1.15);
    }
    const bend=track.base?.hairpins?.find(t=>a.s>=t.start-1&&a.s<t.end+1);
    if(bend){
      const outer=-Math.sign(track.sample(bend.start+.12).curvature);
      strip(a,b,outer*(half+.015),outer*(half+.077),Math.floor(a.s/.18)%4===0?'#f2e8cd':bend.climb?'#cc792b':'#338e9a',.084);
    }
    const deposit=track.conditions.find(z=>(z.type==='snow'||z.type==='sand')&&a.s>=z.start&&a.s<z.start+z.length);
    if(deposit){
      const d=track.laneOffset(deposit.lane), wave=Math.sin(a.s*9)*.017;
      strip(a,b,d-.10+wave,d+.08+wave,deposit.color,.004);
    }
    if(spill&&a.s<spill.start+spill.length&&b.s>=spill.start){
      for(const fragment of fragments){
        if(fragment.station<a.s||fragment.station>=b.s)continue;
        const points=fragment.corners.map(c=>project(c.x,c.y,c.z+.017));
        if(points.every(Boolean))shapes.push({points,span,height:.017,depth:points[0].depth,color:fragment.color});
      }
    }
    if(track.weather==='rain'&&!a.tunnel&&!a.stuntRoll&&!a.loopMetric){
      const seed=Math.floor(a.s*100),d=Math.sin(seed*4.72)*half*.92;
      const t=((session.elapsed||0)*2.15+(seed*.618)%1)%1;
      const h=t<.76?1.65*(1-t/.76):.004;
      const x=a.x+d*a.nx,y=a.y+d*a.ny,z=a.z+.082-d*Math.sin(a.bank||0);
      const impact=project(x+h*.10,y,z+h);
      if(impact)shapes.push({rain:impact,t,depth:impact.depth-.003});
    }
    // The bevel catches a broad sky highlight as its bearing turns around a bend.
    if(b.s<a.s){paintUntil(track.length);markIndex=0;}
    paintUntil(b.s);
    const steel=shine>.78?(wetRail?'#e1f1f7':'#d6dfdf'):shine>.35?'#a9babf':'#91a0a7';
    for(const [routeLane,offset] of laneOffsets.entries()){
      if(a.route?.progress>=.999999&&(a.route.lanes===1?routeLane!==1:[0,3].includes(routeLane)))continue;
      const branch=Math.sign(offset),d=offset+branch*(a.fork?.offset||0)/2;
      strip(a,b,d-GUIDE_HALF,d+GUIDE_HALF,'#0b1115',.006,false,branch,routeLane);
      for(const side of [-1,1]){
        const rail=d+side*RAIL_CENTER;
        if(i<32)strip(a,b,rail-RAIL_HALF,rail+RAIL_HALF,'#59646a',.008,false,branch,routeLane);
        const crown=i<32?RAIL_HALF*.71:RAIL_HALF;
        strip(a,b,rail-crown,rail+crown,steel,.010,false,branch,routeLane);
        if(i<48){
          const rubber=d+side*.069-.024*Math.tanh(2.4*a.curvature);
          strip(a,b,rubber-.032,rubber+.032,wetRail?'#10181d50':'#11151942',.001,false,branch,routeLane);
          strip(a,b,rubber-.016,rubber+.016,'#181e2378',.002,false,branch,routeLane);
        }
      }
    }
    a=b;
  }
  appendPitChase49(shapes,track,project,player.distance);
  appendCircuitScenery(shapes,track,project,focal,p.x-tx*reach,p.y-ty*reach,w,h);
  const obstacle=track.obstacles51;
  if(obstacle&&obstacle.phase!=='idle'){
    const point=project(obstacle.x,obstacle.y,obstacle.z);
    let support=null;if(obstacle.motion==='swing'){const s=obstacle,x=s.cx+s.nx*s.side*(s.span+.35),y=s.cy+s.ny*s.side*(s.span+.35),top=s.base+.077+s.radius+s.armLength;support=[project(x,y,s.base+.08),project(x,y,top),project(s.cx,s.cy,top)];}
    if(point)shapes.push({obstacle,point,support,marker:project(obstacle.cx,obstacle.cy,obstacle.base+.083),depth:point.depth,radius:focal*obstacle.radius/point.depth});
  }
  for(const car of session.cars){
    appendImpactChips(shapes,car,project);
    const body=car.crash??racePose(car,alpha),q=project(body.x,body.y,body.z+.055);
    if(q)shapes.push({q,yaw:Math.atan2(p.y-ty*reach-body.y,p.x-tx*reach-body.x)-body.angle-Math.PI,depth:q.depth-.13,color:satin63(car.color),skid:car.skid,crash:car.crash,car});
  }
  for(const shape of shapes){
    if(!shape.car)continue;
    const gap=Math.abs(shape.car.distance-player.distance)%track.length;
    // Cars on this section sit above their own rails, including nose-to-tail packs.
    shape.foreground=shape.car===player?2:
      Math.min(gap,track.length-gap)<9&&Math.abs(shape.car.pose.z-player.pose.z)<.7?1:0;
  }
  // Paint a length of deck before its metal, including both moving branches.
  // Centroid sorting individual faces can otherwise bury long rails in short panels.
  shapes.sort((a,b)=>(a.foreground||0)-(b.foreground||0)||
    (b.span?.depth??b.depth)-(a.span?.depth??a.depth)||(a.height||0)-(b.height||0));
  for(const s of shapes){
    if(s.obstacle){drawObstacle51(ctx,s.obstacle,s.point.x,s.point.y,s.radius,s.marker,s.support);continue;}
    if(s.verge){drawRoadVerge(ctx,s);continue;}
    if(s.scenery){drawCircuitScenery(ctx,s);continue;}
    if(s.rain){
      const {x,y,depth}=s.rain,k=focal/depth;
      ctx.beginPath();ctx.strokeStyle='#c4e2f28a';ctx.lineWidth=Math.min(2,Math.max(.6,k*.002));
      if(s.t<.76){ctx.moveTo(x,y);ctx.lineTo(x+k*.005,y+k*.052);}
      else{const r=k*(.009+.046*(s.t-.76)/.24);ctx.ellipse(x,y,r,r*.28,0,0,Math.PI*2);}
      ctx.stroke();continue;
    }
    ctx.fillStyle=s.color;
    if(s.q){const {x,y,depth}=s.q,size=.194*focal/depth;
      ctx.save();ctx.translate(x,y);ctx.scale(size,size);
      ctx.fillStyle='#080f17aa';ctx.beginPath();ctx.ellipse(0,.06,.61,.12,0,0,Math.PI*2);ctx.fill();
      ctx.save();
      ctx.rotate(s.crash?(s.crash.roll||0):side?(s.car.pose.stuntRoll||-(s.car.pose.loopPitch||0)):0);
      let sprite=studio?.drawRaceCar?.(ctx,s.car,s.yaw);
      if(!sprite){
        sprite=studio?.raceSprite?.(s.car,true);
        if(sprite)ctx.drawImage(sprite,-.67,-.59,1.34,.89);
      }
      ctx.restore();
      if(!sprite){
      for(const side of [-.52,.33]){ctx.fillStyle='#101720';ctx.fillRect(side,-.22,.19,.38);}
      const lacquer=ctx.createLinearGradient(0,-.48,0,.12);lacquer.addColorStop(0,'#d9edf1');lacquer.addColorStop(.26,s.color);lacquer.addColorStop(1,'#172331');
      ctx.fillStyle=lacquer;ctx.beginPath();ctx.moveTo(-.52,.06);ctx.lineTo(-.52,-.24);ctx.lineTo(-.36,-.39);ctx.lineTo(.36,-.39);ctx.lineTo(.52,-.24);ctx.lineTo(.52,.06);ctx.fill();
      ctx.fillStyle='#172630';ctx.fillRect(-.52,-.38,1.04,.065);
      }
      if(s.skid>.18){for(const flank of [-1,1]){const drift=(s.car.distance*.83)%1,r=.29+drift*.22+s.skid*.10,x=flank*(.43+drift*.12),y=.08-drift*.12;
        const mist=ctx.createRadialGradient(x,y,0,x,y,r);mist.addColorStop(0,'#eef1efb8');mist.addColorStop(.48,'#c4c9ca43');mist.addColorStop(1,'#afb8bd00');ctx.fillStyle=mist;ctx.fillRect(x-r,y-r,r*2,r*2);}}
      if(s.crash?.wallHits || (s.skid>.26 && Math.floor(s.car.distance*22)%3<(s.skid>.48?2:1))){ctx.strokeStyle='#ffd17c';ctx.lineWidth=.028;ctx.beginPath();for(let i=0;i<6;i++){ctx.moveTo(.44,0);ctx.lineTo(.5+i*.07,-.1-Math.abs(Math.sin(i+(s.crash?.angle||s.car.distance)))*.32);}ctx.stroke();}
      ctx.restore();
      if(!sprite){ctx.fillStyle='#263641';ctx.fillRect(x-size*.32,y-size*.56,size*.64,size*.23);
      ctx.fillStyle='#ff5448';for(const side of [-.43,.23])ctx.fillRect(x+size*side,y-size*.18,size*.2,size*.09);}
    }else{ctx.beginPath();
      if(s.left){
        ctx.moveTo(s.left[0].x,s.left[0].y);
        for(let i=1;i<s.left.length;i++)ctx.lineTo(s.left[i].x,s.left[i].y);
        for(let i=s.right.length-1;i>=0;i--)ctx.lineTo(s.right[i].x,s.right[i].y);
      }else{s.points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));}
      ctx.closePath();ctx.fill();
      if(s.texture&&weave){
        weave.setTransform(s.texture);
        ctx.fillStyle=weave;ctx.globalAlpha=Math.min(1,(6-s.depth)*.45);
        ctx.fill();ctx.globalAlpha=1;
      }
    }
  }
}
