import {environmentRules} from '../track/environment-rules.js';

// A puff expands into the air while its density fades. It never shrinks back
// into a bead at the end of its life. The same envelope is used by tyre/dust FX.
export function smokeOpacity(age, duration) {
  const t = Math.max(0, Math.min(1, age / duration));
  const rise = Math.min(1, t / .12);
  return rise * rise * (3 - 2 * rise) * (1 - t) ** 1.65;
}

const smooth = t => t * t * (3 - 2 * t);
const hash = (x, y) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), u = smooth(x - ix), v = smooth(y - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** A softly lit density slice: feathered silhouette and several noise scales.
 * Generated once behind the loader; no external texture, timer, or GPU pass. */
export function smokePixels(size = 128) {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1;
    const large = noise(u * 3.2 + 11, v * 3.2 + 7);
    const medium = noise(u * 7.3 + 41, v * 7.3 + 19);
    const fine = noise(u * 15 + 71, v * 15 + 37);
    const r = Math.hypot(u + .10 * (large - .5), v + .10 * (medium - .5));
    const edge = smooth(Math.max(0, Math.min(1, (1 - r) / .42)));
    const density = Math.exp(-2.2 * r * r) * edge * (.42 + .37 * large + .15 * medium + .06 * fine);
    const light = Math.round(224 + 21 * (1 - v) / 2 + 10 * large);
    const k = 4 * (y * size + x);
    pixels[k] = pixels[k + 1] = pixels[k + 2] = light;
    pixels[k + 3] = Math.round(255 * density);
  }
  return pixels;
}

const POWDER_TYPES=new Set(['grit','dust','sand']);
const FILM_TYPES=new Set(['ice','snow','oil','leaves','water','damp']);
const ROAD=Object.freeze({atmosphere:true,smoke:true,marks:true,dust:false});
const POWDER=Object.freeze({atmosphere:true,smoke:true,marks:false,dust:true});
const SLIPPERY=Object.freeze({atmosphere:true,smoke:false,marks:false,dust:false});
const VACUUM=Object.freeze({atmosphere:false,smoke:false,marks:true,dust:false});
/** Return shared immutable profiles: no object allocation in the frame loop.
 * Loose ground produces dust; ice/oil/leaves do not become hot rubber smoke. */
export function tyreEmissionProfile(track,car){
 if(!environmentRules(track).atmosphere)return VACUUM;
 if(!track?.length)return ROAD;
 for(const zone of track.conditions??[]){
  if(zone.lane!==car.lane&&zone.lane!==car.change?.to)continue;
  const distance=((car.distance-zone.start)%track.length+track.length)%track.length;
  if(distance>zone.length)continue;
  if(POWDER_TYPES.has(zone.type))return POWDER;
  if(FILM_TYPES.has(zone.type))return SLIPPERY;
 }
 return ROAD;
}
