// Poly Haven location plates are prepared in blender/race_environments.py.
const locations = new Set(['forest', 'alpine', 'coast', 'harbor', 'canyon', 'desert', 'night']);

export function hasLocationPhoto(theme) {
  return locations.has(theme);
}

export function biomePhoto(theme,{compact=false}={}) {
  const file = hasLocationPhoto(theme) ? 'location-' + theme : {orion:'moon', solar:'space'}[theme];
  // Fictional plates already ship at 2K; real 4K photographs have 2K mobile copies.
  const folder=compact&&hasLocationPhoto(theme)?'mobile/':'';
  return file ? new URL('../../assets/biomes/' + folder + file + '.webp?v=38.0.0', import.meta.url).href : null;
}
