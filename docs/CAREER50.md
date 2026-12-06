# Carriera 50 — specifica rapida

Tipo: modifica di contenuti e progressione. Data: 6 dicembre 2026.

Fatto di progetto: la versione49 avvia ancora 100 circuiti nei vecchi settori; gli otto ambienti nuovi esistono soltanto come avventure laterali. Questo spiega perché «Gara» mostra ancora i mondi precedenti.

La carriera principale diventa 80 gare: Cameretta, Arcade, Giardino, Marea, Paddock, Orbita, Abissi e Galeone, ciascuno con 10 percorsi realmente diversi. Ogni ritorno usa una pianta distinta; loop, spirale, immersione, ponti e scenografie restano parte del circuito effettivo. La prima pista parte nella cameretta. Le 100 geometrie precedenti rimangono in un Archivio dichiarato.

Le regole di licenza restano 18 stelle e almeno 6 piste da 2 stelle. Una nuova pista richiede 2 stelle nella precedente. I record e gli obiettivi della nuova carriera hanno identità 50: nessuna vittoria nel vecchio bosco diventa automaticamente una vittoria nella cameretta.

La migrazione scrive prima una copia recuperabile. Decisione operativa comunicata dal coordinatore: nuova carriera con scuderia, acquisti e crediti conservati. Si azzerano soltanto le stelle delle nuove gare e il rating rivali. Gli sblocchi già guadagnati vengono trasformati in proprietà esplicita, anche per auto mai selezionate. Il codice di migrazione deve essere idempotente e non procedere se il backup fallisce.

Accettazione: 80 geometrie finite/chiuse e distinte, 8 temi reali, box disponibili, nessun gate nei tunnel/stunt, tutti i mondi raggiungibili con la licenza, nessun doppio premio, nessuna collisione fra record vecchi e nuovi, miniature con mondo e geometria effettivi. Le prove visive seguono nello slot GPU concordato.

Metodo adattato da `game-design-skill/references/upstream-workflow-quick-design.md`: contesto→delta→regole→sistemi coinvolti→criteri. Implementazione già autorizzata; non sono aggiunti passaggi di approvazione duplicati.

## Verifica implementata

- `career50.test.js`: 80 percorsi distinti e chiusi, quattro corsie finite, loop/spirale/tubo reale, box e scambi; gate 6×2 stelle +18; nomi e record distinti.
- Migrazione provata con vecchio profilo e tutte le licenze: acquisti, vernice, crediti e auto conservati; backup prima del reset, idempotenza, errori di scrittura recuperabili. Ripristinare anche il precedente backup14 alimenta soltanto l’Archivio.
- `result47.test.js` esegue gli handler reali di `main.js`: gara libera39→40 passa al Paddock,79 resta l’ultima; Archivio4→5 conserva l’identità classica; ritorno dal tutorial apre la Cameretta.
- Suite CPU selezionata: **446/446 passati**. Esclusi il lungo campionato completo e i gruppi di asset/geometria in rigenerazione. Altri86 test mirati confermano meteo, fisica e contratti precedenti sulle fixture di Archivio esplicite; non si sostituiscono le nuove piste con quelle vecchie nel runtime.
- Le due scorciatoie di acrobazie in home portano a Orbita Loop e Abissi Spirale; Masone/Riviera restano solo compatibilità dei collegamenti storici.
- Prova UI pronta in `scripts/qa-career50.cjs`: migrazione49, auto e acquisti conservati, otto mondi effettivi, catalogo80, modalità normali, ripristino Archivio,320px e caricamento. Prova HTTP completata: otto mondi e quattro modalità ordinarie corretti, zero errori e risorse mancanti, nessun overflow a320px. Rapporto `career50-checks.json`; asset auto49 ancora attivi in questa verifica funzionale.

Il collaudo completo ha isolato una regressione alla tappa56: l’attenuazione della sopraelevazione sui piccoli archi era limitata agli ID classici. La nuova carriera applicava l’inclinazione piena a un arco di0,606m, producendo una rampa laterale di61,3° che fermava il motore stock. La stessa attenuazione per lunghezza ora vale anche per la carriera: quel punto scende a15,7°. Il test ripete la gara con richieste corsia e budget360s originali: tre giri, zero uscite. Un campionamento di tutte le quattro corsie degli80 tracciati verifica anche il margine di forza necessario a ripartire da fermo fuori dai loop alimentati. I dieci test carriera mirati passano; il campionato completo passa tutti gli80 percorsi per tre giri, con il budget originale (`club50-results.json`).

Il coach automatico legge gli ID della nuova carriera, non il vecchio livello grafico0 comune a tutti: attivo sulle prime quattro tappe, salvo override o tutorial.

## Collaudo con la flotta definitiva

La prova HTTP finale usa i nove modelli50 distribuiti: tutte le nove selezioni nel garage, otto mondi effettivi, quattro modalità ordinarie, catalogo80, caricamento al100%, migrazione e recupero dei300 punti precedenti soltanto nell’Archivio. Auto4 e vernice personale coincidono nella prima gara e in tutti gli otto mondi. Zero errori JavaScript o richieste fallite. [Rapporto e immagini](qa50-career-local/report.json). La suite completa finale passa548/548, comprendendo il campionato80×3 giri; i precedenti conteggi parziali documentano le fasi di lavoro e non vanno sommati. [Suite finale](tests50.json).

Il medesimo flusso finale passa anche nel file autonomo con rete disabilitata: zero richieste HTTP, nove scelte garage, otto mondi e quattro modalità. [Prova offline](qa50-offline/report.json).
