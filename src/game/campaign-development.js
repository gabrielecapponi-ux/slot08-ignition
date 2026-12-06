import { UPGRADE_LIMIT } from './workshop.js';
import { clamp } from '../core/math.js';

// Published before the start. A purchased part never makes a campaign rival
// instantly stronger: hardware depends only on the event and saved team rating.
export function campaignKit(meeting,index=0,rating=0,difficulty='club'){
  const stage=meeting.world*2.15+meeting.round*.25;
  const evolution=Math.round(clamp(Number(rating)||0,-1,2));
  const base=Math.max(0,Math.floor(stage)+evolution+(difficulty==='hyper'?2:0));
  const cap=value=>Math.round(clamp(value,0,UPGRADE_LIMIT));
  return {
    motor:cap(base+(index%3===0?1:0)),
    grip:cap(base+(index%3===1?1:0)),
    brake:cap(base+(index%3===2?1:0)),
    brush:cap(base*.52),gearing:cap(base*.68),diffuser:cap(base*.58)
  };
}

export function campaignDriving(meeting,standard,difficulty='club'){
  const progress=clamp((meeting.world+meeting.round/10)/(meeting.worldCount??10),0,1);
  const limit={rookie:.94,club:1.02,pro:1.04,hyper:1.055}[difficulty]??1.02;
  return {...standard,
    racecraft:difficulty==='rookie'?0:.35+.65*progress,
    pace:Math.min(limit,standard.pace-.045+.065*progress),
    reaction:standard.reaction*(1.25-.45*progress),
    errorRate:standard.errorRate*(1.35-.70*progress)
  };
}

// First-clear rewards fund the rising hardware curve; repeat finishes still
// earn a smaller preparation budget. Rank never changes opponents mid-race.
export const campaignFirstClearBonus=(world,round)=>120+world*125+world*world*60+round*25;
export const campaignFinishBonus=(world,rank)=>Math.round((80+world*75)*Math.max(.25,1-(rank-1)*.10));
