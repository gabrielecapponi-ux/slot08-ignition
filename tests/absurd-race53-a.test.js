import test from 'node:test';
import {ABSURD} from '../src/track/absurd53.js';
import {absurdRace} from './helpers/absurd-race53.js';

for(const index of [0,3,6])test('eight cars finish '+ABSURD[index].name+' and nobody is trapped',()=>absurdRace(index));
