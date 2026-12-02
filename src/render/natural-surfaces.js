/** World-anchored continuous variation. Two differently oriented colour samples
 * break the square repetition; relief and roughness keep one sample each.
 * No tile boundaries, texture allocations or extra render passes. */
export function varyTerrainSampling(material) {
  const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile=shader=>{
    previous?.(shader);
    shader.vertexShader='varying vec2 terrainPosition;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vec2 terrainWorld=(modelMatrix*vec4(position,1.0)).xz;
      terrainPosition=terrainWorld;
      vec2 terrainWarp=vec2(
        sin(terrainWorld.x*.37+cos(terrainWorld.y*.29))*.14+sin(terrainWorld.y*.83+terrainWorld.x*.17)*.05,
        cos(terrainWorld.y*.41+sin(terrainWorld.x*.23))*.14+cos(terrainWorld.x*.79-terrainWorld.y*.21)*.05
      );
      #ifdef USE_MAP
        vMapUv+=terrainWarp;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv+=terrainWarp;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv+=terrainWarp;
      #endif
    `);
    shader.fragmentShader='varying vec2 terrainPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        // A non-axis-aligned second scale removes the repeated pale islands
        // from the original grass scan, without a larger photograph in memory.
        vec2 terrainOther=mat2(.7986355,-.601815,.601815,.7986355)*(vMapUv*.763)+vec2(.37,.61);
        float terrainMix=.5+.18*sin(terrainPosition.x*.63+cos(terrainPosition.y*.41))
          +.12*cos(terrainPosition.y*.73-terrainPosition.x*.23);
        vec4 terrainColor=mix(texture2D(map,vMapUv),texture2D(map,terrainOther),terrainMix);
        #ifdef DECODE_VIDEO_TEXTURE
          terrainColor=sRGBTransferEOTF(terrainColor);
        #endif
        diffuseColor*=terrainColor;
      #endif
    `);
  };
  const key=priorKey?.()??'';
  material.customProgramCacheKey=()=>key+'|natural-ground-v3';
  material.needsUpdate=true;return material;
}
