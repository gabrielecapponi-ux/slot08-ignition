import { DriverInput, PLAYER_KEYS, normalizePower } from './state.js';
import {SwipeLane53} from './swipe53.js';
/** Milliseconds a finger rests on a button before it also counts as gas. */
export const BUTTON_GAS=160;
export class InputController {
  constructor({canvas,throttle,lane,toggle,extra=[],onPause,onActivity,onCamera=()=>{},isDriving=()=>true}){
    this.states=Array.from({length:3},()=>new DriverInput());this.playerCount=1;this.power=[1,1,1];this.toggleMode=false;this.onActivity=onActivity;this.abort=new AbortController();
    this.canDrive=()=>isDriving()&&!document.hidden&&!document.querySelector('dialog[open]');
    const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{...options,signal:this.abort.signal});
    on(window,'keydown',e=>{
      if(document.hidden||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
      if(e.code==='KeyP'&&!e.repeat){e.preventDefault();onPause();return;}
      if(!this.canDrive())return;
      if(e.code==='KeyR'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();if(!e.repeat){this.states[0].requestRewind();onActivity();}return;}
      if(e.code==='KeyX'){e.preventDefault();if(!e.repeat){this.states[0].requestPower();onActivity();}return;}
      if(['Digit1','Digit2','Digit3'].includes(e.code)){e.preventDefault();this.setPower(0,[.65,.85,1][Number(e.code.at(-1))-1]);return;}
      if(['ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();this.setPower(0,this.power[0]+(e.code==='ArrowUp'?.05:-.05));return;}
      for(let i=0;i<this.playerCount;i++){
        const map=PLAYER_KEYS[i],state=this.states[i];
        if(e.code===map.gas){e.preventDefault();if(!e.repeat){state.press(e.code,this.toggleMode);onActivity();}return;}
        if(map.lane.includes(e.code)){e.preventDefault();if(!e.repeat){state.requestSwitch();onActivity();}return;}
      }
      if(e.code==='KeyC'&&!e.repeat){e.preventDefault();onCamera();}
    });
    on(window,'keyup',e=>{PLAYER_KEYS.forEach((map,i)=>{if(map.gas===e.code)this.states[i].held.delete(e.code);});});
    // iOS may begin native selection/callouts without a contextmenu event.
    // Cancel only the initial touch on a live driving surface; Pointer Events
    // still own the throttle and release, so a touch never presses twice.
    const protectHold=(node,enabled)=>{
      const prevent=e=>{if(enabled()&&e.cancelable)e.preventDefault();};
      on(node,'touchstart',prevent,{passive:false});
      for(const type of ['selectstart','contextmenu','dragstart'])on(node,type,prevent);
    };
    const attach=(node,i,canvasInput=false)=>{
      const swipe=new SwipeLane53();
      protectHold(node,()=>this.canDrive()&&i<this.playerCount&&(!canvasInput||this.playerCount===1));
      on(node,'pointerdown',e=>{if(e.button!==0||!this.canDrive()||i>=this.playerCount||canvasInput&&this.playerCount>1)return;e.preventDefault();node.setPointerCapture(e.pointerId);this.states[i].press(`pointer-${e.pointerId}`,this.toggleMode);if(e.pointerType==='touch')swipe.down(e.pointerId,e.clientX,e.clientY,e.timeStamp);onActivity();});
      on(node,'pointermove',e=>{
        if(e.pointerType!=='touch'||!this.canDrive())return;
        const flick=swipe.move(e.pointerId,e.clientX,e.clientY,e.timeStamp);if(!flick)return;
        // In on/off mode the press that began this flick was not meant for the gas.
        if(this.toggleMode&&!swipe.points.get(e.pointerId).undone){this.states[i].latched=!this.states[i].latched;swipe.points.get(e.pointerId).undone=true;}
        if(flick==='power')this.states[i].requestPower();else this.states[i].bookSwitch();onActivity();
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])on(node,type,e=>{swipe.up(e.pointerId);this.states[i].held.delete(`pointer-${e.pointerId}`);});
    };
    // On a phone the whole screen is the gas, buttons included: a thumb that stays
    // on Turbo or Scambio keeps the car driving. A short tap never adds gas.
    this.keepGas=node=>{
      const waiting=new Map(),end=e=>{clearTimeout(waiting.get(e.pointerId));waiting.delete(e.pointerId);this.states[0].held.delete(`button-${e.pointerId}`);};
      on(node,'pointerdown',e=>{
        if(e.pointerType!=='touch'||this.toggleMode||this.playerCount>1||!this.canDrive())return;
        waiting.set(e.pointerId,setTimeout(()=>{if(waiting.has(e.pointerId)&&this.playerCount===1&&this.canDrive())this.states[0].press(`button-${e.pointerId}`);},BUTTON_GAS));
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])on(node,type,end);
      this.abort.signal.addEventListener('abort',()=>{for(const id of waiting.values())clearTimeout(id);waiting.clear();});
    };
    this.keepGas(lane);
    [{throttle,lane},...extra].forEach((buttons,i)=>{
      attach(buttons.throttle,i);
      on(buttons.throttle,'click',e=>{if(e.detail===0&&this.canDrive()&&i<this.playerCount&&!this.states[i].held.has(PLAYER_KEYS[i].gas)){this.states[i].latched=!this.states[i].latched;onActivity();}});
      const requestLane=()=>{
        if(!this.canDrive()||i>=this.playerCount)return;
        this.states[i].requestSwitch();onActivity();
      };
      // A thumb may still be resting on the button as the guide reaches the points.
      // The subsequent native click belongs to this same press.
      protectHold(buttons.lane,()=>this.canDrive()&&i<this.playerCount);
      let pointerPress=false;
      on(buttons.lane,'pointerdown',e=>{
        if(e.button!==0)return;
        pointerPress=true;requestLane();
      });
      on(buttons.lane,'pointercancel',()=>{pointerPress=false;});
      on(buttons.lane,'click',e=>{
        const delivered=pointerPress&&e.detail>0;
        pointerPress=false;
        if(!delivered)requestLane();
      });
    });
    for(const button of document.querySelectorAll('[data-power]'))on(button,'click',()=>{this.setPower(Number(button.dataset.pilot),Number(button.dataset.power));});
    for(const slider of document.querySelectorAll('[data-gas-slider]'))on(slider,'input',()=>this.setPower(Number(slider.dataset.gasSlider),Number(slider.value)/100));
    for(const button of document.querySelectorAll('[data-gas-step]'))on(button,'click',()=>{const i=Number(button.dataset.pilot);this.setPower(i,this.power[i]+Number(button.dataset.gasStep));});
    attach(canvas,0,true);on(toggle,'change',()=>{this.clear();this.toggleMode=toggle.checked;});on(window,'blur',()=>this.clear());
    if(document.addEventListener)on(document,'visibilitychange',()=>{if(document.hidden)this.clear();});
  }
  setPower(index,value){if(index>=0&&index<3)this.power[index]=normalizePower(value);}
  configure(count){this.clear();this.playerCount=Math.max(1,Math.min(3,count));}
  get throttle(){if(!this.canDrive())this.clear();return this.states[0].throttle;}
  read(){if(!this.canDrive())this.clear();return {...this.states[0].read(),throttle:this.states[0].throttle*this.power[0]};}
  readAll(){if(!this.canDrive())this.clear();return this.states.slice(0,this.playerCount).map((s,i)=>({...s.read(),throttle:s.throttle*this.power[i]}));}
  clear(index){if(Number.isInteger(index))this.states[index]?.clear();else this.states.forEach(s=>s.clear());}
  destroy(){this.clear();this.abort.abort();}
}
