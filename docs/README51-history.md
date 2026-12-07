# SLOT 08 — Nuovi mondi 51

[Gioca nel browser](https://gabrielecapponi-ux.github.io/slot08-ignition/?v=51) · [Release e HTML autonomo](https://github.com/gabrielecapponi-ux/slot08-ignition/releases) · [Verifiche](QA.md)

La campagna principale riparte nella **Cameretta Turbo**. Ora comprende **80 piste in 8 mondi, 10 per mondo**: cameretta, sala giochi, giardino, spiaggia con tubo sommerso, paddock, spazio, abissi e isola del galeone. La revisione51 popola ogni ambiente con oggetti3D Blender specifici: arredi e giochi in cameretta, cabinati in sala giochi, orto e pergola in giardino, attrezzature sulla spiaggia, officina nei box, rover nello spazio, coralli negli abissi e carichi sul molo del galeone. Materiali di base della cameretta generati con Higgsfield; dettagli, geometrie e varianti mobili prodotti in Blender.

Per aprire il mondo successivo servono **18 stelle complessive e almeno 6 piste con 2 o più stelle**. Il passaggio automatico alla gara seguente richiede almeno 2 stelle nella gara appena conclusa. I vecchi **100 circuiti classici** restano nel selettore **Piste → Archivio**, separati dalla nuova carriera. Anche Time Trial, Grand Prix e le altre modalità normali usano i nuovi mondi; i collegamenti storici espliciti rimangono compatibili. [Regole dei circuiti](docs/PLAY51.md) · [Ambienti3D](docs/WORLDS51.md).

## Garage e guida

L’officina ha tre pagine: **Le tue auto**, **Ricambi**, **Personalizza**. Ogni sistema ha sei sostituzioni riconoscibili e il pezzo di serie:42modelli meccanici più6mescole. Anteprima gratuita, effetto reale, prezzo e rimontaggio gratuito di un pezzo inferiore già acquistato. Pneumatici slick, silicone, endurance, intermedi e pioggia cambiano battistrada e comportamento. Toccare una vettura disponibile la seleziona per la gara con il suo allestimento. [Garage e mescole](docs/GARAGE51.md).

La gara parte già con bivi e salti. Tratti4→2 e4→1, rampe balistiche, avvitamenti e oggetti mobili con preavviso introducono scelte di gas e corsia. Le collisioni trasferiscono quantità di moto e possono provocare capottamenti; scintille soltanto sui contatti metallici. Il recupero dopo un’uscita dura tre secondi di simulazione. La richiesta di scambio resta prenotata anche durante un salto.

La **vista Drone** tiene la vettura centrale con più pista davanti; tutti i dati permanenti di gara sono nella parte inferiore. Le ruote seguono il piano inclinato delle guide; la deriva è calcolata in quel piano. [Camera e verifiche](docs/CAMERA51.md).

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

Al primo avvio della51 si riparte **completamente da zero**, compresi crediti, auto sbloccate e potenziamenti, come richiesto. Prima del reset viene conservato il vecchio profilo nella chiave locale `slot08.before-restart51`; se la scrittura fallisce, il gioco propone Riprova. Il marcatore51 impedisce un nuovo azzeramento ai riavvii successivi. [Dettagli del reset e backup](docs/RESTART51.md).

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

[Documentazione storica fino alla 49](docs/README49-history.md) · [Produzione degli ambienti51](docs/WORLDS51.md) · [Flotta Blender50](docs/FLEET50.md) · [Pipeline Blender, Higgsfield e After Effects](docs/PIPELINE51.md)
