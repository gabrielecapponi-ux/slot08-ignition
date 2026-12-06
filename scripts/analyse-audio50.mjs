// Actual IEEE-float PCM from qa-audio50. No normalization or listening claim.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const input=process.env.AUDIO50_OUTPUT||'/tmp/slot08-audio50',output=process.argv[2]||'docs/audio50';await mkdir(output,{recursive:true});
const db=x=>20*Math.log10(Math.max(1e-12,x));
function rms(x,a,b){let e=0;for(let i=a;i<b;i++)e+=x[i]*x[i];return Math.sqrt(e/(b-a));}
function lowBand(x,sr){
 const y=new Float64Array(x.length),hp=1-Math.exp(-2*Math.PI*20/sr),lp=1-Math.exp(-2*Math.PI*160/sr);let dc=0,a=0,b=0;
 for(let i=0;i<x.length;i++){dc+=hp*(x[i]-dc);a+=lp*(x[i]-dc-a);b+=lp*(a-b);y[i]=b;}return y;
}
function envelope(x,sr){const hop=Math.round(sr*.02),out=[];for(let i=3*sr;i+hop<=11*sr;i+=hop)out.push(rms(x,i,i+hop));return out;}
function modulation(env){
 const mean=env.reduce((a,b)=>a+b,0)/env.length,cv=Math.sqrt(env.reduce((sum,v)=>sum+(v-mean)**2,0)/env.length)/Math.max(1e-12,mean);
 const projection=hz=>{let re=0,im=0;for(let i=0;i<env.length;i++){const value=env[i]-mean,angle=2*Math.PI*hz*i*.02;re+=value*Math.cos(angle);im+=value*Math.sin(angle);}return 2*Math.hypot(re,im)/env.length;};
 let peakHz=0,peak=0;for(let hz=.5;hz<8;hz+=.025){const p=projection(hz);if(p>peak){peak=p;peakHz=hz;}}
 return{meanDBFS:db(mean),coefficientOfVariation:cv,beat136BPM:projection(136/60)/Math.max(1e-12,mean),beatAmplitudeDBFS:db(projection(136/60)),strongestHz:+peakHz.toFixed(3)};
}
const report={method:'Chrome OfflineAudioContext 48kHz stereo, original mixer gains. Band20–160Hz: one-pole DC rejection followed by two low-pass stages (not a brick-wall spectral energy estimate). RMS envelopes20ms over seconds3–11; sinusoidal projection at136/60Hz. Before includes default score, music-only and effects-only isolation. No perceptual audition claimed.',scenarios:{}};
const envelopes={};
for(const label of ['before','after'])for(const kind of ['default','effects','music','idle','grid','events']){
 const key=label+'-'+kind,file=await readFile(path.join(input,key+'.wav')),rate=file.readUInt32LE(24),n=(file.length-44)/8,mono=new Float64Array(n);let peak=0,invalid=0;
 for(let i=0;i<n;i++){const l=file.readFloatLE(44+8*i),r=file.readFloatLE(48+8*i);mono[i]=(l+r)*.5;peak=Math.max(peak,Math.abs(l),Math.abs(r));if(!Number.isFinite(l)||!Number.isFinite(r))invalid++;}
 const band=lowBand(mono,rate),env=envelope(band,rate),meta=JSON.parse(await readFile(path.join(input,key+'.json'),'utf8'));envelopes[key]=env;
 report.scenarios[key]={rmsDBFS:db(rms(mono,3*rate,11*rate)),lowBandRMSDBFS:db(rms(band,3*rate,11*rate)),idleDBFS:db(rms(mono,.2*rate,.8*rate)),pausedDBFS:db(rms(mono,13*rate,13.8*rate)),peakDBFS:db(peak),invalid,...modulation(env),newNodes:meta.newNodes,hits:meta.hits,clicks:meta.clicks};
 if(label==='after'){assert.equal(invalid,0);assert.ok(peak<.95);assert.ok(report.scenarios[key].pausedDBFS<-70);if(kind!=='events')assert.equal(meta.newNodes,0);}
}
const before=report.scenarios['before-default'],after=report.scenarios['after-default'];
report.comparison={beatAmplitudeChangeDB:after.beatAmplitudeDBFS-before.beatAmplitudeDBFS,lowBandChangeDB:after.lowBandRMSDBFS-before.lowBandRMSDBFS,motorOnlyCruiseChangeDB:report.scenarios['after-effects'].rmsDBFS-report.scenarios['before-effects'].rmsDBFS};
assert.ok(report.comparison.beatAmplitudeChangeDB<-20,'remove the rhythm source, not a slight gain reduction');
assert.ok(Math.abs(report.comparison.motorOnlyCruiseChangeDB)<.5,'preserve the actual moving electric drive');
assert.ok(report.scenarios['after-idle'].rmsDBFS<-100);assert.ok(report.scenarios['after-music'].rmsDBFS<-100);
assert.equal(report.scenarios['after-events'].hits,2);assert.equal(report.scenarios['after-events'].clicks,1);
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="500" viewBox="0 0 1100 500"><rect width="1100" height="500" fill="#132128"/><g fill="#f2f7ed" font-family="Arial"><text x="60" y="40" font-size="23">SLOT08 · sorgente del battito / audio50</text><text x="60" y="67" font-size="14">Inviluppo RMS20ms dei bassi20–160Hz · guadagni invariati · prima grigio, dopo lime</text>';
const max=Math.max(...envelopes['before-default']);
for(const label of ['before','after']){const values=envelopes[label+'-default'];let d='';for(let i=0;i<values.length;i++)d+=(i?'L':'M')+(60+i/(values.length-1)*980).toFixed(2)+' '+(420-values[i]/Math.max(1e-9,max)*310).toFixed(2)+' ';svg+='<path d="'+d+'" fill="none" stroke="'+(label==='before'?'#aab5bf':'#c6f568')+'" stroke-width="2"/>';}
svg+='<text x="60" y="450" font-size="14">3s</text><text x="1010" y="450" font-size="14">11s</text><text x="60" y="480" font-size="12">Misura digitale, non SPL. Nessuna normalizzazione e nessun giudizio d’ascolto implicito.</text></g></svg>';
await writeFile(path.join(output,'measurements.json'),JSON.stringify(report,null,2)+'\n');await writeFile(path.join(output,'low-envelope.svg'),svg);console.log(JSON.stringify(report.comparison,null,2));
