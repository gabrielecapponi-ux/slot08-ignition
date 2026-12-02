import {createLandscape} from '../track/landscape.js';
import {sceneryModels} from './circuit-scenery-models.js';

const layouts=new WeakMap();
const radii={stand:1.24, post:.68, lights:.30, pine:.55};
const atlasRows=Object.keys(sceneryModels);
let atlas,atlasReady;
export function prepareCircuitScenery(track){
 if(typeof Image==='undefined')return Promise.resolve(null);
 if(!atlas){
  atlas=new Image();atlasReady=new Promise(resolve=>{atlas.onload=()=>resolve(atlas);atlas.onerror=()=>resolve(null);});
  atlas.src=new URL('../../assets/circuit/facilities.webp',import.meta.url).href;
 }
 circuitScenery(track);
 return atlasReady.then(async image=>{if(image?.decode)await image.decode().catch(()=>{});return image;});
}

// The same placements, dimensions and origin drive both renderers. Terrain checks include
// parallel lanes on the far side of the bend and either branch of a split.
export function circuitScenery(track,field){
  if(layouts.has(track))return layouts.get(track);
  field??=createLandscape(track);
  const items=[],margin=track.extraWidth??0,box=track.bounds;
  function place(type,s,preferredSide,offset,scale=1){
    const size=radii[type]*scale;
    for(const shift of [0,.9,-.9,2,-2,3.4,-4.5,6.2])for(const side of [preferredSide,-preferredSide]){
      const p=track.sample(s+shift);
      if(p.tunnel||p.loopMetric||p.stuntRoll||p.fork?.offset||p.z>.36)continue;
      const d=side*(margin+offset),x=p.x+p.nx*d,y=p.y+p.ny*d;
      if(x-size<box.minX-4.5||x+size>box.maxX+4.5||y-size<box.minY-4.5||y+size>box.maxY+4.5)continue;
      if(field.distance(x,y)<size+margin+.82)continue;
      if(items.some(q=>Math.hypot(q.x-x,q.y-y)<q.size+size+.24))continue;
      const z=field.height(x,y);
      items.push({type,x,y,z,size,scale,foundationZ:z-.014,yaw:Math.atan2(-side*p.nx,-side*p.ny)});
      return;
    }
  }
  const woodland=['forest','alpine','coast'].includes(track.theme);
  const industrial=['harbor','night','orion','titan'].includes(track.theme);
  place('stand',4.7,-1,2.3);
  if(!items.length)place('stand',track.length*.27,1,2.75,.92);
  place('post',7.8,1,1.85);
  place('lights',5.4,1,1.55);
  place('lights',1.4,-1,1.72);
  place('post',track.length*.49,-1,1.72,.91);
  if(track.theme!=='forest')place('lights',track.length*.75,1,1.85);
  if(industrial){
    place('stand',track.length*.69,1,2.55,.89);
    place('lights',track.length*.40,1,1.65,1.18);
  }
  if(woodland){
    const clusters=track.theme==='coast'?2:4;
    for(let i=0;i<clusters;i++)for(let layer=0;layer<3;layer++){
      const s=track.length*(i+.34)/clusters+layer*.74;
      const scale=.68+.13*layer+.16*Math.sin(i*2.4+layer);
      place('pine',s,i%2?1:-1,2.15+layer*1.05,scale);
    }
  }
  layouts.set(track,items);
  return items;
}

export function appendCircuitScenery(shapes,track,project,focal,cameraX,cameraY,width,height){
  if(typeof Image==='undefined')return;
  if(!atlas)prepareCircuitScenery(track);
  if(!atlas.complete||!atlas.naturalWidth)return;
  for(const item of circuitScenery(track)){
    const m=sceneryModels[item.type],p=project(item.x,item.y,item.z+m.center*item.scale);
    if(!p||p.depth<.6||p.depth>42)continue;
    const size=m.span*item.scale*focal/p.depth,x=p.x-size/2,y=p.y-size/2;
    if(x>width||x+size<0||y>height||y+size<0||size<3)continue;
    const yaw=Math.atan2(cameraX-item.x,cameraY-item.y)-item.yaw;
    const column=(Math.round(yaw*4/Math.PI)%8+8)%8;
    shapes.push({scenery:true,x,y,size,column,row:atlasRows.indexOf(item.type),depth:p.depth,
      foot:project(item.x,item.y,item.z+.009),shadow:item.size*focal/p.depth});
  }
}

export function drawCircuitScenery(ctx,s){
  const cell=atlas.naturalWidth/8;
  if(s.foot){
    ctx.fillStyle='rgba(22,27,23,.22)';
    ctx.beginPath();ctx.ellipse(s.foot.x,s.foot.y,s.shadow*.92,s.shadow*.17,0,0,Math.PI*2);ctx.fill();
  }
  // Canvas uses the opposite lateral screen axis to the Blender camera.
  ctx.save();ctx.translate(s.x+s.size,s.y);ctx.scale(-1,1);
  ctx.drawImage(atlas,s.column*cell,s.row*cell,cell,cell,0,0,s.size,s.size);
  ctx.restore();
}
