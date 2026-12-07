import test from 'node:test';
import assert from 'node:assert/strict';
import {InputController} from '../src/input/controller.js';
import {createPauseActions} from '../src/input/pause.js';
import {RaceSession} from '../src/game/session.js';
class Control extends EventTarget{tagName='BUTTON';setPointerCapture(){}click(){emit(this,'click',{detail:0});}}
function emit(node,type,props={}){const event=new Event(type,{cancelable:true});for(const[k,v]of Object.entries(props))Object.defineProperty(event,k,{value:v});node.dispatchEvent(event);return event;}
function fixture(t,phase='running'){
 const oldWindow=globalThis.window,oldDocument=globalThis.document,win=new EventTarget(),doc=new EventTarget();
 doc.hidden=false;doc.dialog=null;doc.querySelector=()=>doc.dialog;doc.querySelectorAll=()=>[];
 globalThis.window=win;globalThis.document=doc;
 const session=new RaceSession();session.status=phase;
 const pedals=Array.from({length:3},()=>({throttle:new Control(),lane:new Control()})),canvas=new Control(),toggle=new Control(),pauseButton=new Control(),resumeButton=new Control();
 let input,activities=0,resumes=0,loading=false;
 const actions=createPauseActions(session,()=>input,{blocked:()=>loading,canResume:()=>!doc.hidden&&!doc.dialog,onResume:()=>resumes++});
 input=new InputController({canvas,toggle,...pedals[0],extra:pedals.slice(1),isDriving:()=>!loading&&['running','countdown'].includes(session.status),onActivity:()=>activities++,onPause:actions.toggle});
 pauseButton.addEventListener('click',actions.pause);resumeButton.addEventListener('click',actions.resume);
 t.after(()=>{input.destroy();globalThis.window=oldWindow;globalThis.document=oldDocument;});
 return{win,doc,session,input,pedals,canvas,toggle,pauseButton,resumeButton,actions,get activities(){return activities;},get resumes(){return resumes;},set loading(value){loading=value;}};
}
function nativeSpace(f,target){
 const down=emit(f.win,'keydown',{code:'Space',repeat:false,target});
 emit(f.win,'keyup',{code:'Space',target});
 // Native button activation occurs on key release when keydown was not cancelled.
 if(!down.defaultPrevented)target.click();
}
test('Space on a focused Pause button cannot resume; Resume and P remain explicit keyboard actions',t=>{
 const f=fixture(t);f.pauseButton.click();assert.equal(f.session.status,'paused');
 for(let i=0;i<3;i++){nativeSpace(f,f.pauseButton);assert.equal(f.session.status,'paused');assert.equal(f.input.throttle,0);}
 assert.equal(f.resumes,0);nativeSpace(f,f.resumeButton);assert.equal(f.session.status,'running');assert.equal(f.resumes,1);assert.equal(f.input.throttle,0);
 emit(f.win,'keydown',{code:'KeyP',repeat:false,target:f.canvas});assert.equal(f.session.status,'paused');
 emit(f.win,'keydown',{code:'KeyP',repeat:true,target:f.canvas});assert.equal(f.session.status,'paused');
 emit(f.win,'keydown',{code:'KeyP',repeat:false,target:f.canvas});assert.equal(f.session.status,'running');assert.equal(f.resumes,2);
});
test('paused hold, toggle, accessible click, canvas and all three keyboard pedals remain zero and never advance time',t=>{
 const f=fixture(t);f.input.configure(3);
 for(const toggleMode of [false,true]){
  f.toggle.checked=toggleMode;emit(f.toggle,'change');
  for(const [i,p]of f.pedals.entries())emit(p.throttle,'pointerdown',{button:0,pointerId:i+1});
  assert.ok(f.input.readAll().every(p=>p.throttle===1));f.actions.pause();
  const elapsed=f.session.elapsed,count=f.activities;
  for(const [i,p]of f.pedals.entries()){
   emit(p.throttle,'touchstart');emit(p.throttle,'pointerdown',{button:0,pointerId:i+4});emit(p.throttle,'pointerup',{pointerId:i+4});emit(p.throttle,'click',{detail:0});
   emit(p.lane,'pointerdown',{button:0,pointerId:i+10});emit(p.lane,'click',{detail:1});
   emit(f.win,'keydown',{code:['Space','KeyW','KeyI'][i],repeat:false,target:f.canvas});
  }
  emit(f.canvas,'pointerdown',{button:0,pointerId:20});
  for(let i=0;i<120;i++)f.session.update(1/120,f.input.readAll());
  assert.equal(f.session.status,'paused');assert.equal(f.session.elapsed,elapsed);assert.equal(f.activities,count);
  assert.ok(f.input.readAll().every(p=>p.throttle===0&&!p.switchLane));
  f.actions.resume();assert.ok(f.input.readAll().every(p=>p.throttle===0&&!p.switchLane));
 }
});
test('dialogs, background visibility and loading block input and explicit resume until accessible again',t=>{
 const f=fixture(t,'countdown');f.toggle.checked=true;emit(f.toggle,'change');f.pedals[0].throttle.click();assert.equal(f.input.throttle,1);
 f.doc.dialog={open:true};assert.equal(f.input.read().throttle,0,'opening a modal drains any existing latch');
 emit(f.canvas,'pointerdown',{button:0,pointerId:1});f.pedals[0].throttle.click();assert.equal(f.input.read().throttle,0);
 f.actions.pause();assert.equal(f.actions.resume(),false);emit(f.win,'keydown',{code:'KeyP',repeat:false,target:f.canvas});assert.equal(f.session.status,'paused');
 f.doc.dialog=null;f.doc.hidden=true;emit(f.doc,'visibilitychange');assert.equal(f.actions.resume(),false);f.pedals[0].throttle.click();assert.equal(f.input.throttle,0);
 f.doc.hidden=false;f.loading=true;assert.equal(f.actions.resume(),false);f.loading=false;
 assert.equal(f.actions.resume(),true);assert.equal(f.session.status,'countdown');assert.equal(f.input.throttle,0);
 f.pedals[0].throttle.click();assert.equal(f.input.throttle,1);f.doc.hidden=true;emit(f.doc,'visibilitychange');f.doc.hidden=false;assert.equal(f.input.throttle,0,'backgrounding cannot retain a toggle');
});
