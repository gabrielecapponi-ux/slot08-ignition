// Species match the seven photographed settings. Stylized catalogue miniatures
// remain available to fictional worlds and the workshop, not these landscapes.
const palettes=Object.freeze({
 forest:['oak','pine','oak','fern','boulder'],
 alpine:['pine','pine','boulder'],
 coast:['palm','boulder','palm'],
 harbor:['crate','streetlamp'],
 night:['warehouse','streetlamp','crate'],
 canyon:['boulder'],
 desert:['boulder'],
});

export const naturalProps=theme=>palettes[theme]??null;
export const naturalRoadside=theme=>({forest:'fern',alpine:'boulder',coast:'dune_grass',
 harbor:'streetlamp',night:'streetlamp',canyon:'dune_grass',desert:'dune_grass'}[theme]);

export function naturalPropScale(type,random){
 if(type==='boulder')return .24+random*.38;
 if(type==='fern')return .12+random*.16;
 if(type==='dune_grass')return .17+random*.13;
 if(type==='crate')return .38+random*.28;
 if(type==='streetlamp')return .63+random*.16;
 if(type==='warehouse')return .62+random*.24;
 return .65+random*.55;
}
