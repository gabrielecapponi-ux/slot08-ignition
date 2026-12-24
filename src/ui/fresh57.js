/** The Home Screen app keeps an old page alive for days. Ask the server which
 * version is out (a tiny file, never cached) and move to it when it is newer. */
const parts=v=>String(v).split('.').map(Number);
export function newer(a,b){const x=parts(a),y=parts(b);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);return false;}
export async function publishedVersion({base,fetcher=globalThis.fetch,wait=1500}={}){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),wait);
 try{const r=await fetcher(new URL('version.json?t='+Date.now(),base).href,{cache:'no-store',signal:abort.signal});return r.ok?(await r.json()).version??null:null;}
 catch{return null;}finally{clearTimeout(timer);}
}
/** True when the page is about to be replaced. One attempt per version, so a slow server can never cause a loop. */
export async function moveToLatest({current,base,location=globalThis.location,storage=globalThis.sessionStorage,...options}){
 if(!current||!/^https?:$/.test(location.protocol))return false;
 const latest=await publishedVersion({base,...options});
 if(!latest||!newer(latest,current))return false;
 try{if(storage.getItem('slot08.moved')===latest)return false;storage.setItem('slot08.moved',latest);}catch{return false;}
 location.replace(new URL('./?v='+latest,base).href);return true;
}
