import {EquirectangularReflectionMapping} from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';

const locations = new Set(['forest','alpine','harbor','coast','canyon','desert','night']);
export const photographicLightURL = (theme,{compact=false}={}) => {
  theme=({playroom:'studio',garden:'forest',seaside:'coast',underwater:'studio',arcade:'studio',paddock:'coast',galleon:'coast'})[theme]??theme;
  return locations.has(theme)||theme==='studio' ? new URL('../../assets/lighting/'+(compact?'mobile/':'')+theme+'.hdr',import.meta.url).href : null;
};

// One outdoor capture and one lazily requested studio. Old track requests may
// finish out of order: they must never relight the next circuit or leak a texture.
export class PhotographicLighting {
  constructor(onReady,loader=new HDRLoader(),{compact=false}={}) {
    this.onReady=onReady;this.loader=loader;this.generation=0;this.compact=compact;
  }
  setTrack(theme) {
    if(this.disposed)return Promise.resolve(null);
    if(this.theme===theme)return this.request;
    this.theme=theme;const generation=++this.generation;
    this.track?.dispose();this.track=null;
    const url=photographicLightURL(theme,{compact:this.compact});
    if(!url)return this.request=Promise.resolve(null);
    return this.request=this.loader.loadAsync(url).then(texture=>{
      if(this.disposed||generation!==this.generation){texture.dispose();return null;}
      texture.mapping=EquirectangularReflectionMapping;
      this.track=texture;this.onReady?.();return texture;
    }).catch(error=>{if(!this.disposed&&generation===this.generation)console.warn('Luce HDR non disponibile',error);return null;});
  }
  prepareStudio() {
    if(this.disposed)return Promise.resolve(null);
    return this.studioRequest??=this.loader.loadAsync(photographicLightURL('studio',{compact:this.compact})).then(texture=>{
      if(this.disposed){texture.dispose();return null;}
      texture.mapping=EquirectangularReflectionMapping;
      this.studio=texture;this.onReady?.();return texture;
    }).catch(error=>{if(!this.disposed)console.warn('Luce studio non disponibile',error);return null;});
  }
  destroy() {
    if(this.disposed)return;
    this.disposed=true;++this.generation;this.track?.dispose();this.studio?.dispose();
    this.track=null;this.studio=null;this.request=null;this.studioRequest=null;
  }
}
