// Poly Haven location plates are prepared in blender/race_environments.py.
const locations = new Set(['forest', 'alpine', 'coast', 'harbor', 'canyon', 'desert', 'night']);

export function hasLocationPhoto(theme) {
  return locations.has(theme);
}

export function biomePhoto(theme) {
  const file = hasLocationPhoto(theme) ? 'location-' + theme : {orion:'moon', solar:'space'}[theme];
  return file ? new URL('../../assets/biomes/' + file + '.webp?v=37.0.0', import.meta.url).href : null;
}
