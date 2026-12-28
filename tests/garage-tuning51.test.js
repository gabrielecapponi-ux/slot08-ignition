import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const {hardwarePanel51}=await import('../src/ui/garage-catalog51.js');
const {Profile}=await import('../src/game/profile.js');
const {Workshop}=await import('../src/ui/workshop.js');
const {RaceSession}=await import('../src/game/session.js');
const storage=()=>{const values=new Map();return{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
function controls(profile,key='motor',preview){
 const html=hardwarePanel51(profile,key,preview);
 return [...html.matchAll(/<button\b([^>]*\bdata-tuning="([^"]+)"[^>]*)>/g)].map(([,attrs,id])=>({id,disabled:/\bdisabled\b/.test(attrs),pressed:/aria-pressed="true"/.test(attrs)}));
}
function mountInRace(profile,session){
 const owner={profile,session,onChange(){}};
 Workshop.prototype.applySetup.call(owner);
 return {force:session.player.setup.motorForce,grip:session.player.maxGrip,speed:session.player.setup.maxSpeed,brake:session.player.setup.engineBrake};
}
test('motor tuning remains locked in previews and follows the actual mounted architecture',()=>{
 const p=new Profile(storage());p.data.credits=5000;p.data.arcade53.opened=7;
 for(let i=0;i<3;i++)assert.equal(p.upgrade('motor'),true);
 assert.equal(p.data.upgrades.motor,15);
 assert.deepEqual(controls(p,'motor',30),[{id:'balanced',disabled:true,pressed:true},{id:'sprint',disabled:true,pressed:false},{id:'endurance',disabled:true,pressed:false}]);
 assert.match(hardwarePanel51(p,'motor',30),/aria-describedby="motor-tuning-help51"/);
 assert.equal(p.setTuning('sprint'),false,'a preview cannot unlock a real race advantage');
 assert.equal(p.upgrade('motor'),true);assert.ok(controls(p).every(b=>!b.disabled));
 assert.equal(p.setTuning('sprint'),true);assert.equal(p.mountUpgrade('motor',15),true);
 assert.ok(controls(p).every(b=>b.disabled));assert.equal(controls(p).find(b=>b.pressed).id,'balanced');
 assert.equal(p.mountUpgrade('motor',20),true);assert.equal(controls(p).find(b=>b.pressed).id,'sprint');
 for(const key of ['grip','brake','brush','gearing','diffuser'])assert.deepEqual(controls(p,key),[],'tuning belongs to the motor card only');
});
test('all displayed tuning choices persist without spending and reach the real race setup',()=>{
 const store=storage(),p=new Profile(store),session=new RaceSession();p.data.credits=5000;p.data.arcade53.opened=7;
 for(let i=0;i<4;i++)p.upgrade('motor');
 const credits=p.data.credits,base=mountInRace(p,session);
 const ratios={balanced:{force:1,grip:1,speed:1,brake:1},sprint:{force:1.045,grip:.985,speed:1,brake:1},endurance:{force:1,grip:1,speed:.98,brake:1.06}};
 for(const button of controls(p)){
  assert.equal(button.disabled,false);assert.equal(p.setTuning(button.id),true);
  const saved=new Profile(store);assert.equal(saved.vehicle.tuning,button.id);assert.equal(saved.data.credits,credits);
  assert.equal(controls(saved).filter(b=>b.pressed).length,1);assert.equal(controls(saved).find(b=>b.pressed).id,button.id);
  const actual=mountInRace(saved,session);assert.equal(session.tuning,button.id);
  for(const field of Object.keys(base))assert.ok(Math.abs(actual[field]/base[field]-ratios[button.id][field])<1e-12,button.id+' must change the documented '+field);
 }
});
