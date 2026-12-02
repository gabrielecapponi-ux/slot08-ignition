import {EquirectangularReflectionMapping} from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';

const locations = new Set(['forest','alpine','harbor','coast','canyon','desert','night']);
export const photographicLightURL = theme => locations.has(theme)||theme==='studio'
  ? new URL('../../assets/lighting/'+theme+'.hdr',import.meta.url).href : null;

// One outdoor capture and one lazily requested studio. Old track requests may
// finish out of order: they must never relight the next circuit or leak a texture.
export class PhotographicLighting {
  constructor(onReady,loader=new HDRLoader()) {
    this.onReady=onReady;this.loader=loader;this.generation=0;
  }
  setTrack(theme) {
    if(this.theme===theme)return this.request;
    this.theme=theme;const generation=++this.generation;
    this.track?.dispose();this.track=null;
    const url=photographicLightURL(theme);
    if(!url)return this.request=Promise.resolve(null);
    return this.request=this.loader.loadAsync(url).then(texture=>{
      if(this.disposed||generation!==this.generation){texture.dispose();return null;}
      texture.mapping=EquirectangularReflectionMapping;
      this.track=texture;this.onReady?.();return texture;
    }).catch(error=>{if(!this.disposed&&generation===this.generation)console.warn('Luce HDR non disponibile',error);return null;});
  }
  prepareStudio() {
    return this.studioRequest??=this.loader.loadAsync(photographicLightURL('studio')).then(texture=>{
      if(this.disposed){texture.dispose();return null;}
      texture.mapping=EquirectangularReflectionMapping;
      this.studio=texture;this.onReady?.();return texture;
    }).catch(error=>{if(!this.disposed)console.warn('Luce studio non disponibile',error);return null;});
  }
  destroy() {this.disposed=true;++this.generation;this.track?.dispose();this.studio?.dispose();}
}
