import './textures.mjs';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
/** The full design of a car, exactly as a computer downloads it. */
export const fullCar=async id=>gunzipSync(await readFile(new URL('../../assets/cars63/fleet-'+id+'.glb.gz',import.meta.url)));
export const phoneCar=async id=>gunzipSync(await readFile(new URL('../../assets/mobile-fleet/fleet-'+id+'.glb.gz',import.meta.url)));
