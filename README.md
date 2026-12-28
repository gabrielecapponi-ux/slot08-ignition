# SLOT 08 — L’ultima scintilla 61

[Gioca nel browser](https://gabrielecapponi-ux.github.io/slot08-ignition/?v=61) · [Release e HTML autonomo](https://github.com/gabrielecapponi-ux/slot08-ignition/releases) · [Verifiche](QA.md)

La versione 61 porta **scontri con fisica vera**, particelle, animali che camminano a bordo pista e un catalogo fotografico dei ricambi, con sei progetti liberi: [note di versione e licenze](docs/RELEASE61.md).

La versione 57 fa di tutto lo schermo del telefono il pedale del gas e porta gli sfondi a una definizione più che doppia: [note di versione](docs/RELEASE57.md).

La versione 55 rifà l’immagine perché sembri **ripresa dal vero**: otto mondi con luce naturale, asfalto, metallo e terreni fotografici, auto usate con polvere, graffi e targhe. [Note della versione 55](docs/RELEASE55.md).

La versione 54 porta la storia in **17 scene filmate** con voci italiane, **audio registrato** per motori, gomme e urti, **imprevisti** che cambiano la gara, incidenti con detriti e carambole e sei luci diverse. [Note della versione 54](docs/RELEASE54.md).

La versione 53 porta **L’ultima scintilla**, una storia Arcade con otto boss, punteggi minimi e potenziamenti da vincere, e poi otto sfondi panoramici, un'officina fotografica, **otto piste assurde** sempre aperte, la scia, rivali con un carattere e un'interfaccia tutta nuova. [Note della versione 53](docs/RELEASE53.md).

La versione52 arricchisce gli **8 mondi e 80 piste** della carriera: cameretta, sala giochi, giardino, spiaggia, paddock, spazio, abissi e galeone. I nuovi set Blender aggiungono **24 famiglie di oggetti** agli arredi51: triciclo e zaino, pedana danza e gioco basket, attrezzi da giardino, torre bagnino, attrezzature da box, bracci spaziali, tartaruga e attrezzature di ricerca, argano e scialuppa. Oggetti aggregati per materiale e caricamento del solo mondo scelto mantengono contenuto il costo mobile. Cerchi, dischi e lenti delle nove auto hanno finiture riviste; il trasparente della carrozzeria usa una grana filtrata più fine. [Produzione e budget](docs/DETAILS52.md).

**Pilot Lab** nella home offre tre minigiochi: Scatto al verde, Frena sul bersaglio e Dodici scambi. Il primo bronzo sblocca un ricambio gratuito per tutte le auto, anche future; nuove medaglie assegnano crediti una sola volta. I premi sono Cerchi Multirazza, Gomme Endurance e AlettoneGT3. Il risultato apre il componente esatto nel garage. [Regole e ricompense](docs/MINIGAMES52.md).

ChicaneS con dieci ritmi differenti, passaggi in monocorsia e bivi rendono le confluenze più tecniche. I rivali valutano frenata, traffico e costo dello scambio; nuovi eventi aggiungono rimbalzi e carichi oscillanti sostenuti da un braccio visibile. Preavviso, collisione e regole valgono anche per gli avversari. [Piste e confrontoAI](docs/PLAY52.md).

Per aprire il mondo successivo servono **18 stelle complessive e almeno 6 piste con 2 o più stelle**. Il passaggio automatico alla gara seguente richiede almeno 2 stelle nella gara appena conclusa. I vecchi **100 circuiti classici** restano nel selettore **Piste → Archivio**, separati dalla nuova carriera. Anche Time Trial, Grand Prix e le altre modalità normali usano i nuovi mondi; i collegamenti storici espliciti rimangono compatibili. [Regole dei circuiti](docs/PLAY51.md) · [Ambienti3D](docs/WORLDS51.md).

## Garage e guida

L’officina ha tre pagine: **Le tue auto**, **Ricambi**, **Personalizza**. Ogni sistema ha sei sostituzioni riconoscibili e il pezzo di serie:42modelli meccanici più6mescole. Anteprima gratuita, effetto reale, prezzo e rimontaggio gratuito di un pezzo inferiore già acquistato. Pneumatici slick, silicone, endurance, intermedi e pioggia cambiano battistrada e comportamento. Toccare una vettura disponibile la seleziona per la gara con il suo allestimento. [Garage e mescole](docs/GARAGE51.md).

La gara parte già con bivi e salti. Tratti4→2 e4→1, rampe balistiche, avvitamenti e oggetti mobili con preavviso introducono scelte di gas e corsia. Le collisioni trasferiscono quantità di moto e possono provocare capottamenti; scintille soltanto sui contatti metallici. Il recupero dopo un’uscita dura tre secondi di simulazione. La richiesta di scambio resta prenotata anche durante un salto.

La **vista Drone** tiene la vettura centrale con più pista davanti (sugli schermi larghi l'auto sta poco sotto il centro, per mostrare l'orizzonte); tutti i dati permanenti di gara sono nella parte inferiore. Le ruote seguono il piano inclinato delle guide; la deriva è calcolata in quel piano. [Camera e verifiche](docs/CAMERA51.md).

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

Il comando cambio corsia è sopra l’acceleratore sul telefono. Il gas non riattiva più la gara in pausa: riprendi con il pulsante dedicato o P. Il fullscreen usa l’API del browser quando disponibile; su iPhone la guida spiega l’avvio dalla schermata Home. Il layout segue anche le barre mobili e le aree sicure del display. [Pausa e fullscreen](docs/CONTROLS52.md). **Dati e camera** apre i dettagli in pausa. In locale: P1 Spazio/Esc, P2 W/E, P3 I/O, con comandi touch indipendenti sullo stesso dispositivo. Non è multiplayer fra telefoni. Il tutorial e il coach aiutano a imparare rilascio e scambi; la guida assistita è un’opzione separata.

## Salvataggi

La52 **conserva i progressi della51**, auto, ricambi e crediti. Aggiunge medaglie e premi dei minigiochi senza riavviare la carriera. Chi arriva da una versione precedente alla51 applica ancora la ripartenza richiesta per quella versione: prima il vecchio profilo viene salvato nella chiave locale `slot08.before-restart51`. [Dettagli del precedente reset](docs/RESTART51.md).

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

[Versione51](docs/README51-history.md) · [Documentazione storica fino alla 49](docs/README49-history.md) · [Produzione degli ambienti51](docs/WORLDS51.md) · [Flotta Blender50](docs/FLEET50.md) · [Pipeline Blender, Higgsfield e After Effects](docs/PIPELINE51.md)
