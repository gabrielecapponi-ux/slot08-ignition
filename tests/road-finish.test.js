import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createTrack } from '../src/track/catalog.js';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {buildModularTrack}=await import('../src/render/modular-track.js');
const {Canvas2D}=await import('../src/render/canvas2d.js');
const context={
  fillRect(){},fillText(){},createLinearGradient(){return {addColorStop(){}};}
};
globalThis.document={createElement:()=>({getContext:()=>context})};

test('rubber paths reduce roughness and silver crown is lighter than tarnished shoulders',()=>{
  const road=buildModularTrack(createTrack(1));
  const plastic=road.getObjectByName('Piano in carbonio');
  const finish=plastic.material.roughnessMap.image;
  const meanGloss=(d)=>{
    const x=Math.round((.5+d/.70)*(finish.width-1));
    let sum=0;
    for(let y=0;y<finish.height;y++)sum+=finish.data[(y*finish.width+x)*4+1];
    return sum/finish.height;
  };
  assert.ok(meanGloss(.145+.069)<meanGloss(.30)-70);
  assert.notEqual(plastic.material.map,plastic.material.roughnessMap);
  assert.ok(plastic.material.clearcoat>=.85&&plastic.material.clearcoatRoughness<=.22,'the carbon stays beneath polished resin without becoming a sky mirror');
  assert.equal(plastic.material.normalMap.channel,1,'carbon relief stays attached to the deck, independently of tyre wear');
  assert.ok(plastic.material.normalMap.generateMipmaps);
  assert.ok(plastic.material.normalMap.image.data.byteLength<=256*256*4,'relief has a bounded mobile texture footprint');
  const wire=road.getObjectByName('Binario in acciaio spazzolato');
  assert.ok(wire.material.vertexColors);
  assert.ok(wire.material.isMeshPhysicalMaterial);assert.equal(wire.material.metalness,1);assert.ok(wire.material.roughnessMap.generateMipmaps);assert.equal(wire.geometry.attributes.uv.count,wire.geometry.attributes.position.count);assert.ok(plastic.material.metalness<.1);
  assert.ok(wire.geometry.attributes.color.getX(3)>wire.geometry.attributes.color.getX(0)+.4);
  const uv=plastic.geometry.attributes.uv;
  assert.ok(Array.from({length:uv.count/2},(_,i)=>uv.getX(2*i)).some(x=>Math.abs(x)>.012));
});

test('software road raster samples once and draws finite banked strokes and metal highlights',()=>{
  const track=createTrack(1),sample=track.sample.bind(track);
  let calls=0,lines=0,metalStrokes=0;
  track.sample=s=>{calls++;return sample(s);};
  const ctx={beginPath(){},moveTo(x,y){assert.ok(Number.isFinite(x+y));},
    lineTo(x,y){assert.ok(Number.isFinite(x+y));lines++;},
    createLinearGradient(){return {addColorStop(){}};},
    stroke(){if(typeof this.strokeStyle==='object')metalStrokes++;}};
  Canvas2D.prototype.road.call({ctx,track},0,track.length);
  assert.ok(calls<=Math.ceil(track.length/.065)+2);
  assert.ok(lines>calls*10);assert.ok(metalStrokes>4);
});

test('inactive fork metadata uses the same race ribbons as an undivided stretch',async()=>{
  const {drawChase}=await import('../src/render/chase-canvas.js');
  const track=createTrack(0,{lanes:4}),sample=track.sample.bind(track);
  const player={distance:2,lane:1,pose:track.pose(2,1),color:'#8f6',driftAngle:0};
  const canvas={width:1280,height:720},session={track,player,cars:[player]};
  function fills(fork){
    const course=Object.create(track);
    course.sample=s=>({...sample(s),fork});
    let count=0;
    const ctx=new Proxy({fill(){count++;},createPattern:null,createLinearGradient(){return {addColorStop(){}};}},
      {get(target,key){return key in target?target[key]:()=>{};}});
    // A different track identity gives each pass a fresh geometry cache.
    drawChase(ctx,canvas,{...session,track:course},null);
    return count;
  }
  assert.equal(fills(null),fills({offset:0,first:0,second:0}));
});

test('software follow keeps the car tile within the view on loops, in tunnels and after an impact',async()=>{
  const {drawChase}=await import('../src/render/chase-canvas.js');
  const {RaceSession}=await import('../src/game/session.js');
  const session=new RaceSession();
  const ctx=new Proxy({
    createPattern:null,createLinearGradient:()=>({addColorStop(){}}),
    setTransform(){},translate(x,y){this.origin=[x,y];},scale(x){this.size=x;}
  },{get(target,key){return key in target?target[key]:()=>{};}});
  for(const [width,height] of [[390,844],[1440,810]]){
    const canvas={width,height};let rendered=0;
    const studio={drawRaceCar(_,car){
      if(car===session.player){
        const [x,y]=ctx.origin,r=ctx.size*.405/.194/2;
        assert.ok(x-r>=0&&x+r<=width&&y-r>=0&&y+r<=height,'car tile clips the frame');
        rendered++;
      }
      return true;
    }};
    for(const [level,mode] of [[0,'time'],[2,'time'],[7,'time'],[10,'time'],[14,'time'],[0,'masone'],[0,'riviera']]){
      session.configure({level});session.reset(mode);session.status='running';
      const {track,player}=session;
      const zone=track.base?.loopZone??track.base?.rollZone;
      if(mode!=='time')assert.ok(zone,'the stunt fixture needs a loop');
      const stations=[0,track.length*.37,track.length-.3];
      if(zone)for(let i=0;i<=12;i++)stations.push(zone.start+(zone.end-zone.start)*i/12);
      for(const tunnel of track.tunnels??[])stations.push(tunnel.start,tunnel.end);
      for(const station of stations){
        player.distance=station;player.pose=track.pose(station,player.lane);
        for(const view of ['drone','chase'])drawChase(ctx,canvas,session,studio,1,view);
      }
      player.crash={...player.pose,x:player.pose.x+1.6,z:player.pose.z+.8,roll:1};
      drawChase(ctx,canvas,session,studio);
    }
    assert.ok(rendered>=35);
  }
});
