import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const T=await import('three');
const {CameraRig}=await import('../src/camera/rig.js');
const {createTrack}=await import('../src/track/catalog.js');
// The tallest car of the fleet: the off-roader, with its roof rack.
const TALL=.165,HALF=.19;
function chase(aspect,{gap=null,lane=1,frames=150}={}){
 globalThis.window={matchMedia:()=>({matches:false})};
 const track=createTrack(0,{careerId:0,lanes:4}),c=new T.PerspectiveCamera(48,aspect,.02,500),rig=new CameraRig(c,track);rig.mode='chase';
 const at=(s,l)=>({speed:3,lane:l,state:'slotted',distance:s,driftAngle:0,pose:track.pose(s,l)});
 const player=at(1.2,1),rival=gap===null?null:at(1.2-gap,lane),session={player,cars:rival?[player,rival]:[player],status:'running',isLocal:false};
 for(let i=0;i<frames;i++)rig.update(session,1/60);
 c.updateMatrixWorld();return {c,rig,player,rival,session};
}
/** Height at which the look towards the middle of the player's tail passes over the rival. */
function overRoof({c,player,rival}){
 const p=player.pose,r=rival.pose,eye=c.position,goal=new T.Vector3(p.x,p.z+.075,p.y),dir=goal.clone().sub(eye),flat=Math.hypot(dir.x,dir.z);
 let lowest=Infinity;for(const k of [-HALF,0,HALF]){const x=r.x+Math.cos(r.angle)*k,z=r.y+Math.sin(r.angle)*k,t=((x-eye.x)*dir.x+(z-eye.z)*dir.z)/(flat*flat);if(t>.02&&t<1)lowest=Math.min(lowest,eye.y+dir.y*t-r.z);}
 return lowest;
}
test('a rival glued to the bumper never hides the player',()=>{
 try{for(const aspect of [844/390,390/844,16/9])for(const gap of [.40,.55]){const f=chase(aspect,{gap});assert.ok(overRoof(f)>TALL,JSON.stringify({aspect,gap,over:overRoof(f)}));}}finally{delete globalThis.window;}
});
test('the low camera stays low with a free road behind or a rival in the next lane',()=>{
 try{for(const aspect of [844/390,390/844]){const free=chase(aspect).c.position.y;for(const o of [{gap:.45,lane:2},{gap:3},{gap:-.6}])assert.ok(Math.abs(chase(aspect,o).c.position.y-free)<.012,JSON.stringify({aspect,o}));}}finally{delete globalThis.window;}
});
test('the camera climbs and comes back without a jump',()=>{
 try{const f=chase(844/390,{gap:.45});let y=f.c.position.y,worst=0;f.session.cars=[f.player];const high=y;
  for(let i=0;i<240;i++){f.rig.update(f.session,1/60);worst=Math.max(worst,Math.abs(f.c.position.y-y));y=f.c.position.y;}
  assert.ok(high-y>.1,'it comes back down');assert.ok(worst<.02,'no jump: '+worst);
 }finally{delete globalThis.window;}
});
