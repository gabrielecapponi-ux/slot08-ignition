/** Pausing is idempotent; only the explicit resume action or P toggles back. */
export function createPauseActions(session,getInput,{blocked=()=>false,canResume=()=>true,onResume=()=>{}}={}){
 const pause=()=>{
  if(blocked())return false;
  getInput()?.clear();session.pause();return session.status==='paused';
 };
 const resume=()=>{
  if(blocked()||!canResume()||session.status!=='paused')return false;
  getInput()?.clear();session.resume();onResume();return true;
 };
 return{pause,resume,toggle:()=>session.status==='paused'?resume():pause()};
}
