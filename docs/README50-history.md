# SLOT 08 — Carriera 50

[Gioca nel browser](https://gabrielecapponi-ux.github.io/slot08-ignition/?v=50) · [Release e HTML autonomo](https://github.com/gabrielecapponi-ux/slot08-ignition/releases) · [Verifiche](QA.md)

La campagna principale riparte nella **Cameretta Turbo**. Ora comprende **80 piste in 8 mondi, 10 per mondo**: cameretta, sala giochi, giardino, spiaggia con tubo sommerso, paddock, spazio, abissi e isola del galeone. Le varianti cambiano davvero percorso: rettilinei, chicane, ponti, salti, loop e spirali. Le anteprime mostrano l’ambiente e la geometria selezionati.

Per aprire il mondo successivo servono **18 stelle complessive e almeno 6 piste con 2 o più stelle**. Il passaggio automatico alla gara seguente richiede almeno 2 stelle nella gara appena conclusa. I vecchi **100 circuiti classici** restano nel selettore **Piste → Archivio**, separati dalla nuova carriera. Anche Time Trial, Grand Prix e le altre modalità normali usano i nuovi mondi; i collegamenti storici espliciti rimangono compatibili. [Regole e migrazione](docs/CAREER50.md).

## Garage e guida

L’officina ha tre pagine: **Le tue auto**, **Prestazioni**, **Personalizza**. Toccare una vettura disponibile la seleziona per la gara con il suo allestimento salvato; una vettura bloccata resta un’anteprima. Le schede dei ricambi mostrano montato, prossimo livello, effetto e prezzo. Gli acquisti già posseduti si rimontano senza pagarli di nuovo. Il caricamento segnala una carrozzeria mancante e permette di riprovare, senza sostituire la macchina scelta. [Garage](docs/GARAGE50.md).

La gara usa quattro corsie e scambi prenotabili. Alcuni tratti confluiscono in due corsie o si separano in rami prima di ricongiungersi. Giocatore e rivali condividono forze, limiti di tenuta e contatti: rilascio del gas e scelta della corsia contano. Dopo un’uscita, il recupero dura tre secondi di simulazione.

Dopo tre uscite serie serve il box: **cinque secondi totali dall’ingresso all’uscita**, di cui 1,8 per entrare, 1,4 per riparare e 1,8 per rientrare. L’eventuale coda attende prima dell’ingresso. Pausa e caricamento fermano il timer; l’ultimo giro non consente di saltare il servizio. La regola vale anche per i rivali, ma non per Time Trial, qualifiche, tutorial o eliminazione. [Box e traffico](docs/PITS50.md).

Il sottofondo ritmico ripetitivo è stato rimosso. Motore, trasmissione, gomme e urti seguono il movimento e i contatti; a vettura ferma non suona un motore al minimo artificiale. Restano i segnali di partenza, giro e arrivo. [Audio e misure](docs/AUDIO50.md).

## Comandi

| Comando | Azione |
| --- | --- |
| Spazio, **ACCELERA** o pressione sulla pista | Gas; rilascia per rallentare |
| Esc, Shift, freccia sinistra/destra o **SCAMBIO** | Prenota la prossima X; una seconda pressione annulla |
| 1 / 2 / 3 | Potenza al 65% / 85% / 100% |
| Freccia su/giù, cursore o +/− | Regola la potenza a passi del 5% |
| P | Pausa e ripresa |
| C | Cambia vista |
| **Gas a interruttore** | Un tocco accende il gas, il successivo lo spegne |

Il comando cambio corsia è sopra l’acceleratore sul telefono. **Dati e camera** apre i dettagli in pausa. In locale: P1 Spazio/Esc, P2 W/E, P3 I/O, con comandi touch indipendenti sullo stesso dispositivo. Non è multiplayer fra telefoni. Il tutorial e il coach aiutano a imparare rilascio e scambi; la guida assistita è un’opzione separata.

## Salvataggi

Al primo avvio della 50, la nuova carriera parte da zero, conservando **crediti, auto, licenze già ottenute, ricambi e allestimenti**. Prima della migrazione viene scritto un backup locale: se la scrittura fallisce, il gioco offre un nuovo tentativo invece di azzerare il profilo. Il pulsante **Recupera progressi nell’Archivio** rende consultabili i risultati precedenti senza sostituire le nuove stelle o gli acquisti.

Record e obiettivi delle 80 piste hanno identità separate dai circuiti storici. Il salvataggio appartiene al browser e non si sincronizza automaticamente fra dispositivi. Una copia HTML già scaricata va sostituita per ricevere un aggiornamento.

## Grafica e avvio locale

Il renderer usa Three.js 0.180.0 incluso nel repository, con risoluzione adattiva e un fallback Canvas2D. Ultra può arrivare a 4K e 120 fps quando display e GPU lo consentono; sono limiti del profilo, non prestazioni garantite su ogni telefono. Il caricamento prepara modelli e finiture prima della partenza. Movimento ridotto, pausa e cambio scheda interrompono le animazioni non necessarie.

Richiede Node 20 o successivo; non serve installare dipendenze.

```sh
npm run dev
npm test
npm run build
npm run standalone
```

Il server locale indica il proprio indirizzo. La build genera `dist/`; `standalone` genera `SLOT08.html`, con risorse incorporate. La fisica è a passo fisso di 120 Hz; il rendering segue la frequenza e il budget del dispositivo.

[Documentazione storica fino alla 49](docs/README49-history.md) · [Produzione degli ambienti](docs/WORLDS49.md) · [Flotta Blender50](docs/FLEET50.md) · [Pipeline Blender e After Effects del menu](docs/PIPELINE50.md)
