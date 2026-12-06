// Poly Haven location plates are prepared in blender/race_environments.py.
const locations = new Set(['forest', 'alpine', 'coast', 'harbor', 'canyon', 'desert', 'night']);

export function hasLocationPhoto(theme) {
  return locations.has(theme);
}

export function biomePhoto(theme,{compact=false}={}) {
  if(theme==='arcade')return null; // The closed hall is actual geometry.
  theme=({paddock:'coast',galleon:'seaside'})[theme]??theme;
  if(theme==='garden')return new URL('../../assets/environments46/'+(compact?'mobile/':'')+'garden.webp',import.meta.url).href;
  if(['playroom','garden','seaside','orbital','underwater'].includes(theme))return new URL('../../assets/environments45/'+(compact?'mobile/':'')+theme+'.webp?v=45.0.0',import.meta.url).href;
  const file = hasLocationPhoto(theme) ? 'location-' + theme : {orion:'moon', solar:'space'}[theme];
  // Fictional plates already ship at 2K; real 4K photographs have 2K mobile copies.
  const folder=compact&&hasLocationPhoto(theme)?'mobile/':'';
  return file ? new URL('../../assets/biomes/' + folder + file + '.webp?v=38.0.0', import.meta.url).href : null;
}
