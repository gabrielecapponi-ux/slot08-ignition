import test from 'node:test';
import assert from 'node:assert/strict';
import {installRacePanels} from '../src/ui/hud.js';

class Node extends EventTarget {
  open=false;focusCount=0;
  showModal(){this.open=true;}
  close(){if(this.open){this.open=false;this.dispatchEvent(new Event('close'));}}
  focus(){this.focusCount++;}
  click(){this.dispatchEvent(new Event('click'));}
}
function panels(status='running'){
  const nodes=new Map();const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);}};
  let cleared=0,resumed=0;
  const session={status,pause(){if(['running','countdown'].includes(this.status)){this.previousStatus=this.status;this.status='paused';}},resume(){if(this.status==='paused'){this.status=this.previousStatus;resumed++;}}};
  const dispose=installRacePanels(session,{clear(){cleared++;}},doc);
  return {session,doc,get:id=>doc.getElementById(id),dispose,get cleared(){return cleared;},get resumed(){return resumed;}};
}
test('telemetry releases every pedal, pauses the current phase and resumes exactly once on native close',()=>{
  for(const phase of ['running','countdown']){
    const p=panels(phase);p.get('race-details-open').click();
    assert.equal(p.session.status,'paused');assert.equal(p.get('race-telemetry').open,true);assert.equal(p.cleared,1);
    p.get('race-details-open').click();assert.equal(p.cleared,1,'repeated activation cannot replace the original resume state');
    p.get('race-details-close').click();assert.equal(p.session.status,phase);assert.equal(p.resumed,1);assert.equal(p.cleared,2);assert.equal(p.get('game').focusCount,1);
    p.get('race-telemetry').close();assert.equal(p.resumed,1);p.dispose();
  }
});
test('panels never resume a pre-existing pause, finished race, or session after disposal',()=>{
  const p=panels('paused');p.get('race-details-open').click();p.get('race-details-close').click();assert.equal(p.resumed,0);assert.equal(p.session.status,'paused');
  p.session.status='running';p.get('race-details-open').click();p.session.status='finished';p.get('race-telemetry').close();assert.equal(p.resumed,0);assert.equal(p.session.status,'finished');
  p.session.status='running';p.get('race-details-open').click();p.dispose();assert.equal(p.resumed,0);p.get('race-details-open').click();assert.equal(p.get('race-telemetry').open,false);
});
test('settings hands off to the existing graphics/audio/help dialog without leaving a second modal open',()=>{
  const p=panels('ready');
  for(const id of ['graphics-open','audio-settings','help-open','fullscreen']){
    p.get('settings-open').click();assert.equal(p.get('settings-panel').open,true);assert.equal(p.session.status,'ready');
    let sourceOpen;
    p.get(id).addEventListener('click',()=>{sourceOpen=p.get('settings-panel').open;},{once:true});
    p.get(id).click();assert.equal(sourceOpen,false);
  }
  p.session.status='paused';p.get('pause-settings-open').click();p.get('settings-close').click();assert.equal(p.session.status,'paused');assert.equal(p.resumed,0);p.dispose();
});
test('telemetry close cannot resume behind another dialog or while the document is hidden',()=>{
 for(const reason of ['hidden','dialog']){
  const p=panels();p.get('race-details-open').click();
  p.doc.hidden=reason==='hidden';p.doc.querySelector=()=>reason==='dialog'?{open:true}:null;
  p.get('race-telemetry').close();assert.equal(p.session.status,'paused');assert.equal(p.resumed,0);assert.equal(p.get('game').focusCount,0);p.dispose();
 }
});
