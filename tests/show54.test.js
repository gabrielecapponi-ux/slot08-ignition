import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {FILMS,filmURL,captionAt} from '../src/ui/film54.js';
import {MIX54,RaceMix54,gearbox,crashSample,sampleURL,seamless} from '../src/audio/mix54.js';
import {CAPTAINS,VOICES} from '../src/game/story53.js';
const size=async url=>(await stat(new URL(url.split('?')[0]))).size;
test('every captain has an animated challenge and every film ships with a caption',async()=>{
 for(const c of CAPTAINS){assert.ok(FILMS[c.id+'-sfida']);assert.ok(c.id==='zero'||FILMS[c.id+'-vinto']);}
 for(const [id,lines] of Object.entries(FILMS)){const bytes=await size(filmURL(id));assert.ok(bytes>1e5&&bytes<4e6,id+' '+bytes);for(const [from,to,text,who] of lines){assert.ok(to>from&&text&&VOICES[who]);assert.equal(captionAt(id,(from+to)/2)[2],text);}}
 assert.equal(captionAt('prologo',11),null);
});
test('every recorded sound ships and stays light enough for a phone',async()=>{
 for(const n of [...MIX54.loops,...MIX54.shots])assert.ok(await size(sampleURL(n))<2e5,n);
 for(const n of MIX54.music)assert.ok(await size(sampleURL(n))<1.2e6,n);
});
test('the engine climbs through its gears and drops at every change',()=>{
 let last=gearbox(0),drops=0;for(let v=0;v<=6.2;v+=.01){const g={...gearbox(v)};assert.ok(g.rpm>=0&&g.rpm<=1);if(g.gear>last.gear){drops++;assert.ok(g.rpm<last.rpm);}else assert.ok(g.rpm>=last.rpm-1e-9);last=g;}
 assert.equal(drops,4);assert.equal(crashSample(.5),'urto-leggero');assert.equal(crashSample(2),'urto-forte');assert.equal(crashSample(4),'urto-enorme');
});
test('loops join without a step and a missing recording leaves the synthetic sound alone',async()=>{
 const make=(n,l,r)=>{const d=Array.from({length:n},()=>new Float32Array(l));return{numberOfChannels:n,length:l,sampleRate:r,getChannelData:c=>d[c]};};
 const src=make(1,8000,1000);src.getChannelData(0).forEach((_,i,a)=>{a[i]=Math.sin(i*.05);});
 const out=seamless({createBuffer:make},src),a=out.getChannelData(0);assert.ok(Math.abs(a[0]-a[a.length-1])<.12);
 const sound={context:{decodeAudioData:()=>{}},synth:1},mix=new RaceMix54(sound,{fetcher:async()=>({ok:false})});
 assert.equal(await mix.load(),false);assert.equal(sound.synth,1);assert.equal(mix.ready,false);mix.update({},true);mix.event({type:'derail'},{});
});
