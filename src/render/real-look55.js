// Worlds that are filmed instead of drawn: real materials, real light, no neon.
// horizon and degrees describe the photographed strip (180 degrees wide).
export const REAL=Object.freeze({
 playroom:{line:'#a8a294',kerb:['#8f2019','#bdb5a4'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a3abb8',horizon:0.4735,ground:'#140b07',haze:'#1a1412',zenith:'#0c0b0c',floor:[0.95,0.86,0.78],floorRoughness:0.46,
  mood:{id:'lampada',name:'Lampada accesa',sun:'#ffcf9f',sunPower:2.7,low:0.62,hemi:1.0,hemiSky:'#a3a9b8',hemiGround:'#4a3626',env:1.25,exposure:2.25,dome:'#ffffff',domeGrey:0,fog:'#1a1412',neon:0,head:0.34,flare:0.42,grade:[1.03,1,0.97]}},
 garden:{line:'#a8a294',kerb:['#7d2a35','#b9b5a2'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a6a9ac',horizon:0.4405,ground:'#0b1208',haze:'#26303c',zenith:'#17283f',floor:[.30,.31,.25],floorRoughness:0.94,
  mood:{id:'crepuscolo',name:'Dopo il tramonto',sun:'#ffd2a2',sunPower:2.6,low:.56,hemi:1.25,hemiSky:'#a4b0cc',hemiGround:'#3a4024',env:1.15,exposure:2.15,dome:'#ffffff',domeGrey:0,fog:'#222b34',neon:0,head:0.34,flare:0.42,grade:[1.03,1,0.97]}},
 seaside:{line:'#a8a294',kerb:['#8c3d18','#c1b8a4'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#aaa9a8',horizon:0.526,ground:'#1a1210',haze:'#3a3038',zenith:'#1a2438',floor:[.44,.41,.39],floorRoughness:0.9,
  mood:{id:'risacca',name:'Ultima luce',sun:'#ffbe8c',sunPower:2.1,low:.50,hemi:1.05,hemiSky:'#8b93b8',hemiGround:'#3c2a22',env:1.0,exposure:1.7,dome:'#ffffff',domeGrey:0,fog:'#332a30',neon:0,head:0.34,flare:0.42,grade:[1.05,1,0.96]}},
 orbital:{line:'#b4b2ac',kerb:['#7a3318','#b8b6b0'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a8a9ac',horizon:0.451,ground:'#0c0c0c',haze:'#0b0b0d',zenith:'#020203',floor:[.27,.265,.26],floorRoughness:0.96,
  mood:{id:'mare',name:'Sole radente',sun:'#fff0dc',sunPower:2.9,low:.50,hemi:.62,hemiSky:'#7d8494',hemiGround:'#2b2927',env:0.95,exposure:1.65,dome:'#ffffff',domeGrey:0,fog:'#0b0b0d',neon:0,head:0.5,flare:0.42,grade:[1,1,1]}},
 underwater:{line:'#a8a294',kerb:['#8a4a16','#aeb8b4'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a2aab0',horizon:0.477,ground:'#0a0d0f',haze:'#0c1a22',zenith:'#050708',floor:[.30,.33,.35],floorRoughness:0.55,
  mood:{id:'acquario',name:'Vasca illuminata',sun:'#c4dde4',sunPower:1.7,low:0.7,hemi:.85,hemiSky:'#6fa3b8',hemiGround:'#2a2620',env:1.15,exposure:1.75,dome:'#ffffff',domeGrey:0,fog:'#0c1a22',neon:0,head:0.45,flare:0.42,grade:[0.98,1.01,1.02]}},
 arcade:{line:'#a8a294',kerb:['#7c1c3c','#b3adb4'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a19fa6',horizon:0.492,ground:'#0a0708',haze:'#120c0e',zenith:'#080607',floor:[1.35,1.2,1.2],floorRoughness:0.93,
  mood:{id:'chiusura',name:'Ora di chiusura',sun:'#ffb06a',sunPower:2.3,low:0.62,hemi:.80,hemiSky:'#8a7fa8',hemiGround:'#33201a',env:1.25,exposure:1.85,dome:'#ffffff',domeGrey:0,fog:'#120c0e',neon:0,head:0.5,flare:0.42,grade:[1.03,1,0.97]}},
 paddock:{line:'#a8a294',kerb:['#8b1a12','#bcb8ae'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#a5a7aa',horizon:0.503,ground:'#0d0a08',haze:'#15161a',zenith:'#090909',floor:[.34,.32,.30],floorRoughness:0.42,
  mood:{id:'officina',name:'Officina di sera',sun:'#ffbd80',sunPower:2.4,low:.72,hemi:1.0,hemiSky:'#8791ab',hemiGround:'#352a20',env:1.15,exposure:1.75,dome:'#ffffff',domeGrey:0,fog:'#15161a',neon:0,head:0.34,flare:0.42,grade:[1.03,1,0.97]}},
 galleon:{line:'#b5a88c',kerb:['#7c2a18','#b9a983'],shoulder:'#35302b',degrees:77.1,glow:0,deck:'#aca49b',horizon:0.549,ground:'#120d0b',haze:'#2c2530',zenith:'#1a2036',floor:[.40,.36,.33],floorRoughness:0.92,
  mood:{id:'lanterne',name:'Luce delle lanterne',sun:'#ffb98a',sunPower:2.2,low:.54,hemi:1.0,hemiSky:'#8c8bb0',hemiGround:'#38281e',env:1.05,exposure:1.75,dome:'#ffffff',domeGrey:0,fog:'#282230',neon:0,head:0.34,flare:0.42,grade:[1.05,1,0.96]}}
});
export const realLook=theme=>REAL[theme]??null;
export const realPanoramaURL=(theme,{compact=false}={})=>REAL[theme]?new URL('../../assets/real55/'+theme+(compact?'-m':'')+'.webp?v=56.0.0',import.meta.url).href:null;

