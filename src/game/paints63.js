/** Colours a coachbuilder would mix. The saved choice keeps its old code, so no
 * garage loses its paint: only the pigment on the metal is the grown-up one. */
const SATIN63={'#c6f568':'#f0ae00','#bce94c':'#f0ae00','#ff854e':'#c8480f','#8bbcff':'#1f5fb8','#ef6763':'#a80f18','#f1cf68':'#b8934a','#f0eee2':'#e4e1d8','#293b53':'#12203a','#c1a2ed':'#4a2b7d','#51b5a0':'#0e5852','#b7c3cd':'#8d949b','#d65eaa':'#8f1a55','#7b4637':'#6a4028','#dd9b65':'#a85c2e','#337593':'#175f80','#e9aaaf':'#b87f82','#6f7856':'#565d43','#96ff00':'#7fae12','#ff300a':'#cf1d08','#00dfff':'#0f98b8','#ff007c':'#bf0f52','#ffbe00':'#d98f00','#6734ff':'#3a22a8',
 '#2f83f0':'#565d43','#00adc1':'#17386f','#fa4d1f':'#e4e1d8','#e3b835':'#0f3a29','#1eb49b':'#c04a12','#ec7940':'#b79c74','#e5e9e9':'#45484c','#8546dd':'#101113',
 '#e7a8d7':'#0f1012','#bf82ff':'#4a2b7d','#ffd453':'#b8934a','#89eee4':'#0e5852','#df5747':'#a80f18'};
export const satin63=value=>SATIN63[String(value).toLowerCase()]??value;
/** The same paint as a sign: names on the board and dots on the map must be told
 * apart at a glance, so a near-black car is shown in bright steel. */
export function signal63(value){
 const hex=String(satin63(value)),n=parseInt(hex.slice(1),16);if(!/^#[0-9a-f]{6}$/i.test(hex))return value;
 const c=[n>>16&255,n>>8&255,n&255],top=Math.max(...c),low=Math.min(...c);
 // The driver's own colour speaks for a black car; plain steel when that is dark too.
 if(top<34||top-low<14&&top<90){const raw=parseInt(String(value).slice(1),16);return Math.max(raw>>16&255,raw>>8&255,raw&255)>150?String(value):'#b4bfca';}
 const k=Math.max(1,225/top);return '#'+c.map(v=>Math.round(Math.min(255,v*k+(k>1?14:0))).toString(16).padStart(2,'0')).join('');
}
