/** A podium belongs to a real race result, never to time trials or lessons. */
export function earnsConfetti(session){
 if(session.status!=='finished'||session.tutorial||session.cars.length<2)return false;
 const place=session.standings().indexOf(session.player);
 return place>=0&&place<Math.min(3,session.cars.length-1);
}
export const PARADE_SECONDS=1.9;
/** The result waits while the car crosses the line in the confetti. */
export const parading=(session,reducedMotion=false)=>!reducedMotion&&!session.isLocal&&(session.celebration??0)<PARADE_SECONDS&&earnsConfetti(session);
