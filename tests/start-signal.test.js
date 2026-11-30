import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {START_SIGNAL,litStartLamps} from '../src/motion/start-signal.js';
import {startFunctions,startTemplateScript} from '../src/motion/start-composition.js';

test('the editable start board uses the game clock, lamp masks and embedded PNG',async()=>{
 const source=await readFile(new URL('../assets/grid-signal.png',import.meta.url));
 const standalone=await readFile(new URL('../motion/slot08-semaforo.jsx',import.meta.url),'utf8');
 assert.equal(standalone,startTemplateScript());
 assert.doesNotThrow(()=>new vm.Script(standalone));
 const width=source.readUInt32BE(16),height=source.readUInt32BE(20)/2;
 const layers=[];
 let written='',finished=false,markerTime;
 function File(path){
   if(!(this instanceof File))return new File(path);
   this.parent={fsName:'/job',parent:{fsName:'/'}};
   this.exists=false;this.length=0;
   this.open=()=>true;
   this.write=s=>{written+=s;};
   this.close=()=>{this.exists=true;this.length=written.length;finished=true;};
 }
 function layer(){
   const props=new Map();
   const property=name=>{
     if(!props.has(name))props.set(name,{property,addProperty:property,setValue(value){this.value=value;}});
     return props.get(name);
   };
   const item={property};layers.push(item);return item;
 }
 const context={start:START_SIGNAL.duration,File,$:{fileName:'/job/race.jsx'},Shape:class{},
   ImportOptions:class{},MarkerValue:class{},encoded:source.toString('base64'),
   app:{project:{importFile:()=>({width,height:height*2}),
     items:{addComp(name,w,h,aspect,duration){return {width:w,height:h,duration,layers:{add:layer},markerProperty:{setValueAtTime(t){markerTime=t;}}};}}}}};
 const comp=vm.runInNewContext(startFunctions()+'buildStartComposition(startTiming,encoded);',context);
 assert.equal(finished,true);
 assert.deepEqual(Buffer.from(written,'latin1'),source);
 assert.equal(comp.width,width);assert.equal(comp.height,height);
 assert.equal(comp.duration,START_SIGNAL.duration+START_SIGNAL.release);
 assert.equal(layers.length,1+START_SIGNAL.lamps);assert.equal(markerTime,START_SIGNAL.duration);
 for(let i=1;i<layers.length;i++){
   const l=layers[i],edges=l.property('ADBE Mask Shape').value.vertices;
   assert.equal(edges[0][0],(i-1)*width/START_SIGNAL.lamps);assert.equal(edges[1][0],i*width/START_SIGNAL.lamps);
   assert.equal(edges[0][1],height);assert.equal(edges[2][1],height*2);
   assert.equal(l.inPoint,(i-1)*START_SIGNAL.interval);assert.equal(l.outPoint,markerTime);
 }
 for(let tick=0;tick<=START_SIGNAL.duration*120;tick++){
   const t=tick/120;
   const illuminated=layers.slice(1).filter(l=>l.inPoint<=t&&l.outPoint>t).length;
   assert.equal(illuminated,litStartLamps(START_SIGNAL.duration-t));
 }
});
