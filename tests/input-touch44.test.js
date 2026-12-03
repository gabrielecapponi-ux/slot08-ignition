import test from 'node:test';
import assert from 'node:assert/strict';
import {InputController} from '../src/input/controller.js';

class Control extends EventTarget{
 constructor(){super();this.tagName='BUTTON';this.listeners=[];this.captured=[];}
 addEventListener(type,listener,options){this.listeners.push({type,options});super.addEventListener(type,listener,options);}
 setPointerCapture(id){this.captured.push(id);}
}
function emit(node,type,props={},cancelable=true){
 const event=new Event(type,{cancelable});
 for(const [key,value]of Object.entries(props))Object.defineProperty(event,key,{value});
 node.dispatchEvent(event);return event;
}
function fixture(t){
 const previousWindow=globalThis.window,previousDocument=globalThis.document;
 globalThis.window=new EventTarget();globalThis.document={querySelector:()=>null,querySelectorAll:()=>[]};
 const canvas=new Control(),toggle=new Control(),pilots=Array.from({length:3},()=>({throttle:new Control(),lane:new Control()}));
 let driving=true,activities=0;
 const input=new InputController({canvas,toggle,...pilots[0],extra:pilots.slice(1),isDriving:()=>driving,onPause(){},onActivity(){activities++;}});
 t.after(()=>{input.destroy();if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;});
 return{input,canvas,toggle,pilots,setDriving:value=>{driving=value;},activities:()=>activities};
}

test('active driving surfaces cancel touch defaults with nonpassive listeners, without creating an input',t=>{
 const f=fixture(t);
 for(const node of [f.canvas,f.pilots[0].throttle,f.pilots[0].lane]){
  const listener=node.listeners.find(entry=>entry.type==='touchstart');
  assert.ok(listener,'each active driving surface has touchstart protection');assert.equal(listener.options.passive,false);
  assert.equal(emit(node,'touchstart').defaultPrevented,true);
  for(const type of ['selectstart','contextmenu','dragstart'])assert.equal(emit(node,type).defaultPrevented,true);
  assert.deepEqual(f.input.read(),{throttle:0,switchLane:false},'touch protection must not duplicate pointer input');
  assert.equal(emit(node,'touchstart',{},false).defaultPrevented,false,'noncancelable events remain untouched');
 }
 assert.equal(f.activities(),0);
 f.setDriving(false);
 for(const node of [f.canvas,...f.pilots.flatMap(p=>[p.throttle,p.lane])])for(const type of ['touchstart','selectstart','contextmenu','dragstart'])assert.equal(emit(node,type).defaultPrevented,false,'menus and loading keep their native behavior');
 f.setDriving(true);
 for(const p of f.pilots.slice(1))for(const node of [p.throttle,p.lane])assert.equal(emit(node,'touchstart').defaultPrevented,false,'inactive pilot controls are not driving surfaces');
 f.input.configure(3);
 assert.equal(emit(f.canvas,'touchstart').defaultPrevented,false,'shared canvas is not a throttle in local multiplayer');
 for(const p of f.pilots)for(const node of [p.throttle,p.lane])assert.equal(emit(node,'touchstart').defaultPrevented,true);
 f.input.destroy();
 assert.equal(emit(f.pilots[0].throttle,'touchstart').defaultPrevented,false,'destroy removes the nonpassive protection listener');
});

test('gas remains pointer-based and releases on up, cancellation and lost capture when touch suppresses click',t=>{
 const f=fixture(t),gas=f.pilots[0].throttle;
 for(const [index,release]of ['pointerup','pointercancel','lostpointercapture'].entries()){
  const pointerId=index+1;
  // Both event orders occur in input simulations; protection does not own gas.
  if(index%2===0)emit(gas,'touchstart');
  emit(gas,'pointerdown',{button:0,pointerId,pointerType:'touch'});
  if(index%2)emit(gas,'touchstart');
  assert.equal(f.input.read().throttle,1);
  emit(gas,release,{pointerId,pointerType:'touch'});
  assert.equal(f.input.read().throttle,0,'gas releases without a synthetic click');
 }
 assert.equal(f.activities(),3);assert.deepEqual(gas.captured,[1,2,3]);
 f.setDriving(false);emit(gas,'touchstart');emit(gas,'pointerdown',{button:0,pointerId:4});assert.equal(f.input.throttle,0);
});

test('toggle gas changes exactly once per pointer press even if native click is absent or present',t=>{
 const f=fixture(t),gas=f.pilots[0].throttle;f.toggle.checked=true;emit(f.toggle,'change');
 emit(gas,'touchstart');emit(gas,'pointerdown',{button:0,pointerId:1});emit(gas,'pointerup',{pointerId:1});
 assert.equal(f.input.throttle,1,'toggle stays on after release when touchstart suppressed click');
 emit(gas,'touchstart');emit(gas,'pointerdown',{button:0,pointerId:2});emit(gas,'pointerup',{pointerId:2});emit(gas,'click',{detail:1});
 assert.equal(f.input.throttle,0,'an unsuppressed native click does not toggle a second time');
 emit(gas,'click',{detail:0});assert.equal(f.input.throttle,1,'keyboard/assistive activation remains available');
 assert.equal(f.activities(),3);emit(window,'blur');assert.equal(f.input.throttle,0);
});

test('lane change fires exactly once while gas is held when touchstart suppresses its click',t=>{
 const f=fixture(t),{throttle:gas,lane}=f.pilots[0];
 emit(gas,'pointerdown',{button:0,pointerId:1,pointerType:'touch'});emit(gas,'touchstart');
 emit(lane,'touchstart');emit(lane,'pointerdown',{button:0,pointerId:2,pointerType:'touch'});
 assert.deepEqual(f.input.read(),{throttle:1,switchLane:true});
 emit(lane,'pointerup',{pointerId:2}); // iOS supplies no click after touchstart.preventDefault().
 assert.deepEqual(f.input.read(),{throttle:1,switchLane:false});assert.equal(f.input.states[0].switchCount,1);
 emit(lane,'touchstart');emit(lane,'pointerdown',{button:0,pointerId:3,pointerType:'touch'});
 assert.deepEqual(f.input.read(),{throttle:1,switchLane:true});emit(lane,'pointerup',{pointerId:3});emit(lane,'click',{detail:1});
 assert.deepEqual(f.input.read(),{throttle:1,switchLane:false});assert.equal(f.input.states[0].switchCount,2,'a following press is not lost and an optional native click is deduplicated');
 emit(lane,'click',{detail:0});assert.equal(f.input.read().switchLane,true);assert.equal(f.input.states[0].switchCount,3);
 emit(gas,'pointerup',{pointerId:1});assert.equal(f.input.throttle,0);assert.equal(f.activities(),4);
});
