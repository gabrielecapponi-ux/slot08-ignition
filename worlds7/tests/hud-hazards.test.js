import test from 'node:test';
import assert from 'node:assert/strict';
import {hazardCue} from '../src/ui/hud.js';
import {HAZARD_TYPES} from '../src/game/hazards.js';

test('every pilot receives an imminent hazard instruction even with the corner coach saying go',()=>{
 for(const id of ['player','p2','p3']) {
  const car={id,state:'slotted',finishedAt:null,speed:2,coach:{action:'go',label:'ACCELERA'},hazardAhead:{...HAZARD_TYPES.oil,lane:1,distanceAhead:2}};
  const cue=hazardCue(car);assert.equal(cue.action,'brake');assert.match(cue.label,/OLIO.*RILASCIA/);
  car.hazardAhead.distanceAhead=10;assert.equal(hazardCue(car).action,'prepare');assert.match(hazardCue(car).label,/10 M/);
  car.hazard={...HAZARD_TYPES.water,lane:1};assert.match(hazardCue(car).label,/ACQUA.*RALLENTA/);
  car.state='derailed';assert.equal(hazardCue(car),null);car.state='slotted';car.finishedAt=40;assert.equal(hazardCue(car),null);
 }
});
