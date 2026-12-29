// Worlds that are filmed instead of drawn: real materials, real light, no neon.
// horizon and degrees describe the photographed strip (180 degrees wide).
export const REAL=Object.freeze({
 playroom:{line:'#a8a294',rail:['#c8140f','#eeeae2','#0d2c86'],kerb:['#c8140f','#ece6dc'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a3abb8',horizon:0.4735,ground:'#140b07',haze:'#1a1412',zenith:'#0c0b0c',floor:[0.95,0.86,0.78],floorRoughness:0.46,
  mood:{id:'lampada',name:'Lampada accesa',sun:'#ffdbb6',sunPower:3.38,low:0.62,hemi:0.92,hemiSky:'#a3a9b8',hemiGround:'#4a3626',env:1.25,exposure:2.5,dome:'#ffffff',domeGain:1.2,domeGrey:0,fog:'#1a1412',neon:0,head:0.34,flare:0.42,grade:[1.01,1,.995]}},
 garden:{line:'#a8a294',rail:['#d8b400','#f1ede0','#0c4a2a'],kerb:['#c21f33','#ebe7d8'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a6a9ac',horizon:0.4405,ground:'#0b1208',haze:'#26303c',zenith:'#17283f',floor:[.25,.36,.15],floorRoughness:0.94,
  mood:{id:'crepuscolo',name:'Dopo il tramonto',sun:'#ffd2a2',sunPower:3.25,low:.56,hemi:1.15,hemiSky:'#a4b0cc',hemiGround:'#3a4024',env:1.15,exposure:2.6,dome:'#ffffff',domeGain:1.55,domeGrey:0,fog:'#222b34',neon:0,head:0.34,flare:0.42,grade:[1.01,1,.995]}},
 seaside:{line:'#a8a294',rail:['#e2530c','#f4eee2','#05606e'],kerb:['#e2530c','#f1eadb'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#aaa9a8',horizon:0.526,ground:'#1a1210',haze:'#3a3038',zenith:'#1a2438',floor:[.44,.41,.39],floorRoughness:0.9,
  mood:{id:'risacca',name:'Ultima luce',sun:'#ffd6b4',sunPower:2.62,low:.50,hemi:0.97,hemiSky:'#8b93b8',hemiGround:'#3c2a22',env:1.0,exposure:2.1,dome:'#ffffff',domeGain:1.3,domeGrey:0,fog:'#332a30',neon:0,head:0.34,flare:0.42,grade:[1.01,1,.995]}},
 orbital:{line:'#b4b2ac',rail:['#e8590c','#eef0f2','#16181d'],kerb:['#e8590c','#e6e6e4'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a8a9ac',horizon:0.451,ground:'#0c0c0c',haze:'#0b0b0d',zenith:'#020203',floor:[.27,.265,.26],floorRoughness:0.96,
  mood:{id:'mare',name:'Sole radente',sun:'#fff0dc',sunPower:3.62,low:.50,hemi:0.57,hemiSky:'#7d8494',hemiGround:'#2b2927',env:0.95,exposure:1.9,dome:'#ffffff',domeGain:1.2,domeGrey:0,fog:'#0b0b0d',neon:0,head:0.5,flare:0.42,grade:[1.01,1,.995]}},
 underwater:{line:'#a8a294',rail:['#00a5b8','#eef4f2','#0a1f5c'],kerb:['#e07414','#e0eae6'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a2aab0',horizon:0.477,ground:'#0a0d0f',haze:'#0c1a22',zenith:'#050708',floor:[.40,.47,.50],floorRoughness:0.88,
  mood:{id:'acquario',name:'Vasca illuminata',sun:'#c4dde4',sunPower:2.12,low:0.7,hemi:0.78,hemiSky:'#6fa3b8',hemiGround:'#2a2620',env:1.15,exposure:2.15,dome:'#ffffff',domeGain:1.35,domeGrey:0,fog:'#0c1a22',neon:0,head:0.45,flare:0.42,grade:[1.01,1,.995]}},
 arcade:{tubes:['#ff2f9a','#25c8ff'],line:'#a8a294',rail:['#d4127a','#f0ecf6','#1b0d5e'],kerb:['#c4146c','#e6e0ea'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a19fa6',horizon:0.492,ground:'#0a0708',haze:'#120c0e',zenith:'#080607',floor:[1.35,1.2,1.2],floorRoughness:0.93,
  mood:{id:'chiusura',name:'Ora di chiusura',sun:'#ffd6c4',sunPower:2.1,low:0.62,hemi:0.74,hemiSky:'#9d78ff',hemiGround:'#4a1f52',env:1.25,exposure:2.2,dome:'#ffffff',domeGain:1.35,domeGrey:0,fog:'#120c0e',neon:.8,head:0.5,flare:0.42,grade:[1.01,1,.995]}},
 paddock:{line:'#a8a294',rail:['#c8140f','#f0eee8','#101318'],kerb:['#c8140f','#ece9e2'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a5a7aa',horizon:0.503,ground:'#0d0a08',haze:'#15161a',zenith:'#090909',floor:[.34,.32,.30],floorRoughness:0.42,
  mood:{id:'officina',name:'Officina di sera',sun:'#ffdfc1',sunPower:3.00,low:.72,hemi:0.92,hemiSky:'#8791ab',hemiGround:'#352a20',env:1.15,exposure:2.15,dome:'#ffffff',domeGain:1.4,domeGrey:0,fog:'#15161a',neon:0,head:0.34,flare:0.42,grade:[1.01,1,.995]}},
 galleon:{line:'#b5a88c',rail:['#c98a12','#f3e8d0','#5a0f16'],kerb:['#b3261a','#ecdfc0'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#aca49b',horizon:0.549,ground:'#120d0b',haze:'#2c2530',zenith:'#1a2036',floor:[.40,.36,.33],floorRoughness:0.92,
  mood:{id:'lanterne',name:'Luce delle lanterne',sun:'#ffd3b3',sunPower:2.75,low:.54,hemi:0.92,hemiSky:'#8c8bb0',hemiGround:'#38281e',env:1.05,exposure:2.15,dome:'#ffffff',domeGain:1.3,domeGrey:0,fog:'#282230',neon:0,head:0.34,flare:0.42,grade:[1.01,1,.995]}}
});
export const realLook=theme=>REAL[theme]??null;
export const realPanoramaURL=(theme,{compact=false}={})=>REAL[theme]?new URL('../../assets/real55/'+theme+(compact?'-m':'')+'.webp?v=56.0.0',import.meta.url).href:null;

