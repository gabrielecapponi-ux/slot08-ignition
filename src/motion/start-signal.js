import {RACE} from '../core/config.js';

export const START_SIGNAL=Object.freeze({lamps:5,interval:.5,duration:RACE.countdown,release:.25});

export function litStartLamps(remaining){
  if(remaining<=0)return 0;
  const elapsed=Math.max(0,START_SIGNAL.duration-remaining);
  return Math.min(START_SIGNAL.lamps,1+Math.floor(elapsed/START_SIGNAL.interval));
}
