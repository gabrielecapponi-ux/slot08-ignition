import { THEMES } from '../track/themes.js';
import { PHYSICS } from '../core/config.js';
import { bodyPose } from '../physics/grip.js';

/** Same interpolation as the 3D body; camera and drawing share this exact pose. */
export function canvasCarPose(car, alpha = 1) {
  if (car.crash) return car.crash;
  const p = car.pose, previous = car.previousPose ?? p, blend = (a,b) => a + (b-a)*alpha;
  return bodyPose({...p, x:blend(previous.x,p.x), y:blend(previous.y,p.y), z:blend(previous.z,p.z)},
    blend(car.previousDrift ?? car.driftAngle, car.driftAngle));
}
export function canvasFraming(session, width, height, alpha = 1) {
  const focus = canvasCarPose(session.player, alpha), center = {x:focus.x,y:focus.y-focus.z*.45};
  let horizontal=2.75,vertical=3.75;
  if(session.isLocal) for(const car of session.players) {
    const p=canvasCarPose(car,alpha);horizontal=Math.max(horizontal,Math.abs(p.x-center.x)+.5);
    vertical=Math.max(vertical,Math.abs(p.y-p.z*.45-center.y)+.5);
  }
  return {center,scale:Math.min(width/(horizontal*2),height/(vertical*2))};
}

/** Playable no-WebGL fallback. Never runs concurrently with the 3D renderer. */
export class Canvas2D {
  constructor(canvas,track,{onStatus}={}) {
    this.kind='2d';this.canvas=canvas;this.track=track;this.ctx=canvas.getContext('2d');this.view='top';
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();onStatus?.('VISTA 2D · COMPATIBILITÀ');
  }
  resize() {this.dirty=true;const r=this.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);this.canvas.width=r.width*d;this.canvas.height=r.height*d;}
  setView(view) {this.view=view;this.dirty=true;}
  setGarage(flag,appearance,upgrades) {this.garage=flag;this.preview={appearance,upgrades};this.dirty=true;}
  setGarageView() {}
  path(start,end,offset=0) {
    const c=this.ctx;c.beginPath();
    for(let s=start;s<=end+.015;s+=.025) {
      const p=this.track.sample(Math.min(s,end)),bank=p.bank||0;
      const x=p.x+p.nx*offset*Math.cos(bank),y=p.y+p.ny*offset*Math.cos(bank)-(p.z-offset*Math.sin(bank))*.45;
      if(s===start)c.moveTo(x,y);else c.lineTo(x,y);
    }
  }
  road(start,end) {
    const c=this.ctx;this.path(start,end);c.strokeStyle='#101513';c.lineWidth=.76;c.stroke();this.path(start,end);c.strokeStyle='#303534';c.lineWidth=.70;c.stroke();
    for(const d of [-PHYSICS.laneOffset,PHYSICS.laneOffset]) {
      this.path(start,end,d);c.strokeStyle='#0c1110';c.lineWidth=.035;c.stroke();
      for(const side of [-1,1]){this.path(start,end,d+side*.026);c.strokeStyle='#afb1a5';c.lineWidth=.010;c.stroke();}
    }
    for(let s=start;s<end;s+=.24) {
      const p=this.track.sample(s);if(!p.curvature)continue;
      for(const side of [-1,1]) {
        this.path(s,Math.min(s+.12,end),side*.34);c.lineWidth=.055;c.strokeStyle='#d26952';c.stroke();
        this.path(s+.12,Math.min(s+.24,end),side*.34);c.strokeStyle='#ede8d5';c.stroke();
      }
    }
  }
  drawCar(car, alpha=1) {
    const p=canvasCarPose(car,alpha),c=this.ctx;c.save();c.translate(p.x,p.y-p.z*.45);c.rotate(p.angle);
    if(car.crash) {const roll=Math.cos(car.crash.roll||0);c.scale(1,Math.max(.24,Math.abs(roll)));c.globalAlpha=car.crash.phase==='recovering'?.8:1;}
    if(car.skid>.16) {c.strokeStyle='#121719aa';c.lineWidth=.018;for(const side of [-1,1]){c.beginPath();c.moveTo(-.12,side*.06);c.lineTo(-.31,side*.06);c.stroke();}}
    c.shadowColor='#0008';c.shadowBlur=.07*this.scale;c.fillStyle=car.crash&&Math.cos(car.crash.roll)<0?'#4b5661':car.color;c.fillRect(-.15,-.07,.30,.14);
    c.shadowBlur=0;c.fillStyle='#162526';c.fillRect(-.07,-.05,.13,.10);c.fillStyle='#151a17';c.fillRect(-.14,-.09,.035,.18);
    c.fillStyle='#eee8d7';c.fillRect(.115,-.055,.022,.025);c.fillRect(.115,.03,.022,.025);c.restore();
  }
  render(session,alpha=1) {
    if(this.track!==session.track){this.track=session.track;this.resize();}
    const c=this.ctx,w=this.canvas.width,h=this.canvas.height;
    if(this.garage) {
      c.setTransform(1,0,0,1,0,0);c.fillStyle='#152330';c.fillRect(0,0,w,h);c.save();c.translate(w*(w/h<.9?.5:.7),h*(w/h<.9?.22:.5));
      const size=Math.min(w*.85,h)*1.5;this.scale=size;c.scale(size,size);
      this.drawCar({...session.player,color:this.preview.appearance.paint,crash:null,previousPose:null,previousDrift:0,pose:{x:0,y:0,z:0,angle:0,tx:1,ty:0},driftAngle:0});c.restore();return;
    }
    const key=[session.status,session.mode,session.player.distance,session.player.state].join('|');
    if(!['running','countdown'].includes(session.status)&&!this.dirty&&this.lastKey===key)return;this.lastKey=key;this.dirty=false;
    const {center,scale}=canvasFraming(session,w,h,alpha);this.scale=scale;
    c.setTransform(1,0,0,1,0,0);c.fillStyle=(THEMES[this.track.theme]??THEMES.forest).ground;c.fillRect(0,0,w,h);
    c.setTransform(scale,0,0,scale,w/2-center.x*scale,h/2-center.y*scale);c.lineCap='butt';this.road(0,this.track.length);
    for(const hazard of session.hazards??[]) {
      this.path(hazard.distance,hazard.distance+hazard.length,(hazard.lane===0?-1:1)*PHYSICS.laneOffset);
      c.strokeStyle=hazard.phase==='warning'?'#ffbf32':hazard.color;c.lineWidth=.18;c.globalAlpha=hazard.phase==='warning'?.5:.85;c.stroke();c.globalAlpha=1;
    }
    session.cars.forEach(a=>this.drawCar(a,alpha));
    for(const gate of this.track.switches){const p=this.track.sample(gate.start);c.fillStyle='#c6f568';c.font='.14px monospace';c.fillText('X',p.x,p.y-p.z*.45);}
  }
  destroy(){this.resizeObserver.disconnect();}
}
