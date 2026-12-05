# Slot 08 — versione 47

Continua la 46 (`3c323d4`) nel gioco principale. La nuova interfaccia usa superfici chiare, cobalto e arancio, con navigazione diretta fra gara, garage e piste. Il selettore ricercabile mostra la geometria del circuito realmente scelto; la scheda garage separa l’anteprima dal catalogo e dall’acquisto.

La breve presentazione è costruita con la scena Higgsfield Studio3D e i modelli Blender effettivi del gioco, montati in After Effects. È una rivelazione 2D di un render 3D, non un filmato della gara. Il video si avvia una sola volta, dopo il caricamento, e si ferma uscendo dalla home. Movimento ridotto e risparmio dati mantengono l’immagine ferma. [Pipeline](PIPELINE47.md).

Il renderer delle anteprime migliora metalli, vetri e cavità. I freni mostrano il controller e le pinze ravvicinati sul banco; il montaggio sulla vettura conserva le posizioni corrette. Sono controllati 246 stati e varianti. [Dettagli](PARTS47.md).

Gli obiettivi assegnano 40 CR alla prima riuscita per circuito, solo a gara conclusa. I bonus dei ricambi sono verificati nella simulazione. Tutti gli esterni funzionali e l’assetto attivo distinguono i record; i vecchi tempi rimangono salvati. [Giocabilità e audit](PLAY47.md).

Il target AAA guida la cura, non è una certificazione di fotorealismo. Il gioco usa raster PBR e fisica arcade di slot car. Ultra resta adattivo fino a 4K/120: le prove sul computer con viewport mobile non rappresentano un iPhone fisico. Dati osservati e limiti sono in [QA.md](../QA.md).

Per giocare dal file scaricato occorre sostituire il vecchio `SLOT08.html` con quello della release 47.
