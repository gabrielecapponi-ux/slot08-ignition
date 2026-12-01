import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {RaceEffects}=await import('../src/render/race-effects.js');
const {createTrack}=await import('../src/track/catalog.js');
const {HAZARD_TYPES}=await import('../src/game/hazards.js');
globalThis.window={matchMedia:()=>({matches:false})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

test('hazard surfaces follow bank and bridge height on every circuit with finite geometry',()=>{
 for(let level=0;level<15;level++) {
  const track=createTrack(level),effects=new RaceEffects(new THREE.Scene());
  let start=0;for(let s=0;s<track.length;s+=.3)if(Math.abs(track.sample(s).bank)>Math.abs(track.sample(start).bank))start=s;
  for(const lane of [0,1])for(const type of Object.keys(HAZARD_TYPES)) {
   const h={id:lane+1,type,...HAZARD_TYPES[type],distance:start,length:2,lane},zone=effects.makeZone(h,track),a=zone.patch.geometry.attributes.position.array,count=a.length/6-1;
   assert.ok(a.every(Number.isFinite));
   for(let i=0;i<=count;i++) {
    const p=track.pose(h.distance+h.length*i/count,lane),j=i*6;
    assert.ok(Math.abs((a[j+1]+a[j+4])/2-(p.z+.083))<.00001,'patch remains above banked road, not the unbanked centreline');
    assert.ok(Math.abs((a[j]+a[j+3])/2-p.x)<.00001);assert.ok(Math.abs((a[j+2]+a[j+5])/2-p.y)<.00001);
   }
   zone.group.updateMatrixWorld(true);zone.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
   effects.disposeZone(zone);
  }
  effects.destroy();
 }
});

test('impact sprite pool stays bounded, freezes on pause and disposes expired road zones',()=>{
 const track=createTrack(0),effects=new RaceEffects(new THREE.Scene()),car={id:'player',crashes:0,crash:null};
 const s={track,cars:[car],elapsed:0,hazards:[{id:1,type:'gust',...HAZARD_TYPES.gust,distance:1,length:2,lane:0,phase:'active',direction:1}]};
 effects.update(s,.016);assert.equal(effects.zones.size,1);
 const gust=effects.zones.get(1).gust;assert.ok(gust);const flow=[...gust.positions];s.elapsed=1;effects.update(s,.016);assert.notDeepEqual([...gust.positions],flow);
 const still=[...gust.positions];effects.update(s,0);assert.deepEqual([...gust.positions],still);
 effects.reduced.matches=true;effects.update(s,.016);const reduced=[...gust.positions];s.elapsed=2;effects.update(s,.016);assert.deepEqual([...gust.positions],reduced);effects.reduced.matches=false;
 for(let i=0;i<40;i++){car.crashes++;car.crash={x:1,y:2,z:1,bounces:i,impact:.8};effects.update(s,.016);}
 assert.equal(effects.sparks.length,8);const ages=effects.sparks.map(p=>p.age);effects.update(s,0);assert.deepEqual(effects.sparks.map(p=>p.age),ages);
 s.hazards=[];car.crash=null;effects.update(s,1);assert.equal(effects.zones.size,0);assert.ok(effects.sparks.every(p=>!p.sprite.visible));
 const root=effects.root;effects.destroy();assert.equal(root.parent,null);
});
