import test from 'node:test';
import assert from 'node:assert/strict';
import {Profile} from '../src/game/profile.js';
import {DEFAULT_APPEARANCE,PAINTS,sanitizeAppearance} from '../src/game/workshop.js';
import {FACTORY_PAINTS,garagePreview,activateGaragePreview} from '../src/ui/garage-preview48.js';
import {RaceSession} from '../src/game/session.js';
function storage(initial){let raw=initial?JSON.stringify(initial):null,writes=0;return{getItem:()=>raw,setItem(key,value){if(key==='slot08.profile.v2'){raw=value;writes++;}},get writes(){return writes;}};}
function unlockTouring(profile){for(const id of [0,1,2,3,4,5])profile.data.results[id]=3;profile.data.results[9]=2;assert.equal(profile.canDrive(1),true);}

test('nine card previews keep their factory pigments and never change active car, saved equipment or credits',()=>{
 const store=storage(),profile=new Profile(store);profile.data.appearance.paint='#ff300a';profile.data.appearance.wing=5;profile.data.upgrades.motor=12;profile.data.credits=1234;
 const before=JSON.stringify(profile.data),previews=FACTORY_PAINTS.map((_,id)=>garagePreview(profile,id));
 assert.equal(new Set(previews.map(p=>p.appearance.paint)).size,9);
 assert.equal(previews[0].appearance.paint,'#ff300a');assert.equal(previews[0].appearance.wing,5);assert.equal(previews[0].upgrades.motor,12);
 for(let id=1;id<9;id++){assert.equal(previews[id].appearance.paint,FACTORY_PAINTS[id]);assert.equal(previews[id].appearance.wing,0);assert.equal(previews[id].upgrades.motor,0);}
 previews[0].appearance.paint='#000000';previews[0].upgrades.motor=30;previews[1].appearance.wheels=9;
 assert.equal(JSON.stringify(profile.data),before);assert.equal(store.writes,0);
});

test('owned-car preview uses that garage, including user paint and manual parts, without reading the active setup',()=>{
 const profile=new Profile(null);profile.data.vehicles[2]={appearance:{...DEFAULT_APPEARANCE,paint:'#6734ff',decal:8,wheels:7},upgrades:{motor:19,grip:5},owned:['wheels:7']};
 const before=JSON.stringify(profile.data),preview=garagePreview(profile,2);
 assert.equal(preview.appearance.paint,'#6734ff');assert.equal(preview.appearance.decal,8);assert.equal(preview.appearance.wheels,7);assert.equal(preview.upgrades.motor,19);assert.equal(preview.factory,false);
 assert.equal(JSON.stringify(profile.data),before);
});

test('locked car and active car cannot spend, select or save through the car-selection action',()=>{
 const store=storage(),profile=new Profile(store),before=JSON.stringify(profile.data);
 assert.equal(activateGaragePreview(profile,8),false);assert.equal(activateGaragePreview(profile,0),false);
 assert.equal(JSON.stringify(profile.data),before);assert.equal(store.writes,0);
});

test('explicit first selection applies factory colour once and persists it without charging credits or repainting the old car',()=>{
 const store=storage(),profile=new Profile(store);unlockTouring(profile);profile.data.appearance.paint='#ff007c';profile.data.appearance.wing=4;profile.data.credits=321;
 assert.equal(activateGaragePreview(profile,1),true);assert.equal(profile.data.car,1);assert.equal(profile.data.appearance.paint,FACTORY_PAINTS[1]);assert.equal(profile.data.credits,321);
 assert.equal(profile.data.vehicles[0].appearance.paint,'#ff007c');assert.equal(profile.data.vehicles[0].appearance.wing,4);
 const restored=new Profile(store);assert.equal(restored.data.car,1);assert.equal(restored.data.appearance.paint,FACTORY_PAINTS[1]);
 assert.equal(restored.equip('paint',PAINTS[3]),true);assert.equal(restored.equip('wing',2),true);const ownPaint=restored.data.appearance.paint,credits=restored.data.credits;
 assert.equal(activateGaragePreview(restored,0),true);assert.equal(activateGaragePreview(restored,1),true);
 assert.equal(restored.data.appearance.paint,ownPaint);assert.equal(restored.data.appearance.wing,2);assert.equal(restored.data.credits,credits);
});

test('a real career reward prepares the unlocked car with its factory pigment before selection',()=>{
 const store=storage(),profile=new Profile(store),race=new RaceSession();
 profile.data.appearance.paint='#ff007c';profile.data.appearance.wing=4;
 for(let i=0;i<9;i++)profile.data.results[i]=3;
 race.clubRound=9;race.reset('campaign');race.status='finished';race.player.finishedAt=10;
 const reward=profile.complete(race);assert.equal(reward.newWorld,true);assert.ok(reward.unlockedCars.includes('RS Touring'));
 assert.equal(profile.data.vehicles[1].appearance.paint,FACTORY_PAINTS[1]);
 assert.equal(garagePreview(profile,1).appearance.paint,FACTORY_PAINTS[1]);
 const credits=profile.data.credits;assert.equal(activateGaragePreview(profile,1),true);assert.equal(profile.data.credits,credits);
 assert.equal(profile.data.appearance.paint,FACTORY_PAINTS[1]);assert.equal(profile.data.vehicles[0].appearance.paint,'#ff007c');assert.equal(profile.data.vehicles[0].appearance.wing,4);
 profile.equip('paint','#00dfff');profile.prepareCar(1);const restored=new Profile(store);
 assert.equal(restored.data.appearance.paint,'#00dfff','existing custom paint survives re-preparation and reload');
 assert.equal(restored.data.vehicles[1].appearance.paint,'#00dfff');
});

test('pre46 migration preserves an earned garage rather than overwriting it with the new factory palette',()=>{
 const old=new Profile(null);for(const id of [0,1,2])old.data.results[id]=3;
 old.data.progressionRevision=45;old.data.appearance.paint='#00dfff';const store=storage(old.data),profile=new Profile(store);
 assert.ok(profile.data.vehicles[1]);const inherited={...profile.data.vehicles[1].appearance},writes=store.writes;
 assert.equal(garagePreview(profile,1).factory,false);assert.equal(store.writes,writes);
 assert.equal(activateGaragePreview(profile,1),true);assert.deepEqual(profile.data.appearance,inherited);
 assert.equal(profile.data.vehicles[0].appearance.paint,'#00dfff');
});

test('sanitizer accepts the bounded factory palette but keeps rejecting arbitrary colours',()=>{
 for(const paint of [...PAINTS,...FACTORY_PAINTS])assert.equal(sanitizeAppearance({paint}).paint,paint);
 for(const paint of ['#000001','red','url(x)',null])assert.equal(sanitizeAppearance({paint}).paint,DEFAULT_APPEARANCE.paint);
});
