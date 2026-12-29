/* Keeps the game on the phone. Files of one release never change, so after the
 * first visit they are read from the phone itself; the page and the version
 * number are always asked to the server first, so an update is never missed. */
const VERSION=new URL(self.location.href).searchParams.get('v')??'0',NAME='slot08-'+VERSION,SCOPE=new URL('./',self.location.href);
const LOCAL=/^(?:src|vendor|assets|motion)\/|^style\.css$/;
/** 'keep': this phone first. 'ask': the server first, the last good copy without a network. 'skip': not ours. */
function plan(request){
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return 'skip';
 // Films and sounds are read in pieces: a partial answer must never be stored as the whole file.
 if(request.headers.get('range'))return 'skip';
 const name=url.pathname.slice(SCOPE.pathname.length);
 if(request.mode==='navigate')return 'ask';
 return LOCAL.test(name)?'keep':'skip';
}
// Once a newer release has been seen this worker steps aside: the network answers, the next worker takes over.
let retired=false;
const whole=response=>response&&response.status===200&&response.type==='basic';
async function store(key,response){try{await (await caches.open(NAME)).put(key,response);}catch{/* A full phone still plays from the network. */}}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('slot08-')&&name!==NAME)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const what=plan(event.request);if(what==='skip'||retired&&what==='keep')return;
 event.respondWith((async()=>{
  const cache=await caches.open(NAME);
  if(what==='keep'){
   const kept=await cache.match(event.request.url);if(kept)return kept;
   const fresh=await fetch(event.request);if(whole(fresh))event.waitUntil(store(event.request.url,fresh.clone()));return fresh;
  }
  const page=SCOPE.href;
  try{
   const fresh=await fetch(event.request);
   if(whole(fresh)){
    // A page of another release: this shelf holds cars and pictures it must not see.
    if((await fresh.clone().text()).includes('boot.js?v='+VERSION+'"'))event.waitUntil(store(page,fresh.clone()));
    else{retired=true;await caches.delete(NAME);}
   }
   return fresh;
  }
  catch(error){const kept=await cache.match(page);if(kept)return kept;throw error;}
 })());
});
// The first visit loads everything before this file wakes up: keep that too.
self.addEventListener('message',event=>{
 if(event.data?.type!=='keep'||retired)return;
 event.waitUntil((async()=>{
  const cache=await caches.open(NAME);
  for(const url of event.data.urls??[]){
   if(plan(new Request(url))!=='keep'||await cache.match(url))continue;
   try{const answer=await fetch(url);if(whole(answer))await store(url,answer);}catch{/* Next visit. */}
  }
 })());
});
