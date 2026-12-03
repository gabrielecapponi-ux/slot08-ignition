import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {Canvas2D,canvasBudget}=await import('../src/render/canvas2d.js');
const {createTrack}=await import('../src/track/catalog.js');
const {RaceTurntable}=await import('../src/render/race-turntable.js');
const {QualityGovernor,renderSize}=await import('../src/render/quality.js');

test('Ultra fallback scales the capped software buffer under load instead of pinning it at the cap',()=>{
 const renderer=Object.create(Canvas2D.prototype);renderer.quality=new QualityGovernor('photo',{mobile:true});renderer.resize=()=>{};renderer.setQuality('ultra');
 const base=renderSize({width:390,height:844,mobile:true,profile:'ultra',scale:1});
 const before=canvasBudget(base,true,false,renderer.quality.scale);renderer.quality.setDisplayRate(60);
 for(let i=0;i<180;i++)renderer.quality.sample(1/25,30);
 const after=canvasBudget(base,true,false,renderer.quality.scale);
 assert.ok(before.width*before.height>450000);assert.ok(after.width*after.height<before.width*before.height*.5);
 assert.ok(after.width*after.height>140000);assert.equal(renderer.quality.scale,.55);
});

test('software garage draws its hidden backdrop once for a part macro and resumes for the car',()=>{
 const renderer=Object.create(Canvas2D.prototype);let draws=0;renderer.garage=true;renderer.drawFrame=()=>draws++;
 renderer.setGarageMacro(true);for(let i=0;i<30;i++)renderer.render({status:'paused'});assert.equal(draws,1);
 renderer.dirty=true;renderer.render({status:'paused'});assert.equal(draws,2);
 renderer.setGarageMacro(false);renderer.render({status:'paused'});renderer.render({status:'paused'});assert.equal(draws,4);
});

test('software mobile frames stay below half a megapixel in either orientation',()=>{
 for(const size of [{width:1170,height:2532},{width:2532,height:1170},{width:3840,height:2160},{width:320,height:480}]){
  const result=canvasBudget(size,true);assert.ok(result.width*result.height<=500000);assert.ok(Math.abs(result.width/result.height-size.width/size.height)<.005);
 }
 assert.deepEqual(canvasBudget({width:1280,height:720},false),{width:1280,height:720});
 const garage=canvasBudget({width:3840,height:2160},false,true);assert.equal(garage.width,1600);
 const atlas=new RaceTurntable(()=>{},{tileWidth:192,maxTiles:192});assert.ok(atlas.width*atlas.height*atlas.maxTiles*4<20*1024*1024);
});
test('grid ready resolves only after every bearing has been baked outside racing',async()=>{
 const renderer=Object.create(Canvas2D.prototype),cars=[{name:'Uno'},{name:'Due'}],frames=[];let release,done=false;
 renderer.prepareSources=()=>new Promise(resolve=>{release=resolve;});renderer.turntable={tile:(car,yaw)=>frames.push([car,yaw])};
 const progress=[];const ready=renderer.prepareGrid(cars,'chase',{onProgress:event=>progress.push(event)}).then(value=>{done=true;return value;});
 assert.ok(renderer.grid.ready instanceof Promise);await Promise.resolve();assert.equal(done,false);assert.equal(frames.length,0);
 release(['0','0']);assert.equal(await ready,true);assert.equal(frames.length,48);assert.equal(progress.at(-1).loaded,progress.at(-1).total);
 assert.equal(new Set(frames.filter(([car])=>car===cars[0]).map(([,yaw])=>yaw)).size,24);
 const count=frames.length;await renderer.prepareGrid(cars,'chase');assert.equal(frames.length,count,'same grid reuses warmed views');
});
test('disposed software preparation stops between frames without creating a live idle renderer',async()=>{
 const renderer=Object.create(Canvas2D.prototype),calls=[];renderer.prepareSources=async()=>[null];
 renderer.studio={tunedRaceSprite:(car,yaw,options)=>calls.push(options)};
 const result=await renderer.prepareGrid([{}],'drone',{onProgress:event=>{if(event.loaded===1)renderer.disposed=true;}});
 assert.equal(result,false);assert.deepEqual(calls,[{prepare:true}]);
});
test('software race and garage complete all six coordinator stages after their first draw',async()=>{
 const stages=['assets','track','lighting','grid','shaders','ready'];
 for(const mode of ['Race','Garage']){
  const renderer=Object.create(Canvas2D.prototype),session={track:createTrack(0),player:{chassis:0},cars:[]},events=[];
  renderer.track=session.track;renderer.view='chase';renderer.quality={reset(){},setDisplayRate(){}};renderer.preview={chassis:0};renderer.garage=mode==='Garage';
  renderer.prepareSources=async()=>[];renderer.prepareGrid=async()=>true;
  renderer.studioTask=Promise.resolve({ready:Promise.resolve(),fleet:{load:async()=>{}},workshopBackdrop:()=>({})});renderer.vehicleStudio=()=>{};
  let draws=0;renderer.drawFrame=renderer.preparationFrame=()=>draws++;
  await renderer['prepare'+mode](session,{onProgress:event=>{if(event.stage==='ready'&&event.loaded===event.total)assert.ok(draws>=2);events.push(event);}});
  assert.deepEqual(stages.filter(stage=>events.some(event=>event.stage===stage&&event.total>0&&event.loaded===event.total)),stages);
 }
});
