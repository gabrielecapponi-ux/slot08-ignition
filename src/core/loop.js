import { PHYSICS } from './config.js';

/** Bounded fixed-step accumulator. Rendering never changes physics dt. */
export class FixedLoop {
  constructor(update, render, timeScale = () => 1) { this.update = update; this.timeScale = timeScale; this.render = render; this.accumulator = 0; this.last = null; this.id = 0; this.running=false;this.generation=0; this.renderInterval=0;this.renderAccumulator=0; }
  setRenderRate(fps){this.renderInterval=1/Math.max(30,Math.min(120,Number(fps)||120));}
  frame = now => {
    const generation=this.generation;
    const delta = this.last === null ? 0 : Math.min((now - this.last) / 1000, PHYSICS.maxFrameTime);
    this.last = now;
    this.accumulator += Math.max(0, delta) * this.timeScale(Math.max(0, delta));
    while (this.accumulator >= PHYSICS.fixedStep) {
      this.update(PHYSICS.fixedStep);
      if(generation!==this.generation)return;
      this.accumulator -= PHYSICS.fixedStep;
    }
    this.renderAccumulator+=Math.max(0,delta);
    if(!this.renderInterval||this.renderAccumulator+.0008>=this.renderInterval||delta===0){
      this.render(this.accumulator / PHYSICS.fixedStep, now / 1000);
      if(generation!==this.generation)return;
      if(this.renderInterval)this.renderAccumulator-=Math.floor((this.renderAccumulator+.0008)/this.renderInterval)*this.renderInterval;
    }
    this.id = this.running ? requestAnimationFrame(this.frame) : 0;
  };
  start() { if (!this.running) {this.running=true;this.id = requestAnimationFrame(this.frame);} }
  resetClock() { this.last = null; this.accumulator = 0; this.renderAccumulator=0; }
  stop() { this.running=false;++this.generation;cancelAnimationFrame(this.id); this.id = 0; this.resetClock(); }
}
