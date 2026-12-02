// One photographic material pair is requested per biome. Colour is sRGB.
// The companion atlas holds linear tangent normals and roughness side by side.
const biomes={forest:'woodland',alpine:'alpine',coast:'sand',desert:'ochre',canyon:'ochre',night:'service',harbor:'service'};
const requests=new Map(),surfaces=new Map();
export const terrainPeriod=2.8;
// Smaller leaf litter reads as ground cover instead of boulder-sized pale islands.
export const terrainScale=theme=>theme==='forest'?1.55:terrainPeriod;
export const terrainName=theme=>biomes[theme];
function request(name){
  if(!name||typeof Image==='undefined')return null;
  if(!requests.has(name)){
    const image=new Image();
    const promise=new Promise(resolve=>{
      image.onload=()=>resolve(image);
      image.onerror=()=>resolve(null);
    });
    requests.set(name,{image,promise});
    image.src=new URL('../../assets/biomes/ground/'+name+'.webp',import.meta.url).href;
  }
  return requests.get(name);
}
export function scanImage(name){
  const image=request(name)?.image;
  return image?.complete&&image.naturalWidth?image:null;
}
// Compatibility renderer needs only pigment, never the numerical PBR atlas.
export async function prepareTerrainImages(names){
 return Promise.all([...new Set(names.filter(Boolean))].map(async name=>{
  const image=await (request(name)?.promise??null);
  if(image?.decode)await image.decode().catch(()=>{});
  return image;
 }));
}
export function terrainLayers(name){
  if(!name||typeof Image==='undefined')return Promise.resolve(null);
  if(!surfaces.has(name)){
    const job=Promise.all([request(name).promise,request(name+'-surface').promise]).then(([color,packed])=>{
      if(!color||!packed)return null;
      const edge=packed.naturalHeight;
      function extract(column){
        const tile=document.createElement('canvas');tile.width=tile.height=edge;
        tile.getContext('2d').drawImage(packed,column*edge,0,edge,edge,0,0,edge,edge);
        return tile;
      }
      return {color,normal:extract(0),roughness:extract(1)};
    });
    surfaces.set(name,job);
  }
  return surfaces.get(name);
}
