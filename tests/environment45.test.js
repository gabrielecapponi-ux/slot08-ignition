import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {createTrack} from '../src/track/catalog.js';
import {courseConditions,raceSurfaceTypes,rollRaceSurface} from '../src/track/conditions.js';
import {environmentRules,surfaceSiteClear,surfaceExposed} from '../src/track/environment-rules.js';
import {setWeather,WEATHER} from '../src/track/weather.js';
import {tyreEmissionProfile} from '../src/render/smoke-profile.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {SkidEffects}=await import('../src/render/skid-effects.js');
const flat=(theme='forest')=>({theme,index:0,variant:-1,length:100,width:.7,laneCount:2,switches:[],conditions:[],weather:'dry',
 tunnelAt:()=>null,laneOffset:lane=>lane*.29-.145,sample:s=>({s,x:s,y:0,z:0,tx:1,ty:0,nx:0,ny:1,curvature:.15,grade:0,bank:0}),
 pose(s,lane){return {...this.sample(s),y:this.laneOffset(lane)};}});
const player={id:'player',name:'Tu',distance:0,speed:0,lane:0,state:'slotted'};

test('closed rooms, dry underwater dome and vacuum reject atmospheric weather and natural leaf/water/ice spills',()=>{
 for(const theme of ['playroom','underwater','orbital'])for(const choice of Object.keys(WEATHER)){
  const t=flat(theme);t.conditions=[{type:'leaves',start:10,length:2,lane:0},{type:'water',start:20,length:2,lane:0},{type:'ice',start:30,length:2,lane:0}];
  setWeather(t,choice);assert.equal(t.weather,'dry');assert.equal(t.conditions.length,0);
  assert.ok(raceSurfaceTypes(t).every(type=>!['leaves','water','ice','snow'].includes(type)));
  if(theme!=='orbital'){assert.deepEqual(courseConditions(t),[]);assert.equal(rollRaceSurface(t,[player],player,()=>.5),null);}
 }
 assert.equal(environmentRules('underwater').atmosphere,true,'air inside the observation dome');
 assert.equal(environmentRules('orbital').atmosphere,false,'exposed lunar circuit');
});

test('garden and seaside climate stays deterministic; old dry coasts no longer contain unexplained water',()=>{
 for(const theme of ['garden','seaside']){
  const seen=new Set();for(let index=0;index<10;index++){const t=flat(theme);t.variant=index;setWeather(t,'auto');seen.add(t.weather);}
  assert.deepEqual([...seen].sort(),['dry','heat','rain']);
 }
 for(let level=0;level<15;level++){
  const t=createTrack(level);setWeather(t,'dry');assert.ok(t.conditions.every(z=>!['water','damp','ice','snow'].includes(z.type)));
 }
 const garden=flat('garden');garden.conditions=courseConditions(garden);assert.ok(garden.conditions.some(z=>z.type==='leaves'));
 setWeather(garden,'snow');assert.ok(garden.conditions.every(z=>z.type!=='leaves'),'snowfall removes out-of-season leaf hazard');
});

test('oil is left behind a moving named vehicle; rain water requires an existing exposed film',()=>{
 const t=flat();
 assert.equal(rollRaceSurface(t,[player],player,()=>.5),null,'no unexplained oil in front of a lone stationary player');
 const rival={id:'ai-1',name:'Apex',distance:8,speed:2,lane:0,state:'slotted'};
 const oil=rollRaceSurface(t,[player,rival],player,()=>.5);
 assert.equal(oil.type,'oil');assert.equal(oil.source.id,'ai-1');assert.ok(oil.label.includes('APEX'));
 assert.ok(oil.start+oil.length<rival.distance,'the cause is ahead of its spill');
 t.weather='rain';let film=0,depth=0;t.rainWater={isExposed:()=>true,wetnessAt:()=>film,depthAt:()=>depth};
 assert.equal(rollRaceSurface(t,[player],player,()=>.1),null);
 film=.8;depth=.2;const water=rollRaceSurface(t,[player],player,()=>.1);assert.equal(water.type,'water');assert.equal(water.source.kind,'rain');
 t.rainWater.isExposed=()=>false;assert.equal(rollRaceSurface(t,[player],player,()=>.1),null,'covered road cannot receive rain puddles');
});

test('the entire hazard footprint avoids tunnels, points, inverted loops, jumps and lower bridge decks',()=>{
 const t=flat();t.switches=[{start:12,end:14}];assert.equal(surfaceSiteClear(t,11,2),false);assert.equal(surfaceSiteClear(t,16,2),true);
 t.switches=[];t.tunnelAt=(s,margin=0)=>s+margin>=12&&s-margin<=14?{}:null;assert.equal(surfaceSiteClear(t,11,2),false);
 t.tunnelAt=()=>null;t.jump={start:12,length:2};assert.equal(surfaceSiteClear(t,10.5,2),false);t.jump=null;
 t.sample=s=>({...flat().sample(s),stuntRoll:s>12?Math.PI:0});assert.equal(surfaceSiteClear(t,11,2),false);
 const bridge=flat();bridge.length=20;bridge.sample=s=>({s,x:s%10,y:0,z:s<10?0:2,tx:1,ty:0,nx:0,ny:1,bank:0});
 assert.equal(surfaceExposed(bridge,2,2,0),false);assert.equal(surfaceExposed(bridge,12,2,0),true);
});

test('tyre effects distinguish dust, ice and oil from rubber; lunar vacuum has no floating smoke, dry dome does',()=>{
 const t=flat(),car={id:'p',state:'slotted',distance:1,lane:0,speed:3,skid:.8,driftAngle:.25,pose:{x:1,y:0,z:0,tx:1,ty:0,angle:0}};
 for(const type of ['ice','snow','oil','leaves']){t.conditions=[{type,start:0,length:4,lane:0}];assert.equal(tyreEmissionProfile(t,car).smoke,false);assert.equal(tyreEmissionProfile(t,car).marks,false);}
 t.conditions=[{type:'sand',start:0,length:4,lane:0}];assert.equal(tyreEmissionProfile(t,car).dust,true);
 const fx=new SkidEffects(new THREE.Scene()),camera=new THREE.PerspectiveCamera();t.conditions=[];t.theme='orbital';
 for(let i=0;i<30;i++){car.pose.x+=.1;fx.update([car],1/60,camera,false,false,t);}
 assert.equal(fx.puffCursor,0);assert.equal(fx.spray.cursor,0);
 t.theme='underwater';car.pose.x+=.1;fx.update([car],1/60,camera,false,false,t);assert.ok(fx.puffCursor>0);
 fx.reset();t.theme='garden';t.conditions=[{type:'ice',start:0,length:4,lane:0}];car.pose.x+=.1;fx.update([car],1/60,camera,false,false,t);
 assert.equal(fx.puffCursor,0);assert.equal(fx.cursor,0);assert.equal(fx.puffs.length,128);assert.equal(fx.marks.length,320);fx.destroy();
});
