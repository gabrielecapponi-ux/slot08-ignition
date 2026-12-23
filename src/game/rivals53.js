/** Seven people, not seven speeds. Traits shape only what a driver asks of the
 * trigger: target pace, and how well they hold it with someone on their tail. */
export const RIVALS53=Object.freeze({
 Apex:{pace:.006,nerve:.95,style:'Regolare'},
 Volt:{pace:.004,nerve:.55,style:'Aggressivo'},
 Nitro:{pace:.012,nerve:.30,style:'Veloce ma nervoso'},
 Nyx:{pace:0,nerve:.82,style:'Paziente'},
 Sol:{pace:-.006,nerve:.90,style:'Costante'},
 Vega:{pace:0,nerve:.60,style:'Imprevedibile'},
 Kiro:{pace:.004,nerve:.42,style:'Tutto o niente'}
});
// Form changes every race and is settled before the lights, never during it.
export function rivalForm(name,seed){
 const trait=RIVALS53[name]??{pace:0,nerve:.8};
 let state=(seed>>>0)^[...name].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)>>>0,7);
 for(let i=0;i<3;i++)state=(Math.imul(1664525,state)+1013904223)>>>0;
 const swing=(state/4294967296-.5)*2*(trait.nerve<.65?.018:.010);
 return {pace:trait.pace+swing,nerve:trait.nerve};
}
/** Higher levels bring less warning and shorter quiet spells, for everyone. */
export const HAZARD_RHYTHM=Object.freeze({
 rookie:{interval:1.25,warning:1.15,surface:1.2},
 club:{interval:1,warning:1,surface:1},
 pro:{interval:.62,warning:.9,surface:.75},
 hyper:{interval:.42,warning:.78,surface:.72}
});
