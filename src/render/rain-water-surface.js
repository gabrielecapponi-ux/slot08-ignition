import * as THREE from 'three';
import {surfaceMaterial} from './surface-materials.js';

/** A single preallocated draw for all runoff cells. Geometry follows the road
 * rather than a world-horizontal overlay; portal and upper-deck masks are baked
 * before compilation. Only two bounded scalar attributes change afterwards. */
export class RainWaterSurface {
 constructor(track){
  this.water=track.rainWater;this.version=-1;
  if(!this.water)throw new Error('RainWater must be prepared before its surface');
  const water=this.water,position=[],uv=[],phase=[],color=[],indices=[],cellIds=[];
  const lanes=water.lanes,steps=Math.max(2,Math.min(10,Math.ceil(water.spacing/.35)));
  for(let cell=0;cell<water.count;cell++){
   if(!water.exposed[cell])continue;
   const station=Math.floor(cell/lanes),lane=cell%lanes,start=station*water.spacing;
   const shade=new THREE.Color('#202c2f'),seed=((cell*97)%257)/257;
   for(let j=0;j<steps;j++){
    const from=start+j/steps*water.spacing,to=start+(j+1)/steps*water.spacing;
    const middle=track.pose((from+to)*.5,lane);
    if(!water.isExposed((from+to)*.5,middle.x,middle.y,middle.z))continue;
    const base=position.length/3;
    for(const [distance,side,v]of [[from,-1,0],[from,1,1],[to,-1,0],[to,1,1]]){
     const p=track.pose(distance,lane),across=side*water.laneWidth*.47;
     // Remaining within a lane prevents water polygons crossing gaps/forks.
     position.push(p.x+p.nx*across*Math.cos(p.bank||0),p.z-across*Math.sin(p.bank||0)+.079,p.y+p.ny*across*Math.cos(p.bank||0));
     uv.push((distance-start)/water.spacing,v);phase.push(seed);color.push(shade.r,shade.g,shade.b);cellIds.push(cell);
    }
    indices.push(base,base+2,base+1,base+1,base+2,base+3);
   }
  }
  const geometry=new THREE.BufferGeometry();
  for(const [key,data,size]of [['position',position,3],['uv',uv,2],['surfacePhase',phase,1],['color',color,3]])geometry.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  this.depth=new THREE.BufferAttribute(new Float32Array(cellIds.length),1).setUsage(THREE.DynamicDrawUsage);
  this.wetness=new THREE.BufferAttribute(new Float32Array(cellIds.length),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('waterDepth',this.depth);geometry.setAttribute('waterWetness',this.wetness);geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  this.cells=Uint16Array.from(cellIds);
  const material=surfaceMaterial('water'),prepare=material.onBeforeCompile;
  material.name='Accumulo meteorico e deflusso';material.opacity=.76;
  material.onBeforeCompile=shader=>{
   prepare(shader);
   shader.vertexShader='attribute float waterDepth;attribute float waterWetness;varying float vWaterDepth;varying float vWaterWetness;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterDepth=waterDepth;vWaterWetness=waterWetness;');
   shader.fragmentShader='varying float vWaterDepth;varying float vWaterWetness;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    vec2 puddleUv=vSurfaceUv*2.0-1.0;
    float outline=max(abs(puddleUv.x)*.91,abs(puddleUv.y))+.07*sin(puddleUv.x*11.0+vSurfacePhase*12.0)+.04*cos(puddleUv.y*16.0+vSurfacePhase*9.0);
    float spread=mix(.12,1.02,smoothstep(.04,2.4,vWaterDepth));
    float pool=(1.0-smoothstep(spread-.14,spread+.035,outline))*smoothstep(.035,.65,vWaterDepth);
    float film=vWaterWetness*.09*(1.0-smoothstep(.80,1.0,abs(puddleUv.y)));
    diffuseColor.a*=max(pool*.86,film);
    if(diffuseColor.a<.004)discard;
    #include <alphatest_fragment>`);
  };
  material.customProgramCacheKey=()=> 'slot08-runoff-water-v41';
  this.mesh=new THREE.Mesh(geometry,material);this.mesh.name='Acqua meteorica nelle zone basse';this.mesh.receiveShadow=true;
  this.update();
 }
 update(){
  if(this.version===this.water.version)return false;
  this.version=this.water.version;
  for(let i=0;i<this.cells.length;i++){const cell=this.cells[i];this.depth.array[i]=this.water.depthMM[cell];this.wetness.array[i]=this.water.wetness[cell];}
  this.depth.needsUpdate=true;this.wetness.needsUpdate=true;return true;
 }
 destroy(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
