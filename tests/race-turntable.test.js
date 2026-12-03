import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceSession} from '../src/game/session.js';
import {DEFAULT_APPEARANCE} from '../src/game/workshop.js';
import {raceSheet,raceBearing} from '../src/render/race-turntable.js';

test('the Hyper Pro grid keeps the stock bake but renders upgraded rivals from their current fitted meshes',()=>{
  const session=new RaceSession();
  session.configure({difficulty:'hyper',appearance:{...DEFAULT_APPEARANCE,paint:'#ef6763'}});
  session.reset('grandprix');
  const sheets=session.cars.map(raceSheet);
  assert.equal(sheets[0],'0');
  assert.deepEqual(new Set(sheets.slice(1)),new Set([null]));
  assert.equal(sheets.length,8);
});

test('bespoke parts, stripes and interior colors keep their selected live geometry',()=>{
  const car={chassis:4,appearance:{...DEFAULT_APPEARANCE,paint:'#7b4637'}};
  assert.equal(raceSheet(car),'4');
  for(const setup of [{wing:3},{wheels:3},{decal:1},{seat:'#ae8157'},{glass:'#486881'}]){
    assert.equal(raceSheet({...car,appearance:{...car.appearance,...setup}}),null);
  }
  assert.equal(raceSheet({...car,upgrades:{motor:4,grip:3}}),null);
});

test('camera bearings wrap and pick physically distinct side and front views',()=>{
  assert.equal(raceBearing(0),0);
  assert.equal(raceBearing(Math.PI/2),6);
  assert.equal(raceBearing(Math.PI),12);
  assert.equal(raceBearing(-Math.PI/2),18);
  assert.equal(raceBearing(Math.PI*2-.01),0);
});
