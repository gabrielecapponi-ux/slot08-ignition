// Inspect IEEE-float WAV from qa-audio41; no third-party analysis dependencies.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const input=process.env.AUDIO41_OUTPUT||'/tmp/slot08-audio41',output=process.argv[2]||'docs/audio41';
await mkdir(output,{recursive:true});
const db=v=>20*Math.log10(Math.max(1e-12,v));
function segment(signal,start,end,rate){let sum=0,square=0,peak=0;const a=Math.floor(start*rate),b=Math.floor(end*rate);for(let i=a;i<b;i++){const value=signal[i];sum+=value;square+=value*value;peak=Math.max(peak,Math.abs(value));}return{rmsDBFS:db(Math.sqrt(square/(b-a))),peakDBFS:db(peak),dc:sum/(b-a)};}
function spectrum(signal,start,rate,n=32768){
 const re=new Float64Array(n),im=new Float64Array(n);for(let i=0;i<n;i++)re[i]=(signal[Math.floor(start*rate)+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}
 for(let width=2;width<=n;width*=2){const angle=-2*Math.PI/width,wr=Math.cos(angle),wi=Math.sin(angle);for(let base=0;base<n;base+=width){let ur=1,ui=0;for(let j=0;j<width/2;j++){const a=base+j,b=a+width/2,tr=re[b]*ur-im[b]*ui,ti=re[b]*ui+im[b]*ur;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const next=ur*wr-ui*wi;ui=ur*wi+ui*wr;ur=next;}}}
 return Float64Array.from(re.subarray(0,n/2),(_,i)=>(re[i]*re[i]+im[i]*im[i])/(n*n));
}
function spectralStats(power,rate){const bin=rate/(power.length*2),bands={sub:0,body:0,electric:0,hiss:0},peaks=[];let total=0;for(let i=1;i<power.length;i++){const f=i*bin,p=power[i];total+=p;bands[f<150?'sub':f<500?'body':f<6000?'electric':'hiss']+=p;if(i>1&&i<power.length-1&&p>power[i-1]&&p>power[i+1])peaks.push({hz:f,db:10*Math.log10(Math.max(1e-20,p))});}const prominent=[];for(const peak of peaks.sort((a,b)=>b.db-a.db)){if(prominent.every(p=>Math.abs(p.hz-peak.hz)>65))prominent.push(peak);if(prominent.length===8)break;}return{energyPercent:Object.fromEntries(Object.entries(bands).map(([k,v])=>[k,v/total*100])),prominentHz:prominent.map(p=>Math.round(p.hz))};}
const report={method:'Actual Chrome OfflineAudioContext 48000 Hz stereo render, music muted; IEEE float PCM; no perceptual audition. No loudness normalization.',scenarios:{}},signals={},spectra={};
for(const label of ['before','after'])for(const kind of ['solo','grid','events']){
 const key=label+'-'+kind,file=await readFile(path.join(input,key+'.wav')),rate=file.readUInt32LE(24),frames=(file.length-44)/8,mono=new Float64Array(frames);
 let peak=0,clipped=0,invalid=0,square=0;for(let i=0;i<frames;i++){const l=file.readFloatLE(44+i*8),r=file.readFloatLE(48+i*8);mono[i]=(l+r)*.5;peak=Math.max(peak,Math.abs(l),Math.abs(r));clipped+=Math.abs(l)>=1||Math.abs(r)>=1?1:0;invalid+=Number.isFinite(l)&&Number.isFinite(r)?0:1;square+=l*l+r*r;}
 const metadata=JSON.parse(await readFile(path.join(input,key+'.json'),'utf8')),p=spectrum(mono,kind==='events'?7:3.3,rate);signals[key]=mono;spectra[key]=p;
 const windows={idle:[.2,.8],cruise:[3.3,4],release:[4.8,5.8],skid:[6.15,6.65],tunnel:[9.5,10.4],paused:[11.3,11.9]};
 report.scenarios[key]={rate,duration:frames/rate,peak,peakDBFS:db(peak),rmsDBFS:db(Math.sqrt(square/(frames*2))),clippedSamples:clipped,invalidSamples:invalid,...spectralStats(p,rate),segments:Object.fromEntries(Object.entries(windows).map(([k,[a,b]])=>[k,segment(mono,a,b,rate)])),renderMs:metadata.renderMs,preparedNodes:metadata.prepared,newNodesDuringDrive:metadata.nodeDuringDrive};
 if(label==='after'&&(invalid||clipped||peak>=.95))throw Error(key+' failed finite/headroom check');
 if(label==='after'&&kind!=='events'&&(report.scenarios[key].segments.idle.rmsDBFS>-90||report.scenarios[key].segments.paused.rmsDBFS>-70))throw Error(key+' failed silence check');
}
const width=1100,height=780,colors={before:'#a0aec0',after:'#40cfdd'},margin=65,plotW=970,plotH=230;
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#101820"/><g fill="#f2f5f7" font-family="Arial,sans-serif"><text x="65" y="35" font-size="22">SLOT08 · audio41 / actual offline render</text><text x="65" y="59" font-size="13" fill="#a0aec0">Before: grey · after: cyan · same automation, mixer and device · no normalization</text>`;
for(let row=0;row<2;row++){
 const kind=row?'events':'solo',y0=100+row*330;
 svg+=`<text x="65" y="${y0-13}" font-size="16">${row?'Plastic collision at 7 s':'Electric drivetrain at 4 m/s'} · frequency spectrum</text>`;
 for(const hz of [30,100,300,1000,3000,10000,20000]){const x=margin+Math.log(hz/30)/Math.log(20000/30)*plotW;svg+=`<path d="M${x} ${y0}v${plotH}" stroke="#283744"/><text x="${x}" y="${y0+plotH+20}" font-size="12" text-anchor="middle">${hz} Hz</text>`;}
 for(const d of [-100,-80,-60,-40,-20]){const y=y0+(-20-d)/80*plotH;svg+=`<path d="M${margin} ${y}h${plotW}" stroke="#283744"/><text x="55" y="${y+4}" font-size="11" text-anchor="end">${d}</text>`;}
 for(const label of ['before','after']){const power=spectra[label+'-'+kind];let d='';for(let x=0;x<=plotW;x+=2){const hz=30*(20000/30)**(x/plotW),i=Math.min(power.length-1,Math.round(hz/(48000/(power.length*2)))),value=10*Math.log10(Math.max(1e-20,power[i])),y=y0+(-20-Math.max(-100,Math.min(-20,value)))/80*plotH;d+=(x?'L':'M')+(margin+x).toFixed(1)+' '+y.toFixed(1)+' ';}svg+=`<path d="${d}" fill="none" stroke="${colors[label]}" stroke-width="${label==='after'?1.5:1}" opacity=".9"/>`;}
}
svg+=`<text x="65" y="750" font-size="12" fill="#a0aec0">Hann window 32768 samples · spectrum level is per FFT bin, not calibrated SPL · perceptual audition not claimed</text></g></svg>`;
await writeFile(path.join(output,'measurements.json'),JSON.stringify(report,null,2)+'\n');await writeFile(path.join(output,'spectrum.svg'),svg);
console.log(JSON.stringify(report,null,2));
