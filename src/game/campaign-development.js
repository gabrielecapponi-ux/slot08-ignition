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
  // Rookie keeps its existing learning margin. Competition grows through
  // anticipation and fewer mistakes, never through a rank-dependent force.
  if(difficulty==='rookie')return {...standard,racecraft:0,pace:Math.min(.94,standard.pace-.045+.065*progress),reaction:standard.reaction*(1.25-.45*progress),errorRate:standard.errorRate*(1.35-.70*progress)};
  // The first two worlds teach: rivals leave a little more room in the corners.
  const welcome=.030*Math.max(0,1-meeting.world/2)*(difficulty==='club'?1:difficulty==='pro'?.5:0);
  const limit={club:1.03,pro:1.06,hyper:1.07}[difficulty]??1.03;
  return {...standard,
    racecraft:.50+(difficulty==='club'?.30:.50)*progress,
    pace:Math.min(limit,standard.pace-.030+(difficulty==='club'?.034:.066)*progress)-welcome,
    reaction:standard.reaction*(1.15-(difficulty==='club'?.25:.50)*progress),
    errorRate:standard.errorRate*(1.10-(difficulty==='club'?.25:.60)*progress)
  };
}

// First-clear rewards fund the rising hardware curve; repeat finishes still
// earn a smaller preparation budget. Rank never changes opponents mid-race.
export const campaignFirstClearBonus=(world,round)=>120+world*110+world*world*12+round*18;
export const campaignFinishBonus=(world,rank)=>Math.round((80+world*75)*Math.max(.25,1-(rank-1)*.10));
