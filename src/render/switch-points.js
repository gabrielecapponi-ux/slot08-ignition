import {GUIDE_HALF,RAIL_CENTER,RAIL_HALF} from './road-surface.js';

const layouts=new WeakMap();
function ribbons(track){
  if(layouts.has(track))return layouts.get(track);
  const rows=[];
  for(const gate of track.switches){
    const count=Math.ceil((gate.end-gate.start)/.17);
    for(const lane of track.lanes){
      const to=track.switchTarget(gate,lane);
      if(to===lane)continue;
      const change={from:lane,to,start:gate.start,length:gate.end-gate.start};
      let a=track.pose(gate.start,lane,change);
      for(let i=1;i<=count;i++){
        const b=track.pose(gate.start+change.length*i/count,lane,change);
        rows.push({s:(a.s+b.s)/2,a,b,lane,to,gate});
        a=b;
      }
    }
  }
  rows.sort((a,b)=>a.s-b.s);
  layouts.set(track,rows);
  return rows;
}

// Match the physical selector and the slotted guide's S-shaped trajectory.
export function appendSwitchPoints(shapes,track,start,end,span,project,selected){
  if(!track.switches?.length)return;
  const rows=ribbons(track);
  function range(lo,hi){
    let left=0,right=rows.length;
    while(left<right){
      const mid=(left+right)>>>1;
      if(rows[mid].s<lo)left=mid+1;else right=mid;
    }
    for(let i=left;i<rows.length&&rows[i].s<hi;i++){
      const row=rows[i],active=selected?.gate===row.gate&&selected.to===row.to;
      function point(p,d){
        return project(p.x-p.ty*d,p.y+p.tx*d,p.z+.014-d*Math.sin(p.bank||0));
      }
      function face(center,half,color,height){
        const points=[point(row.a,center-half),point(row.b,center-half),point(row.b,center+half),point(row.a,center+half)];
        if(points.some(p=>!p))return;
        shapes.push({points,span,depth:points[0].depth,color,height});
      }
      face(0,GUIDE_HALF,'#121516',.014);
      for(const sign of [-1,1])face(sign*RAIL_CENTER,RAIL_HALF,active?'#e7b05c':'#9da9aa',.016);
    }
  }
  if(end<start){range(start,track.length);range(0,end);}else range(start,end);
}
