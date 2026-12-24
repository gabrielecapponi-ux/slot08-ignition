import test from 'node:test';
import assert from 'node:assert/strict';
import {installScreenControls} from '../src/ui/screen.js';
function fixture(t){
 const saved=['document','window','navigator'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 const doc=new EventTarget(),win=new EventTarget(),viewport=new EventTarget(),media=new EventTarget(),styles=new Map();
 Object.assign(viewport,{height:780,scale:1});Object.assign(win,{innerHeight:844,visualViewport:viewport,matchMedia:()=>media});media.matches=false;
 doc.documentElement={style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)}};
 for(const [k,value]of Object.entries({document:doc,window:win,navigator:{standalone:false}}))Object.defineProperty(globalThis,k,{value,configurable:true});
 const button=new EventTarget();button.attrs={};button.setAttribute=(k,v)=>button.attrs[k]=v;
 const help={open:false,showModal(){this.open=true},close(){this.open=false}},close=new EventTarget(),abort=new AbortController();let pauses=0,resizes=0;
 t.after(()=>{abort.abort();for(const[k,d]of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];});
 return{doc,win,viewport,styles,button,help,abort,install:()=>installScreenControls({button,help,close,onPause:()=>pauses++,onResize:()=>resizes++,signal:abort.signal}),get pauses(){return pauses;},get resizes(){return resizes;}};
}
test('visible viewport follows browser bars and rotation without resizing under pinch zoom, and cleans up',t=>{
 const f=fixture(t);f.install();assert.equal(f.styles.get('--app-viewport-height'),'780px');assert.equal(f.resizes,1);
 f.viewport.height=640;f.viewport.dispatchEvent(new Event('resize'));assert.equal(f.styles.get('--app-viewport-height'),'640px');assert.equal(f.resizes,2);
 f.viewport.dispatchEvent(new Event('scroll'));assert.equal(f.resizes,2,'unchanged bars do not reallocate the drawing buffer');
 f.viewport.scale=2;f.viewport.height=320;f.viewport.dispatchEvent(new Event('resize'));assert.equal(f.styles.get('--app-viewport-height'),'640px');
 f.viewport.scale=1;f.viewport.height=390;f.win.dispatchEvent(new Event('orientationchange'));assert.equal(f.styles.get('--app-viewport-height'),'390px');
 f.abort.abort();assert.equal(f.styles.size,0);f.viewport.height=844;f.viewport.dispatchEvent(new Event('resize'));assert.equal(f.styles.size,0);
});
test('prefixed fullscreen works when capability flags are absent and exiting pauses without resuming',async t=>{
 const f=fixture(t);let calls=0;
 f.doc.documentElement.webkitRequestFullscreen=()=>{calls++;f.doc.webkitFullscreenElement=f.doc.documentElement;f.doc.dispatchEvent(new Event('webkitfullscreenchange'));};
 const screen=f.install();await screen.enter();assert.equal(calls,1);assert.equal(f.button.attrs['aria-pressed'],'true');assert.equal(f.pauses,0);
 f.doc.webkitFullscreenElement=null;f.doc.dispatchEvent(new Event('webkitfullscreenchange'));assert.equal(f.pauses,1);assert.equal(f.button.attrs['aria-pressed'],'false');
 f.doc.dispatchEvent(new Event('webkitfullscreenchange'));assert.equal(f.pauses,1);
});
test('fullscreen chooses the supported path and coalesces pending requests',async t=>{
 const f=fixture(t);let calls=0,resolve;
 f.doc.fullscreenEnabled=false;f.doc.webkitFullscreenEnabled=true;
 f.doc.documentElement.requestFullscreen=()=>{throw Error('disabled standard API must not be used');};
 f.doc.documentElement.webkitRequestFullscreen=()=>{calls++;return new Promise(done=>resolve=done);};
 const screen=f.install(),first=screen.enter(false),second=screen.enter(false);assert.equal(calls,1);resolve();await Promise.all([first,second]);assert.equal(f.help.open,false);
 const third=screen.enter(false);assert.equal(calls,2,'a completed request does not leave a stale lock');resolve();await third;
});
test('synchronous denials remain retryable and an aborted request cannot reopen guidance',async t=>{
 const f=fixture(t);let calls=0;
 f.doc.documentElement.requestFullscreen=()=>{calls++;throw Error('gesture denied');};
 const screen=f.install();await screen.enter(false);await screen.enter(false);assert.equal(calls,2);assert.equal(f.pauses,0);
 let reject;f.doc.documentElement.requestFullscreen=()=>new Promise((_,fail)=>reject=fail);
 const pending=screen.enter();f.abort.abort();reject(Error('closed'));await pending;assert.equal(f.help.open,false);assert.equal(f.pauses,0);
});

test('opened from the iPhone icon the game covers the display, not the shorter height iOS reports',t=>{
 const f=fixture(t),classes=new Set();f.doc.documentElement.classList={toggle:(c,on)=>on?classes.add(c):classes.delete(c)};
 Object.assign(f.win,{innerWidth:393,innerHeight:793,screen:{width:393,height:852}});f.viewport.height=793;navigator.standalone=true;
 f.install();assert.equal(f.styles.get('--app-viewport-height'),'852px');assert.ok(classes.has('app57'));
 Object.assign(f.win,{innerWidth:852,innerHeight:393});f.viewport.height=393;f.win.dispatchEvent(new Event('orientationchange'));assert.equal(f.styles.get('--app-viewport-height'),'393px');
 // A much smaller window (keyboard, split view) keeps the height it really has.
 Object.assign(f.win,{innerWidth:393,innerHeight:500});f.viewport.height=500;f.viewport.dispatchEvent(new Event('resize'));assert.equal(f.styles.get('--app-viewport-height'),'500px');
});
