import test from 'node:test';
import assert from 'node:assert/strict';
import {LoadingScreen} from '../src/ui/loading.js';

// A deterministic DOM/timing fixture exercises lifecycle behavior without
// running a second renderer or introducing a browser dependency to npm test.
class Node extends EventTarget{
 constructor(tag,doc){super();this.tagName=tag.toUpperCase();this.doc=doc;this.dataset={};this.style={};this.attributes=new Map();this.classList={add(){}};this.hidden=false;this.isConnected=true;this.children=[];this.textContent='';}
 set id(value){this._id=value;this.doc.ids.set(value,this);}get id(){return this._id;}
 set innerHTML(markup){this.markup=markup;this.nodes=new Map([...markup.matchAll(/data-loading="([^"]+)"/g)].map(([,key])=>[key,new Node(key==='retry'?'button':'div',this.doc)]));this.steps=[...markup.matchAll(/data-loading-stage="([^"]+)"/g)].map(([,key])=>{const n=new Node('li',this.doc);n.dataset.loadingStage=key;return n;});this.children=[...this.nodes.values(),...this.steps];}
 querySelector(selector){return this.nodes.get(selector.match(/="([^"]+)"/)[1]);}querySelectorAll(){return this.steps;}
 setAttribute(key,value){this.attributes.set(key,String(value));if(key==='open')this.open=true;}removeAttribute(key){this.attributes.delete(key);if(key==='open')this.open=false;}getAttribute(key){return this.attributes.get(key)??null;}
 appendChild(node){this.children.push(node);return node;}contains(node){return this===node||this.children.includes(node);}
 focus(){this.doc.activeElement=this;}showModal(){this.open=true;this.modal=true;this.opens=(this.opens??0)+1;}close(){this.open=false;this.modal=false;}
 replaceWith(node){this.doc.ids.set(node.id,node);this.isConnected=false;}remove(){this.isConnected=false;this.doc.ids.delete(this.id);}
}
function fixture({host='dialog'}={}){
 const doc=new EventTarget();doc.ids=new Map();doc.createElement=tag=>new Node(tag,doc);doc.getElementById=id=>doc.ids.get(id)??null;doc.body=new Node('body',doc);
 let sequence=0;const frames=new Map(),timers=new Map();doc.defaultView={requestAnimationFrame:fn=>{frames.set(++sequence,fn);return sequence;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>{timers.set(++sequence,fn);return sequence;},clearTimeout:id=>timers.delete(id),location:{reload(){}}};
 const flush=map=>{const jobs=[...map.values()];map.clear();jobs.forEach(fn=>fn());};
 const app=new Node('main',doc);app.id='app';app.inert=false;const focus=new Node('button',doc);app.appendChild(focus);doc.activeElement=focus;
 let boot;if(host){boot=new Node(host,doc);boot.id='loading-screen';boot.setAttribute('open','');doc.body.appendChild(boot);}
 const ui=new LoadingScreen(doc);return {ui,doc,app,focus,boot,frame:()=>flush(frames),timers:()=>flush(timers),pending:()=>frames.size+timers.size};
}

test('loading reuses the boot dialog and only displays coordinator progress',()=>{
 const f=fixture(),{ui}=f;assert.equal(ui.root,f.boot);ui.begin();assert.equal(ui.root.modal,true);assert.equal(f.app.inert,true);
 ui.update(41.8,{stage:'track',detail:'Curve e paesaggio'});const announced=ui.nodes.status.textContent;
 assert.equal(ui.nodes.percent.textContent,'41');assert.equal(ui.nodes.progress.getAttribute('aria-valuenow'),'41');assert.equal(ui.nodes.fill.style.transform,'scaleX(0.418)');
 f.timers();f.frame();assert.equal(ui.progress,41.8,'time alone never invents progress');
 ui.update(48,{detail:'Luci pronte'});assert.equal(ui.nodes.status.textContent,announced,'individual assets/percentages are not announced');
 ui.update(NaN);assert.equal(ui.progress,48);ui.update(-2);assert.equal(ui.progress,0);ui.update(120);assert.equal(ui.progress,100);
 ui.destroy();assert.equal(f.app.inert,false);assert.equal(f.doc.activeElement,f.focus);
});
test('100% stays visible for two paints and a late update cannot undo completion',async()=>{
 const f=fixture(),{ui}=f;ui.begin();ui.update(75);const finished=ui.complete();
 assert.equal(ui.progress,100);assert.equal(ui.root.hidden,false);assert.equal(ui.complete(),finished);
 ui.update(82);assert.equal(ui.progress,100);f.frame();assert.equal(ui.root.hidden,false);f.frame();assert.equal(ui.root.hidden,false);f.frame();assert.equal(await finished,true);
 assert.equal(ui.root.hidden,true);assert.equal(f.app.inert,false);assert.equal(f.pending(),0);
});
test('a new load cancels old completion without hiding or unlocking the new scene',async()=>{
 const f=fixture(),{ui}=f;ui.begin();const old=ui.complete();ui.begin({stage:'workshop',detail:'Nuova gara'});f.frame();f.timers();
 assert.equal(await old,false);assert.equal(ui.root.hidden,false);assert.equal(ui.progress,0);assert.equal(f.app.inert,true);
 assert.equal(ui.root.opens,2,'each begin returns above other top-layer dialogs');ui.destroy();assert.equal(f.pending(),0);
});
test('failed loads preserve actual progress, can retry and cannot be dismissed with Escape',async()=>{
 const f=fixture({host:'section'}),{ui}=f;assert.equal(ui.root.tagName,'DIALOG');assert.equal(f.boot.isConnected,false);ui.begin();ui.update(27);
 let retries=0;ui.fail('Rete non disponibile.',{retry:()=>{retries++;ui.begin({detail:'Riproviamo'});}});
 assert.equal(ui.progress,27);assert.equal(ui.nodes.retry.hidden,false);assert.equal(ui.nodes.detail.textContent,'Rete non disponibile.');assert.equal(await ui.complete(),false);
 const cancel=new Event('cancel',{cancelable:true});ui.root.dispatchEvent(cancel);assert.equal(cancel.defaultPrevented,true);
 ui.nodes.retry.dispatchEvent(new Event('click'));assert.equal(retries,1);assert.equal(ui.progress,0);assert.equal(ui.root.dataset.state,'loading');ui.destroy();
});
test('a suspended animation clock and destruction both settle pending completion',async()=>{
 const f=fixture({host:null}),{ui}=f;ui.begin();const done=ui.complete();f.timers();assert.equal(await done,true);
 ui.begin();const canceled=ui.complete();ui.destroy();assert.equal(await canceled,false);assert.equal(f.pending(),0);assert.equal(ui.root.isConnected,false);
});
test('the real track follows resource progress; launch skip is separate from loading and cleaned up',async()=>{
 const f=fixture(),{ui}=f;ui.begin();
 const track={length:10,bounds:{minX:0,maxX:10,minY:0,maxY:4},laneCount:4,level:{name:'Circuito selezionato'},sample:s=>({x:(s%10),y:2,z:0})};
 ui.setTrack(track);ui.update(32);
 assert.equal(ui.root.dataset.track,'true');assert.equal(ui.nodes['track-name'].textContent,'Circuito selezionato');
 assert.equal(ui.nodes['track-route'].style.strokeDashoffset,'68');assert.ok(ui.nodes['track-bed'].getAttribute('d').startsWith('M'));
 let skipped=0;ui.bindLaunch({skip:()=>skipped++});ui.updateLaunch({status:'countdown'},true);assert.equal(ui.skipButton.hidden,true);
 const complete=ui.complete();f.timers();await complete;ui.updateLaunch({status:'countdown'},true);assert.equal(ui.skipButton.hidden,false);
 const key=new Event('keydown',{cancelable:true});key.key=' ';ui.skipButton.dispatchEvent(key);
 assert.equal(key.defaultPrevented,true,'Space activates skip without reaching the throttle shortcut');assert.equal(skipped,1);assert.equal(ui.skipButton.hidden,true);
 ui.updateLaunch({status:'running'},true);assert.equal(ui.skipButton.hidden,true);ui.begin();assert.equal(ui.root.dataset.track,'false');
 ui.destroy();assert.equal(ui.skipButton.isConnected,false);assert.equal(f.pending(),0);
});
test('the loading page can step aside while work goes on behind the menu, without claiming 100%',()=>{
 const f=fixture(),{ui}=f;ui.begin();ui.update(37);ui.dismiss();
 assert.equal(ui.active,false);assert.equal(ui.root.hidden,true);assert.equal(f.app.inert,false);assert.equal(f.pending(),0);assert.ok(ui.progress<100);
 ui.begin();assert.equal(ui.active,true,'a player faster than the phone still sees what is being prepared');ui.destroy();
});
