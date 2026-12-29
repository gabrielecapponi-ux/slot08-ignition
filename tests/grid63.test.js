import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveParts} from '../src/game/workshop.js';
import {dressGrid63,shell63,wearing63} from '../src/render/grid63.js';
const grid=(player,names)=>[{id:'player',chassis:player,name:'Tu'},...names.map((name,i)=>({id:'ai-'+(i+1),ai:true,name,chassis:1,color:'#fff'}))],NAMES=['Volt','Apex','Nitro','Nyx','Sol','Vega','Kiro'];
test('rivals look different from each other and from the player, whatever they drive by the rules',()=>{
 for(let player=0;player<9;player++){
  const cars=dressGrid63(grid(player,NAMES)),shapes=cars.slice(1).map(shell63);
  assert.equal(shell63(cars[0]),player);assert.ok(new Set(shapes).size>=6,player+': '+shapes);assert.ok(!shapes.slice(0,6).includes(player));
  assert.ok(cars.slice(1).every(c=>c.chassis===1),'the rules are untouched');
 }
});
test('a known rival keeps the same car from race to race; Zero keeps his own',()=>{
 const a=dressGrid63(grid(0,NAMES)),b=dressGrid63(grid(0,[...NAMES].reverse()));for(const n of NAMES.slice(0,6))assert.equal(shell63(a.find(c=>c.name===n)),shell63(b.find(c=>c.name===n)));
 const duel=[{id:'player',chassis:2},{id:'ai-1',ai:true,name:'Zero',chassis:0}];dressGrid63(duel,{id:'zero'});assert.equal(shell63(duel[1]),0);
});
test('the model shop sees the borrowed body and everything else of the real car',()=>{
 const cars=dressGrid63(grid(0,NAMES)),car=cars[1],view=wearing63(car);assert.equal(view.chassis,3);assert.equal(view.name,'Volt');assert.equal(car.chassis,1);car.color='#123456';assert.equal(view.color,'#123456');
});
test('tuning makes a car faster, not uglier: only parts picked by hand change its shape',()=>{
 const mine={id:'player',chassis:2,appearance:{wing:4},upgrades:{motor:20,grip:20,brake:20}},look=effectiveParts(wearing63(mine));
 assert.equal(look.wing,4);for(const k of ['hood','exhaust','wheels','aero'])assert.equal(look[k],0,k);assert.equal(mine.upgrades.motor,20);
 const rival={id:'ai-1',ai:true,name:'Volt',chassis:1,appearance:{wing:7,decal:3},upgrades:{motor:30}},seen=effectiveParts(wearing63(rival));
 for(const k of ['wing','hood','exhaust','wheels','aero','decal'])assert.equal(seen[k],0,k);assert.equal(rival.appearance.wing,7);
});
