import {DEFAULT_APPEARANCE, effectiveParts} from '../game/workshop.js';

const columns=6, frames=24, width=320, height=216;
const stockKeys=['wing','wheels','hood','aero','lights','exhaust'];

export function raceBearing(yaw,count=frames){
  return ((Math.round(yaw*count/(2*Math.PI))%count)+count)%count;
}

// An edited body uses the live mesh when its exact combination is absent
// from the turntable. Paint alone can always be mixed into the lacquer.
export function raceSheet(car){
  const look=effectiveParts(car),chassis=car.chassis??0;
  if(look.decal||look.glass!==DEFAULT_APPEARANCE.glass||look.seat!==DEFAULT_APPEARANCE.seat)return null;
  if(stockKeys.every(key=>look[key]===0))return String(chassis);
  if(chassis===0&&!look.wing&&!look.lights&&look.aero===2&&look.exhaust===2&&look.wheels===look.hood){
    if(look.hood===2)return '0-h4';
    if(look.hood===3)return '0-h5';
  }
  return null;
}

export class RaceTurntable{
  constructor(onReady){
    this.onReady=onReady;this.sheets=new Map();this.pilots=new WeakMap();this.tiles=new Map();
  }

  forCar(car){
    if(!this.pilots.has(car))this.pilots.set(car,raceSheet(car));
    return this.pilots.get(car);
  }

  load(sheet){
    if(sheet===null||typeof Image==='undefined')return;
    if(!this.sheets.has(sheet)){
      const image=new Image();
      image.onload=()=>this.onReady?.();
      image.src=new URL('../../assets/race-fleet/fleet-'+sheet+'.webp?v=37.0.0',import.meta.url).href;
      this.sheets.set(sheet,image);
    }
    return this.sheets.get(sheet);
  }

  tile(car,yaw){
    const sheet=this.forCar(car),source=this.load(sheet);
    if(!source?.complete||!source.naturalWidth)return;
    const index=raceBearing(yaw),color=car.color??DEFAULT_APPEARANCE.paint,key=sheet+'/'+color+'/'+index;
    let tile=this.tiles.get(key);
    if(tile){
      this.tiles.delete(key);this.tiles.set(key,tile);return tile;
    }
    tile=document.createElement('canvas');tile.width=width;tile.height=height;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,index%columns*width,Math.floor(index/columns)*height,width,height,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height),data=pixels.data,paint=parseInt(color.slice(1),16);
    // Magenta identifies the ray-traced pigment in both direct light and
    // reflections. Keep the neutral clearcoat, lenses, carbon and rims intact.
    const red=((paint>>16&255)/255)**1.42*1.92-1.62;
    const green=((paint>>8&255)/255)**1.42*1.92-.58;
    const blue=((paint&255)/255)**1.42*1.92-1.70;
    for(let i=0;i<data.length;i+=4){
      const chroma=Math.min(data[i],data[i+2])-data[i+1]-3;
      if(chroma<=0)continue;
      data[i]+=chroma*red;data[i+1]+=chroma*green;data[i+2]+=chroma*blue;
    }
    ctx.putImageData(pixels,0,0);
    // 64 RGBA frames occupy 17 MiB regardless of the number of completed races.
    if(this.tiles.size>=64)this.tiles.delete(this.tiles.keys().next().value);
    this.tiles.set(key,tile);return tile;
  }

  destroy(){
    for(const source of this.sheets.values())source.onload=null;
    this.tiles.clear();this.sheets.clear();
  }
}
