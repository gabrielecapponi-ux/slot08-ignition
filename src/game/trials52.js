// Short, repeatable skills. Awards are finite per medal, never a click-farming loop.
export const TRIALS52=Object.freeze({
 reaction:{name:'Scatto al verde',tag:'RIFLESSI',description:'Aspetta che le cinque luci diventino verdi. Poi premi SCATTA: prima del verde è falsa partenza.',instruction:'Aspetta il verde, poi premi.',action:'SCATTA',prize:{key:'wheels',value:3,name:'Cerchi Multirazza'},targets:['500 ms','320 ms','220 ms']},
 braking:{name:'Frena sul bersaglio',tag:'CONTROLLO',description:'Tieni premuto il gas, poi rilascialo in anticipo. Ferma il muso dell’auto al centro della zona verde. La distanza di arresto cresce con la velocità.',instruction:'Tieni GAS, poi rilascia per fermarti.',action:'TIENI GAS',prize:{key:'tyres',value:3,name:'Gomme Endurance'},targets:['±80 cm','±40 cm','±16 cm']},
 switches:{name:'Dodici scambi',tag:'TRAIETTORIE',description:'Anticipa dodici portali. Tocca SCAMBIA per scegliere la corsia aperta; il ritmo aumenta. Tre urti interrompono la prova.',instruction:'Passa nella corsia aperta. Tocca per scambiare.',action:'SCAMBIA',prize:{key:'wing',value:3,name:'Alettone GT3'},targets:['2 errori','1 errore','0 errori']}
});
export const TRIAL_CREDITS52=Object.freeze([0,60,80,110]);
export const MEDALS52=['Da conquistare','Bronzo','Argento','Oro'];
export function sanitizeTrials52(raw){const result={};for(const id of Object.keys(TRIALS52)){const v=raw?.[id];if(!v||typeof v!=='object')continue;const medal=Number.isInteger(v.medal)?Math.max(0,Math.min(3,v.medal)):0,best=Number(v.best);if(medal&&Number.isFinite(best)&&best>=0)result[id]={medal,best};}return result;}
export function trialOwns52(progress,key,value){return Object.entries(TRIALS52).some(([id,t])=>(progress?.[id]?.medal??0)>0&&t.prize.key===key&&t.prize.value===value);}

export class SkillTrial52 {
 constructor(id,{random=Math.random}={}){if(!Object.hasOwn(TRIALS52,id))throw Error('Unknown trial');this.id=id;this.random=()=>Math.min(.999999,Math.max(0,Number(random())||0));this.status='ready';this.time=0;this.held=false;this.x=0;this.speed=0;this.started=false;this.lane=0;this.hits=0;this.passed=0;this.lastSwitch=-1;this.result=null;this.goAt=2.8+this.random()*2;this.gates=[];let due=1.8,previous=-1,repeats=0;for(let i=0;i<12;i++){let lane=this.random()<.5?0:1;if(lane===previous&&repeats===2)lane=1-lane;repeats=lane===previous?repeats+1:1;previous=lane;this.gates.push({time:due,lane,checked:false});due+=1.08-i*.031;}}
 start(){if(this.status==='ready')this.status='playing';}
 press(){if(this.status!=='playing')return;if(this.id==='reaction'){if(this.time<this.goAt)this.finish(0,0,'Falsa partenza. Aspetta il verde.');else{const ms=(this.time-this.goAt)*1000;this.finish(ms<=220?3:ms<=320?2:ms<=500?1:0,ms,Math.round(ms)+' ms');}}else if(this.id==='braking'){this.held=true;this.started=true;}else if(this.time-this.lastSwitch>=.12){this.lane=1-this.lane;this.lastSwitch=this.time;}}
 release(){this.held=false;}
 tick(seconds){if(this.status!=='playing'||!Number.isFinite(seconds)||seconds<=0)return;let left=seconds;while(left>1e-8&&this.status==='playing'){const dt=Math.min(1/120,left);left-=dt;this.time+=dt;
  if(this.id==='reaction'){if(this.time>this.goAt+2.5)this.finish(0,2500,'Il verde è passato. Riprova.');}
  else if(this.id==='braking'){const previous=this.speed;this.speed=Math.max(0,Math.min(6.5,this.speed+(this.held?2.45:-3.5)*dt));this.x+=(previous+this.speed)*.5*dt;if(this.x>14)this.finish(0,this.x-11,'Oltre il bersaglio. Rilascia prima.');else if(this.started&&!this.held&&this.speed===0){const error=Math.abs(this.x-11);this.finish(error<=.16?3:error<=.4?2:error<=.8?1:0,error,(error*100).toFixed(0)+' cm dal centro');}else if(this.time>18)this.finish(0,11,'Tempo esaurito. Tieni premuto il gas per partire.');}
  else{for(const gate of this.gates){if(!gate.checked&&this.time>=gate.time){gate.checked=true;this.passed++;if(gate.lane!==this.lane)this.hits++;if(this.hits>=3){this.finish(0,this.hits,'Tre urti. Guarda il portale successivo.');break;}}}if(this.status==='playing'&&this.passed===12)this.finish(this.hits===0?3:this.hits===1?2:1,this.hits,this.hits===0?'12 passaggi puliti':this.hits+' errori su 12');}
 }}
 finish(medal,value,message){if(this.status!=='playing')return;this.status='finished';this.held=false;this.result=Object.freeze({id:this.id,medal,value,message});}
 interrupt(){if(this.status==='playing')this.finish(0,0,'Prova interrotta. Premi Riprova quando sei pronto.');}
}
