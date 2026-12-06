/** Shared concise wording for main HUD, local controls and the rival list. */
export function pitStatus49(car){
 const p=car?.pit;if(!p)return '';
 if(p.phase==='repairing')return 'BOX · RIPARAZIONE '+p.remaining.toFixed(1)+' s';
 if(p.phase==='entering')return 'BOX · INGRESSO GUIDATO';
 if(p.phase==='exiting')return 'BOX · RIENTRO SICURO';
 if(p.phase==='requested')return car.pendingFinishAt!=null?'3 GIRI FATTI · RIPARA PER CONCLUDERE':'BOX OBBLIGATORI · 3/3 DANNI';
 return p.damage?'DANNI '+p.damage+'/3 · BOX ALLA TERZA USCITA':'';
}
