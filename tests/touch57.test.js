import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {InputController,BUTTON_GAS} from '../src/input/controller.js';

class Node57 extends EventTarget{setPointerCapture(){}}
const send=(node,type,data={})=>node.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{button:0,pointerId:1,pointerType:'touch',clientX:0,clientY:0,...data}));
function rig(options={}){
 globalThis.window=new Node57();globalThis.document=Object.assign(new Node57(),{hidden:false,querySelector:()=>null,querySelectorAll:()=>[]});
 const canvas=new Node57(),throttle=new Node57(),lane=new Node57(),toggle=new Node57();let driving=true;
 const input=new InputController({canvas,throttle,lane,toggle,onPause(){},onActivity(){},isDriving:()=>driving});
 return{input,canvas,lane,stop:()=>{driving=false;}};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('the whole track is the gas',()=>{const r=rig();send(r.canvas,'pointerdown');assert.equal(r.input.throttle,1);send(r.canvas,'pointerup');assert.equal(r.input.throttle,0);r.input.destroy();});
test('a thumb kept on a button drives on, a tap adds no gas',async()=>{
 const r=rig();send(r.lane,'pointerdown');assert.equal(r.input.throttle,0);send(r.lane,'pointerup');await wait(BUTTON_GAS+40);assert.equal(r.input.throttle,0);
 assert.equal(r.input.read().switchLane,true);
 send(r.lane,'pointerdown',{pointerId:2});await wait(BUTTON_GAS+40);assert.equal(r.input.throttle,1);send(r.lane,'pointercancel',{pointerId:2});assert.equal(r.input.throttle,0);
 send(r.lane,'pointerdown',{pointerId:3});r.stop();await wait(BUTTON_GAS+40);assert.equal(r.input.states[0].held.size,0,'a pause cancels it');
 r.input.destroy();
});
test('two players on one screen keep their own pedals',async()=>{const r=rig();r.input.configure(2);send(r.lane,'pointerdown');await wait(BUTTON_GAS+40);assert.equal(r.input.throttle,0);r.input.destroy();});
test('the phone layout stacks Turbo over Scambio and frees the rest for the gas',()=>{
 const css=readFileSync(new URL('../src/ui/touch57.css',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/real55\.css[^>]*>\s*<link rel="stylesheet" href="src\/ui\/touch57\.css/);
 assert.match(css,/#power53\{order:1\}/);assert.match(css,/\.lane-button\{order:2\}/);assert.match(css,/\.race-readout\{pointer-events:none/);assert.match(css,/\.throttle-button\{[^}]*pointer-events:none!important/);
});

test('a slow press on a menu control presses it instead of selecting its label',()=>{
 const css=readFileSync(new URL('../src/ui/mobile42.css',import.meta.url),'utf8');
 const rule=css.match(/(?:^|\n)button,button \*,[^{]*\{[^}]*\}/)?.[0]??'';
 for(const part of ['[role=button]','summary','nav a','-webkit-user-select:none','-webkit-touch-callout:none'])assert.ok(rule.includes(part),part);
});
