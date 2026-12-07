// Arcade tuning relative to the stock compound, shared by garage and physics.
// Rain tyres trade dry grip and rolling speed for water evacuation; no tyre
// removes the ice hazard. These are game coefficients, not measured tyre data.
export const TYRES51=Object.freeze([
 {id:0,name:'Stradale',tag:'SERIE',price:0,dry:1,wet:1,ice:1,rolling:1,roughness:.72,color:'#242527',pattern:'Due canali longitudinali',use:'Equilibrata per imparare; nessun costo.'},
 {id:1,name:'Slick morbida',tag:'ASCIUTTO',price:90,dry:1.14,wet:.80,ice:.92,rolling:1.07,roughness:.83,color:'#17191b',pattern:'Battistrada liscio e spalla arrotondata',use:'Più presa sull’asciutto. Perde tenuta sotto la pioggia.'},
 {id:2,name:'Silicone',tag:'PISTA PULITA',price:160,dry:1.10,wet:.90,ice:.95,rolling:1.04,roughness:.53,color:'#41444a',pattern:'Mescola grigio grafite, superficie liscia',use:'Buona presa sulla resina pulita; meno adatta all’acqua.'},
 {id:3,name:'Endurance',tag:'SCORREVOLE',price:210,dry:1.06,wet:1.02,ice:1.02,rolling:.96,roughness:.70,color:'#282a2d',pattern:'Tre scanalature dritte e spalla rinforzata',use:'Meno resistenza al rotolamento e comportamento regolare.'},
 {id:4,name:'Intermedia',tag:'MISTO',price:270,dry:1.02,wet:1.18,ice:1.08,rolling:1.06,roughness:.76,color:'#202326',pattern:'Canali diagonali a V',use:'Indicata quando la pista alterna asciutto e pozze.'},
 {id:5,name:'Pioggia',tag:'BAGNATO',price:330,dry:.96,wet:1.30,ice:1.08,rolling:1.10,roughness:.79,color:'#191c20',pattern:'Tasselli separati e canali profondi',use:'Scarica più acqua. Sull’asciutto scorre meno e tiene meno.'},
]);
export const tyreProfile51=id=>TYRES51[Math.max(0,Math.min(TYRES51.length-1,Math.floor(Number(id)||0)))];
export function applyTyreProfile51(car){const t=tyreProfile51(car.appearance?.tyres);car.setup.tyreGrip={dry:t.dry,wet:t.wet,ice:t.ice};car.setup.tyreRollingResistance=t.rolling;}
