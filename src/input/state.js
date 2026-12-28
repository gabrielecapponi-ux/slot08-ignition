/** DOM-free state allows independent switches, keys and touches per player. */
export class DriverInput {
  constructor(){this.switchCount=0;this.held=new Set();this.latched=false;this.pendingSwitch=false;this.bookOnly=false;}
  press(source,toggle=false){if(toggle)this.latched=!this.latched;else this.held.add(source);}
  requestSwitch(){this.pendingSwitch=true;this.bookOnly=false;this.switchCount++;}
  /** A flick can only book the crossover: repeating it never cancels. */
  bookSwitch(){if(this.pendingSwitch)return;this.pendingSwitch=true;this.bookOnly=true;this.switchCount++;}
  requestPower(){this.pendingPower=true;}
  requestRewind(){this.pendingRewind=true;}
  get throttle(){return this.latched||this.held.size>0?1:0;}
  read(){const input={throttle:this.throttle,switchLane:this.pendingSwitch};if(this.pendingSwitch&&this.bookOnly)input.bookOnly=true;this.pendingSwitch=false;this.bookOnly=false;if(this.pendingRewind){input.useRewind=true;this.pendingRewind=false;}if(this.pendingPower){input.usePower=true;this.pendingPower=false;}return input;}
  clear(){this.held.clear();this.latched=false;this.pendingSwitch=false;this.bookOnly=false;this.pendingPower=false;this.pendingRewind=false;}
}
export const PLAYER_KEYS = [
  {gas:'Space',lane:['Escape','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight']},
  {gas:'KeyW',lane:['KeyE']},
  {gas:'KeyI',lane:['KeyO']},
];

export function normalizePower(value){const n=Number(value);return Number.isFinite(n)?Math.max(.2,Math.min(1,Math.round(n*20)/20)):.65;}
