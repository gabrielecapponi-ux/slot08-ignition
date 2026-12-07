/** CPU-only A/B. The player always uses the unchanged v51 driver; both versions
 * race on current geometry, same seed/weather/hardware. No rank-dependent setup. */
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {RaceSession} from '../src/game/session.js';
import {DIFFICULTIES} from '../src/game/setup.js';
import {campaignDriving} from '../src/game/campaign-development.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),temp=mkdtempSync(join(tmpdir(),'slot08-balance52-'));
const files=['src/ai/driver.js','src/ai/line-planner.js','src/ai/racecraft.js','src/game/campaign-development.js'];
const outputs=new Map(files.map((f,i)=>[resolve(root,f),join(temp,`${i}.mjs`)]));
const ref=process.env.BASELINE_REF??'abdc44a';
try{
 for(const f of files){
  const source=execFileSync('git',['show',`${ref}:${f}`],{cwd:root,encoding:'utf8'}).replace(/from\s+(['"])(\.[^'"]+)\1/g,(match,quote,path)=>{
   const absolute=resolve(root,dirname(f),path);return `from ${quote}${pathToFileURL(outputs.get(absolute)??absolute).href}${quote}`;
  });
  writeFileSync(outputs.get(resolve(root,f)),source);
 }
 const {AIDriver:OriginalDriver}=await import(pathToFileURL(outputs.get(resolve(root,files[0]))));
 const {campaignDriving:originalDriving}=await import(pathToFileURL(outputs.get(resolve(root,files[3]))));
 const rounds=(process.env.ROUNDS??'0,3,7,23,47,67,79').split(',').map(Number),modes=(process.env.MODES??'before,after').split(','),results=[];
 for(const version of modes)for(const round of rounds){
  const s=new RaceSession({seed:5208});s.clubRound=round;s.weatherChoice='dry';
  const base=Math.floor(Math.floor(round/10)*2.15)+Math.floor(round%10*.25),kit=process.env.KIT==null?base:Number(process.env.KIT);
  s.upgrades=Object.fromEntries(['motor','grip','brake','brush','gearing','diffuser'].map(k=>[k,kit]));s.reset('campaign');
  if(version==='before'){
   const standard=DIFFICULTIES.club,driving={...standard,pace:standard.pace+.032,reaction:standard.reaction*.78,errorRate:standard.errorRate*.55};
   const old=originalDriving(s.meeting,driving,'club'),now=campaignDriving(s.meeting,driving,'club'),mult=s.track.playground?.rivalPace??1;
   for(const [id,d] of s.drivers){const i=Number(id.slice(3)),seed=i===1?s.seed+s.raceNumber*7919:i===2?s.seed+s.raceNumber*3571+17:i===3?s.seed+s.raceNumber*2357:s.seed+s.raceNumber*179+i;
    s.drivers.set(id,new OriginalDriver(s.track,(d.pace/mult-now.pace+old.pace)*mult,{reaction:d.reaction*old.reaction/now.reaction,errorRate:d.errorRate*old.errorRate/now.errorRate,seed,tactical:true,racecraft:old.racecraft}));
   }
  }
  const player=new OriginalDriver(s.track,.96,{racecraft:1,tactical:true,seed:501});s.status='running';
  for(let i=0;i<120*360&&s.status!=='finished';i++)s.update(1/120,player.input(s.player,1/120,s.cars));
  const rivals=s.cars.slice(1),finished=rivals.filter(c=>c.finishedAt!==null);
  results.push({version,round,kit,status:s.status,time:s.elapsed,rank:s.standings().indexOf(s.player)+1,crashes:s.player.crashes,aiCrashes:rivals.reduce((a,c)=>a+c.crashes,0),firstRival:finished.length?Math.min(...finished.map(c=>c.finishedAt)):null,rivalKit:rivals.map(c=>c.upgrades),cars:s.cars.map(c=>({id:c.id,finish:c.finishedAt,crashes:c.crashes,distance:c.distance}))});
  process.stderr.write(`${version} ${round} kit${kit}: ${s.status}, ${s.elapsed.toFixed(2)}s, P${results.at(-1).rank}\n`);
 }
 console.log(JSON.stringify({baseline:ref,seed:5208,player:'v51 driver pace0.96/racecraft1; fixed across both groups',weather:'dry',hazards:false,step:1/120,results},null,2));
}finally{rmSync(temp,{recursive:true,force:true});}
