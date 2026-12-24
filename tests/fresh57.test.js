import test from 'node:test';
import assert from 'node:assert/strict';
import {newer,moveToLatest} from '../src/ui/fresh57.js';
const run=async({latest='57.0.1',current='57.0.0',moved=null,protocol='https:',ok=true}={})=>{
 const store=new Map(moved?[['slot08.moved',moved]]:[]),went=[];
 const result=await moveToLatest({current,base:'https://x.test/gioco/',location:{protocol,replace:u=>went.push(u)},
  storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},fetcher:async(url,o)=>{assert.equal(o.cache,'no-store');if(!ok)throw Error('rete');return {ok:true,json:async()=>({version:latest})};}});
 return {result,went};
};
test('versions compare by number, not by text',()=>{assert.ok(newer('57.0.10','57.0.9'));assert.ok(newer('58.0.0','57.9.9'));assert.ok(!newer('57.0.0','57.0.0'));assert.ok(!newer('56.0.0','57.0.0'));});
test('an old page moves once to the published version and never loops',async()=>{
 assert.deepEqual(await run(),{result:true,went:['https://x.test/gioco/?v=57.0.1']});
 assert.deepEqual(await run({moved:'57.0.1'}),{result:false,went:[]});
});
test('same version, no network or a local file start the game normally',async()=>{
 for(const o of [{latest:'57.0.0'},{ok:false},{protocol:'file:'},{current:null}])assert.deepEqual(await run(o),{result:false,went:[]});
});
