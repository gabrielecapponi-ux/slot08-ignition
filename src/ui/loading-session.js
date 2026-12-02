import {LoadingScreen} from './loading.js';

let screen;
export function loadingScreen(){return screen??=new LoadingScreen(document);}

// Completed preparation work, not an elapsed-time animation. Each stage reports
// actual finished resources or render work; missing work never earns 100%.
export const PREPARATION_STAGES=Object.freeze({
 assets:{weight:30,scene:'workshop'},
 lighting:{weight:15,scene:'track'},
 track:{weight:20,scene:'track'},
 grid:{weight:15,scene:'grid'},
 shaders:{weight:15,scene:'grid'},
 ready:{weight:5,scene:'grid'},
});
export class PreparationProgress {
 constructor(onUpdate){this.values=new Map();this.onUpdate=onUpdate;this.percent=0;}
 update({stage,loaded=0,total=1,detail}={}){
  const definition=PREPARATION_STAGES[stage];if(!definition)return;
  const fraction=Number.isFinite(loaded)&&Number.isFinite(total)&&total>0?Math.max(0,Math.min(1,loaded/total)):0;
  this.values.set(stage,Math.max(this.values.get(stage)??0,fraction));
  this.percent=Math.floor(Object.entries(PREPARATION_STAGES).reduce((sum,[name,item])=>sum+item.weight*(this.values.get(name)??0),0));
  this.onUpdate?.(this.percent,{stage:definition.scene,detail});return this.percent;
 }
}
