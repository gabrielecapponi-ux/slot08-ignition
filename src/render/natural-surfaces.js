/** World-anchored, continuous UV variation. The same warp drives all three maps;
 * no extra texture samples or larger images are needed on mobile GPUs. */
export function varyTerrainSampling(material) {
  const previous=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile=shader=>{
    previous?.(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vec2 terrainWorld=(modelMatrix*vec4(position,1.0)).xz;
      vec2 terrainWarp=vec2(
        sin(terrainWorld.x*.37+cos(terrainWorld.y*.29))* .07+sin(terrainWorld.y*.83+terrainWorld.x*.17)*.025,
        cos(terrainWorld.y*.41+sin(terrainWorld.x*.23))* .07+cos(terrainWorld.x*.79-terrainWorld.y*.21)*.025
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
  };
  const key=priorKey?.()??'';
  material.customProgramCacheKey=()=>key+'|natural-ground-warp-v2';
  material.needsUpdate=true;return material;
}
