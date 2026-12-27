// What a phone can add to a race: a tap you can feel and a screen that stays on.
// Safari on iPhone does not offer vibration to web pages; there it stays off.
export const HAPTICS=Object.freeze({tap:7,switch:12,contact:[22],obstacle:[30],landing:[16,28,16],derail:[55,45,90],launch:[10,24,26],sling:[10,20,18],finish:[30,60,30,60,70]});
export class Haptics53{
 constructor({nav=globalThis.navigator,storage=globalThis.localStorage}={}){
  this.nav=nav;this.storage=storage;this.supported=typeof nav?.vibrate==='function'&&(nav.maxTouchPoints??0)>0;
  let saved=null;try{saved=storage?.getItem('slot08.haptics');}catch{}
  this.enabled=saved!=='off';
 }
 set(enabled){this.enabled=!!enabled;try{this.storage?.setItem('slot08.haptics',enabled?'on':'off');}catch{}if(!enabled&&this.supported)this.nav.vibrate(0);}
 play(kind){if(!this.supported||!this.enabled||!HAPTICS[kind])return false;try{return this.nav.vibrate(HAPTICS[kind]);}catch{return false;}}
 race(event,player){
  const mine=event.car===player||event.other===player;if(!mine&&event.type!=='finish')return false;
  const kind={switch:'switch',contact:'contact','obstacle-contact':'obstacle',landing:'landing',derail:'derail',launch:'launch',sling:'sling',finish:'finish'}[event.type];
  return kind?this.play(kind):false;
 }
}
export class ScreenAwake53{
 constructor({nav=globalThis.navigator,doc=globalThis.document}={}){this.nav=nav;this.doc=doc;this.wanted=false;this.lock=null;this.pending=null;doc?.addEventListener?.('visibilitychange',()=>{if(!doc.hidden)this.keep(this.wanted);});}
 async keep(wanted){
  this.wanted=wanted;
  if(!wanted){const lock=this.lock;this.lock=null;await lock?.release?.().catch?.(()=>{});return;}
  if(this.lock&&!this.lock.released||this.pending||this.doc?.hidden||!this.nav?.wakeLock)return;
  try{this.pending=this.nav.wakeLock.request('screen');const lock=await this.pending;this.pending=null;if(this.wanted)this.lock=lock;else await lock.release();}catch{this.pending=null;}
 }
}
/** Ask the browser not to discard the career when space runs low. */
export const protectSaves=(nav=globalThis.navigator)=>{try{return nav?.storage?.persist?.().catch(()=>false)??false;}catch{return false;}};
