import {realLook} from './real-look55.js';
// The hour of the race. The story happens after the club has closed: every
// event has its own light, chosen from its calendar position, never at random.
export const MOODS=Object.freeze({
 // Neutral shadows: only lamps, neon and the moon carry colour.
 notte:{name:'Notte',sun:'#c4d2ff',sunPower:.62,low:.55,hemi:.24,hemiSky:'#6f7da8',hemiGround:'#2a2228',env:.26,exposure:1.14,dome:'#4a5270',domeGrey:.38,fog:'#0f1322',neon:1,head:1,grade:[1.05,1.01,1]},
 luna:{name:'Luna piena',sun:'#e6f0ff',sunPower:1.02,low:.42,hemi:.26,hemiSky:'#8ea6c0',hemiGround:'#1d2a30',env:.34,exposure:1.1,dome:'#6d8494',domeGrey:.55,fog:'#22303a',neon:.85,head:.9,grade:[.98,1.03,1.03]},
 viola:{name:'Ora viola',sun:'#ff7fc0',sunPower:.80,low:.30,hemi:.34,hemiSky:'#a878e0',hemiGround:'#3a1f38',env:.38,exposure:1.1,dome:'#a765b0',domeGrey:.25,fog:'#4a2458',neon:.95,head:.85,grade:[1.06,.98,1.04]},
 fuoco:{name:'Cielo di fuoco',sun:'#ff7a38',sunPower:1.35,low:.24,hemi:.32,hemiSky:'#ff8060',hemiGround:'#1f2f3a',env:.42,exposure:1.06,dome:'#ff6a3c',domeGrey:.30,fog:'#7a3024',neon:.75,head:.7,grade:[1.08,.99,.93]},
 tramonto:{name:'Tramonto',sun:'#ffa04f',sunPower:1.18,low:.30,hemi:.52,hemiSky:'#ff9f8a',hemiGround:'#4b2f52',env:.55,exposure:1.05,dome:'#ff9a63',domeGrey:.10,fog:'#8e4a52',neon:.62,head:.55,grade:[1.06,1,.96]},
 alba:{name:'Alba',sun:'#ffc9a8',sunPower:.86,low:.36,hemi:.55,hemiSky:'#9fb6ff',hemiGround:'#5a4a6a',env:.52,exposure:1.06,dome:'#b79ad0',domeGrey:.12,fog:'#7a6e9c',neon:.55,head:.5,grade:[1.02,1,1.03]}
});
/** Filmed worlds are lit like a night shoot: the room falls back into the dark and
 * the lamps, the headlights and the lacquer carry the picture. Five hours, so two
 * races of the same world never look alike. Numbers multiply the world's own light. */
export const HOURS63=Object.freeze({
 fondo:{name:'Notte fonda',sun:.50,hemi:.34,env:.70,dome:.72,head:1.5,flare:1.0,sky:'#5f7cc8',fog:'#080c18',mix:.55,grade:[.99,1,1.04]},
 lampade:{name:'Luci accese',sun:.78,hemi:.42,env:.85,dome:.92,head:1.25,flare:.9,sky:'#8a8fb0',fog:'#120d0c',mix:.25,grade:[1.03,1,.97]},
 blu:{name:'Ora blu',sun:.62,hemi:.52,env:.85,dome:.86,head:1.35,flare:.95,sky:'#4f86ff',fog:'#0a1430',mix:.65,grade:[.96,1,1.08]},
 ambra:{name:'Ultimo sole',sun:1.10,hemi:.40,env:.90,dome:1.0,head:1.05,flare:.8,sky:'#ff9a62',fog:'#1f0f0a',mix:.35,grade:[1.06,1,.93]},
 viola:{name:'Insegne accese',sun:.60,hemi:.48,env:.85,dome:.84,head:1.35,flare:.95,sky:'#a85cff',fog:'#160a24',mix:.60,grade:[1.02,.98,1.06]}
});
const TURN63=['lampade','blu','fondo','ambra','viola','lampade','fondo','blu','ambra','fondo'];
const blend63=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
export function film63(mood,key){
 const h=HOURS63[key];
 return {...mood,id:mood.id+'-'+key,name:h.name,sunPower:mood.sunPower*h.sun,low:Math.min(mood.low,.46),hemi:mood.hemi*h.hemi,hemiSky:blend63(mood.hemiSky,h.sky,h.mix),env:mood.env*h.env,domeGain:mood.domeGain*h.dome,fog:blend63(mood.fog,h.fog,.7),head:h.head,flare:h.flare,neon:mood.neon*1.25,grade:h.grade,film:true};
}
const CYCLE=['notte','tramonto','viola','alba','luna','fuoco','notte','viola','tramonto','luna'];
/** Same event, same hour: a restart or a reload never changes the light. */
export function moodFor(track){
 const real=realLook(track?.theme)?.mood;
 if(real){const at=track?.meeting?.round??track?.index??0,shift=track?.meeting?.world??0;return film63(real,TURN63[((at+shift*3)%10+10)%10]);}
 const round=track?.meeting?.round,world=track?.meeting?.world??0;
 const key=Number.isInteger(round)?CYCLE[(((round+world*3)%10)+10)%10]:CYCLE[((track?.index??0)%10+10)%10];
 return {id:key,...MOODS[key]};
}
