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
const CYCLE=['notte','tramonto','viola','alba','luna','fuoco','notte','viola','tramonto','luna'];
/** Same event, same hour: a restart or a reload never changes the light. */
export function moodFor(track){
 const real=realLook(track?.theme)?.mood;if(real)return real;
 const round=track?.meeting?.round,world=track?.meeting?.world??0;
 const key=Number.isInteger(round)?CYCLE[(((round+world*3)%10)+10)%10]:CYCLE[((track?.index??0)%10+10)%10];
 return {id:key,...MOODS[key]};
}
