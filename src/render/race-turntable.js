import {DEFAULT_APPEARANCE, effectiveParts} from '../game/workshop.js';
import {satin63} from '../game/paints63.js';

export const RACE_SPRITE_METRES=.48;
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
  // The two old upgraded turntables contain the retired worldkit shapes.
  // Custom cars must rasterize their actual installed v40 meshes.
  return null;
}

export class RaceTurntable{
  constructor(onReady,{tileWidth=320,maxTiles=64}={}){
    this.onReady=onReady;this.width=tileWidth;this.height=Math.round(tileWidth*height/width);this.maxTiles=maxTiles;this.sheets=new Map();this.requests=new Map();this.pilots=new WeakMap();this.tiles=new Map();
  }

  forCar(car){
    if(!this.pilots.has(car))this.pilots.set(car,raceSheet(car));
    return this.pilots.get(car);
  }

  load(sheet){
    if(sheet===null||typeof Image==='undefined')return;
    if(!this.sheets.has(sheet)){
      const image=new Image();
      let resolve;const promise=new Promise(done=>{resolve=done;});this.requests.set(sheet,{promise,resolve});
      image.onload=()=>{resolve(image);this.onReady?.();};image.onerror=()=>resolve(null);
      image.src=new URL('../../assets/race-fleet/fleet-'+sheet+'.webp?v=63.0.0',import.meta.url).href;
      this.sheets.set(sheet,image);
    }
    return this.sheets.get(sheet);
  }

  async ready(sheet){
    const image=this.load(sheet);if(!image)return null;
    const loaded=await this.requests.get(sheet).promise;
    if(loaded?.decode)await loaded.decode().catch(()=>{});
    return loaded?.naturalWidth?loaded:null;
  }

  retain(cars){
    const used=new Set(cars.map(car=>this.forCar(car)).filter(sheet=>sheet!==null));
    for(const [sheet,image]of this.sheets)if(!used.has(sheet)){
      image.onload=image.onerror=null;image.src='';this.requests.get(sheet)?.resolve(null);this.requests.delete(sheet);this.sheets.delete(sheet);
    }
    const paints=new Set(cars.map(car=>this.forCar(car)+'/'+(car.color??DEFAULT_APPEARANCE.paint)));
    for(const key of this.tiles.keys())if(!paints.has(key.slice(0,key.lastIndexOf('/'))))this.tiles.delete(key);
  }

  tile(car,yaw){
    const sheet=this.forCar(car),source=this.load(sheet);
    if(!source?.complete||!source.naturalWidth)return;
    const index=raceBearing(yaw),color=car.color??DEFAULT_APPEARANCE.paint,key=sheet+'/'+color+'/'+index;
    let tile=this.tiles.get(key);
    if(tile){
      this.tiles.delete(key);this.tiles.set(key,tile);return tile;
    }
    tile=document.createElement('canvas');tile.width=this.width;tile.height=this.height;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,index%columns*width,Math.floor(index/columns)*height,width,height,0,0,this.width,this.height);
    const pixels=ctx.getImageData(0,0,this.width,this.height),data=pixels.data,paint=parseInt(satin63(color).slice(1),16);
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
    // Prepared mobile grid: at most 192 frames of 192×130, under 19 MiB.
    if(this.tiles.size>=this.maxTiles)this.tiles.delete(this.tiles.keys().next().value);
    this.tiles.set(key,tile);return tile;
  }

  destroy(){
    for(const [sheet,source]of this.sheets){source.onload=source.onerror=null;source.src='';this.requests.get(sheet)?.resolve(null);}
    this.requests.clear();
    this.tiles.clear();this.sheets.clear();
  }
}
