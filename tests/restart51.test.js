import test from 'node:test';import assert from 'node:assert/strict';
import {Profile,FRESH_BACKUP51} from '../src/game/profile.js';
const KEY='slot08.profile.v2';
const storage=raw=>{const m=new Map(raw?[[KEY,JSON.stringify(raw)]]:[]);return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m}};
test('restart51 resets progression, credits, all cars and parts only after a recoverable backup',()=>{
 const raw={careerRevision:50,progressionRevision:50,season:14,results:Array(80).fill(3),car:8,credits:9000,upgrades:{motor:30,grip:25},appearance:{paint:'#ff007c',wing:5},owned:['wing:5'],vehicles:{8:{upgrades:{motor:30},owned:['hood:5'],hardwareOwned:{motor:30}}},records:{old:3},tutorial:true};
 const s=storage(raw),p=new Profile(s);assert.equal(p.beginFreshStart51(),true);assert.deepEqual(JSON.parse(s.getItem(FRESH_BACKUP51)),raw);
 assert.equal(p.data.restartRevision,51);assert.equal(p.data.car,0);assert.equal(p.data.credits,0);assert.ok(p.data.results.every(v=>v===0));assert.ok(Object.values(p.data.upgrades).every(v=>v===0));assert.deepEqual(p.data.owned,[]);assert.deepEqual(p.data.vehicles,{});assert.deepEqual(p.data.records,{});assert.equal(p.canDrive(8),false);
 p.data.credits=500;p.upgrade('motor');const restored=new Profile(s);assert.equal(restored.beginFreshStart51(),false);assert.equal(restored.data.upgrades.motor,5);assert.equal(restored.data.credits,280);assert.deepEqual(JSON.parse(s.getItem(FRESH_BACKUP51)),raw);
});
test('failed restart backup or current save preserves current state and can retry',()=>{
 for(const fail of [FRESH_BACKUP51,KEY]){const raw={careerRevision:50,progressionRevision:50,credits:800,upgrades:{motor:10}},s=storage(raw),write=s.setItem;s.setItem=(k,v)=>{if(k===fail)throw Error('quota');write(k,v)};const p=new Profile(s);assert.equal(p.beginFreshStart51(),false);assert.equal(p.freshStartFailed51,true);assert.equal(p.data.credits,800);assert.equal(p.data.upgrades.motor,10);s.setItem=write;assert.equal(p.beginFreshStart51(),true);assert.equal(p.data.credits,0);assert.deepEqual(JSON.parse(s.getItem(FRESH_BACKUP51)),raw);}
});
test('hardware purchases change actual architecture, owned stages can be remounted without spending',()=>{
 const s=storage(),p=new Profile(s);p.data.credits=10000;p.data.arcade53.opened=7;
 assert.equal(p.upgrade('motor'),true);assert.equal(p.data.upgrades.motor,5);assert.equal(p.price('motor'),420);
 p.upgrade('motor');assert.equal(p.data.upgrades.motor,10);const coins=p.data.credits;
 assert.equal(p.mountUpgrade('motor',5),true);assert.equal(p.data.credits,coins);assert.equal(p.price('motor'),700);assert.equal(p.mountUpgrade('motor',15),false);assert.equal(p.mountUpgrade('motor',6),false);
 const q=new Profile(s);assert.equal(q.data.upgrades.motor,5);assert.equal(q.hardwareLevel('motor'),10);assert.equal(q.mountUpgrade('motor',10),true);assert.equal(q.data.credits,coins);
});
test('tyre compounds save, cost once and can be changed without buying again',()=>{
 const s=storage(),p=new Profile(s);p.data.credits=500;assert.equal(p.equip('tyres',5),true);assert.equal(p.data.credits,170);assert.equal(p.equip('tyres',0),true);assert.equal(p.equip('tyres',5),true);assert.equal(p.data.credits,170);assert.equal(p.equip('tyres',9),false);const q=new Profile(s);assert.equal(q.data.appearance.tyres,5);assert.equal(q.owns('tyres',5),true);
});
