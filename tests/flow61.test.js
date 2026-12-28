import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {createTrack}=await import('../src/track/catalog.js');
const {PhysicsEngine}=await import('../src/physics/engine.js');
const {createCar}=await import('../src/physics/car.js');
const {AIDriver}=await import('../src/ai/driver.js');
const {sightGap61}=await import('../src/render/stunts58.js');
const {delineator61,brakeBoards61,jumpMarks61}=await import('../src/render/posts61.js');

const drive=(id,gas,seconds)=>{
 const track=createTrack(0,{career:id,lanes:4}),engine=new PhysicsEngine(track),car=createCar({lane:1,start:1});car.pose=track.pose(1,1);
 let stuck=0,falls=0;for(let t=0;t<seconds&&car.distance<track.length;t+=1/60){if(engine.step(car,gas(t),1/60)==='derail'&&car.crash?.fell)falls++;const p=car.pose;if(car.state==='slotted'&&(p.loopMetric||Math.abs(p.stuntRoll||0)>.05)&&car.speed<.6)stuck+=1/60;}
 return {stuck,falls,distance:car.distance,track};
};
test('a driver who taps the gas never hangs in a loop or in a roll',()=>{
 for(const id of [0,9,15,31,43,55,59,63,70,79]){const r=drive(id,t=>t%1.3<.85?1:0,45);assert.ok(r.stuck<1,id+' stuck '+r.stuck.toFixed(1)+' s');assert.equal(r.falls,0,id+' falls');assert.ok(r.distance>34,id+' '+r.distance.toFixed(0)+' m');}
});
test('who gives up inside a loop drops and starts again, and full gas is still faster',()=>{
 const lazy=drive(0,t=>t<6.2?.8:0,14);assert.ok(lazy.stuck<1.2,'nobody stays parked on a wall: '+lazy.stuck);
 const full=drive(31,()=>1,10).distance,half=drive(31,()=>.6,10).distance;assert.ok(full>half*1.12,full+' '+half);
});
test('every career course offers more crossovers, all on calm and open road',()=>{
 let total=0;for(let id=0;id<80;id++){
  const t=createTrack(0,{career:id,lanes:4}),g=t.switches;total+=g.length;assert.ok(g.length>=2,id+' has '+g.length);assert.equal(new Set(g.map(x=>x.id)).size,g.length,id+' ids');
  g.forEach((x,i)=>{if(i)assert.ok(x.start>g[i-1].end,id+' order');for(let s=x.start;s<=x.end;s+=.2)for(const lane of t.lanes){const p=t.pose(s,lane);assert.ok(Math.abs(p.curvature)<.0011&&!p.loopMetric&&!p.stuntRoll,id+' at '+s.toFixed(1));}
   if(t.pitLane)assert.ok(x.end<t.pitLane.entry-2||x.start>t.pitLane.exit,id+' pit');});
 }
 assert.ok(total>=420,'total '+total);
});
test('a rival leaves the followed driver visible',()=>{
 const track=createTrack(0,{career:22,lanes:4}),engine=new PhysicsEngine(track),me=createCar({lane:1,start:8}),rival=createCar({id:'r',lane:1,start:5,ai:true});
 for(const c of [me,rival])c.pose=track.pose(c.distance,c.lane);
 const ai=new AIDriver(track,.9,{reaction:.05});let near=9;
 for(let t=0;t<9;t+=1/120){const input=ai.input(rival,1/120,[me,rival]);engine.step(me,.34,1/120);engine.step(rival,input.throttle,1/120);if(t>4)near=Math.min(near,me.distance-rival.distance);}
 assert.ok(near>.85,'gap '+near);assert.ok(near<3.2,'still a threat '+near);
});
test('posts, boards and jump paint are finite and belong to the road',()=>{
 const g=delineator61();assert.ok(g.attributes.position.count/3<700);assert.ok(g.attributes.color);
 const boards=brakeBoards61([{x:0,y:0,z:0,yaw:0,label:'50'},{x:1,y:0,z:0,yaw:1,label:'100'}]);assert.equal(boards.children.length,4);assert.equal(brakeBoards61([]).children.length,0);
 let jumps=0;for(let id=0;id<80;id++){const t=createTrack(0,{career:id,lanes:4}),mark=jumpMarks61(t).children[0];if(!t.jump){assert.equal(mark,undefined);continue;}jumps++;const p=mark.geometry.attributes.position.array;assert.ok(p.length&&p.every(Number.isFinite),id);}
 assert.ok(jumps>=10,'jumps '+jumps);
});
test('only a bar on the sight line is thinned',()=>{
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);assert.ok(sightGap61(v(0,0,0),v(2,0,0),v(1,-1,0),v(1,1,0)).gap<1e-6);assert.ok(Math.abs(sightGap61(v(0,0,0),v(2,0,0),v(1,-1,.5),v(1,1,.5)).gap-.5)<1e-6);assert.ok(sightGap61(v(0,0,0),v(2,0,0),v(3,-1,0),v(3,1,0)).gap>.99);
});
test('a blackout darkens every world, neon or not, and gives the same light back',async()=>{
 const {readFile}=await import('node:fs/promises'),text=await readFile(new URL('../src/render/scene3d.js',import.meta.url),'utf8');
 const from=text.indexOf(' dim(dark){'),body=text.slice(from+' dim(dark){'.length,text.indexOf('\n placeCarModel(',from)).trimEnd().replace(/\}$/,''),dim=new Function('dark',body);
 let sky=1;const world={sun:{intensity:3},hemi:{intensity:1},scene:{environmentIntensity:.8},dome:{dark(k){sky=1-.9*k;}}};
 dim.call(world,0);assert.equal(world.sun.intensity,3);dim.call(world,1);assert.ok(world.sun.intensity<.3&&world.scene.environmentIntensity<.2&&sky<.2);
 dim.call(world,0);assert.equal(world.sun.intensity,3);assert.equal(world.scene.environmentIntensity,.8);
 world.sun.intensity=5;dim.call(world,1);dim.call(world,0);assert.equal(world.sun.intensity,5,'the light of the present world');
});
