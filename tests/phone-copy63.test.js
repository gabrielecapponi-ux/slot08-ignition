import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),HOME='https://gioco.test/slot/';
/** A phone with its own shelf of files, and a server whose release can change. */
function phone(server,shelves=new Map()){
 const caches={open:async name=>{if(!shelves.has(name))shelves.set(name,new Map());const has=()=>shelves.get(name)??new Map();return {match:async url=>has().get(String(url))?.clone(),put:async(url,r)=>{if(!shelves.has(name))shelves.set(name,new Map());shelves.get(name).set(String(url),r);}};},keys:async()=>[...shelves.keys()],delete:async name=>shelves.delete(name)};
 const wake=version=>{
  const on={},self={location:{href:HOME+'sw.js?v='+version},addEventListener:(k,f)=>on[k]=f,skipWaiting(){},clients:{claim:async()=>{}}};
  const fetch=async r=>{const body=server(String(r.url??r).slice(HOME.length));if(body===null)throw new TypeError('offline');const a=new Response(body,{status:200});Object.defineProperty(a,'type',{value:'basic'});const copy=a.clone.bind(a);a.clone=()=>{const c=copy();Object.defineProperty(c,'type',{value:'basic'});return c;};return a;};
  new Function('self','caches','fetch',source)(self,caches,fetch);
  return {ask:async(path,mode='no-cors')=>{const jobs=[];let answer;on.fetch({request:{url:HOME+path,method:'GET',mode,headers:new Headers()},respondWith:p=>answer=p,waitUntil:p=>jobs.push(p)});const r=await (answer??fetch(HOME+path)),text=await r.text();await Promise.all(jobs);return text;},activate:async()=>{let job;on.activate({waitUntil:p=>job=p});await job;}};
 };
 return {wake,shelves};
}
const release=v=>path=>path===''?`<script src="src/boot.js?v=${v}"></script>`:path+' della '+v;
test('the first page of a new release never mixes with the cars and pictures of the old one',async()=>{
 let answer=release('63.0.0');const f=phone(p=>answer(p)),old=f.wake('63.0.0');
 await old.ask('','navigate');assert.equal(await old.ask('assets/fleet-0.glb'),'assets/fleet-0.glb della 63.0.0');
 answer=release('63.0.1');
 assert.equal(await old.ask('assets/fleet-0.glb'),'assets/fleet-0.glb della 63.0.0','same release: read from the phone');
 assert.match(await old.ask('','navigate'),/63\.0\.1/);
 // The old worker still answers this visit, and the phone may put it to sleep in the middle.
 for(const worker of [old,f.wake('63.0.0')])assert.equal(await worker.ask('assets/fleet-0.glb'),'assets/fleet-0.glb della 63.0.1');
 const next=f.wake('63.0.1');await next.activate();assert.deepEqual([...f.shelves.keys()].filter(k=>k!=='slot08-63.0.1'),[]);
});
test('without a network the last good release starts from the phone',async()=>{
 let answer=release('63.0.0');const f=phone(p=>answer(p)),w=f.wake('63.0.0');
 await w.ask('','navigate');await w.ask('src/main.js?v=63.0.0');answer=()=>null;
 assert.match(await w.ask('','navigate'),/63\.0\.0/);assert.match(await w.ask('src/main.js?v=63.0.0'),/63\.0\.0/);
 await assert.rejects(()=>w.ask('assets/mai-visto.webp'));
});
