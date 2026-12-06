# Rimozione del battito ripetitivo — audio50

La causa dominante era verificabile nel codice: `RacingScore` generava una cassa sinusoidale135→43Hz ogni quarto a136BPM, ossia2,267 impulsi al secondo. Era accesa per impostazione iniziale anche con l'auto ferma. Le precedenti prove41 disattivavano la musica: non potevano rilevare questa sorgente nel mix predefinito.

La50 **non istanzia né aggiorna più RacingScore**. Nessun fondo sostitutivo viene avviato. Il vecchio parametro salvato `music` è accettato ma resta a zero, quindi un mixer precedente non riaccende il battito. Il modulo storico `score.js` rimane isolato dal runtime. Rimossi anche il tono coach periodico ogni2,2s e gli impulsi sintetici del rilascio: il freno si sente attraverso il livello continuo già presente. Motore, trasmissione, gomme e rotolamento seguono movimento e contatto effettivi; il motore fermo non ha idle, nemmeno con gas richiesto. Restano gli avvisi di partenza/giro/arrivo, lo scambio reale e gli urti identificati dai seriali fisici.

## Confronto misurato

`qa-audio50.mjs` usa il vero grafo Web Audio in Chrome OfflineAudioContext, 48kHz stereo, GPU/WebGL disabilitati. Sei condizioni da14s ciascuna: mix iniziale, solo effetti, sola musica, fermo, otto auto, eventi fisici. Stessi livelli e nessuna normalizzazione. `analyse-audio50.mjs` misura anche i bassi20–160Hz e il loro inviluppo RMS20ms fra3 e11s, oltre a picco, finitezza, silenzio e conteggio degli eventi.

| Misura | Prima | Dopo |
|---|---:|---:|
| Ampiezza ritmica dell'inviluppo a136BPM | −45,67dBFS | −123,22dBFS |
| RMS filtrato nei bassi20–160Hz | −41,28dBFS | −51,08dBFS |
| Variazione relativa dell'inviluppo dei bassi | 1,148 | 0,0081 |
| Auto ferma, mix iniziale | −39,10dBFS | zero digitale |
| Nodi creati durante14s senza eventi | 423 | 0 |

La componente ritmica cala **77,56dB**; il livello del **solo motore in crociera resta invariato** entro la precisione numerica. È stata rimossa la sorgente, non mascherata abbassando tutto il mix. Il test eventi conserva esattamente due contatti fisici e uno scambio; nessun evento artificiale nel moto costante. Nessun clipping o campione non finito, silenzio dopo la pausa. Otto motori mantengono le normali interferenze fra frequenze diverse; non sono sincronizzati a una cassa o a un LFO.

Misure e grafico: [measurements.json](audio50/measurements.json), [inviluppo dei bassi](audio50/low-envelope.svg). Il filtro usato non è un taglio spettrale ideale; i valori sono digitali, non livelli acustici calibrati. **Non viene rivendicato un ascolto percettivo** né una registrazione di un motore reale. PCM originali in `/tmp/slot08-audio50/{before,after}-*.wav`; non inclusi nel gioco.

Metodo applicato: skill locale `dsp`, riferimenti `analysis.md` (inviluppo/detezione periodica) e `synthesis.md` (oscillatori e smoothing), adattati alla sintesi Web Audio già presente. Test CPU: `tests/audio.test.js`15/15, inclusi vecchi mixer, assenza di idle e di toni periodici, zero nuove allocazioni native nel moto continuo, pausa/unmute e seriali di contatto.
