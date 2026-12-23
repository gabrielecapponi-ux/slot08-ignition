# L’ultima scintilla 53 — verifica del 22 dicembre 2026

La versione 53 continua la 52.0.0 (`6f5bab7`). Note complete in [docs/RELEASE53.md](docs/RELEASE53.md).

- **Suite completa** in quattro parti: esito in fondo a questa sezione.
- **Storia nel browser** (Chrome, tocco simulato a 390×844, 844×390 e 320×568): scene, comandi senza sovrapposizioni, uso dei potenziamenti, duelli vinti e persi fino al traguardo, premio e mondo successivo salvati. Zero errori in console. A 1440×900 provati menu, scena e prima parte del duello con Volt.
- **Difetti trovati e corretti durante la prova:** pulsante Scambio coperto dal gas in orizzontale, tabellone del distacco assente, soglie irraggiungibili al livello facile dal sesto mondo.
- **Taratura:** piloti simulati, tre giri. Al livello Club un pilota bravo batte i boss 6 e 7 due volte su tre e Zero raramente; un pilota medio perde quasi sempre i boss dal quarto in poi e nel quinto mondo resta poco sotto la soglia. Sono simulazioni con ricambi modesti, non persone.
- **Fluidità** (Chrome sulla GPU del Mac, 390×844 a densità 3): 59,4 fps; 59 fps con CPU rallentata 4 volte; 33–36 fps con CPU rallentata 6 volte, contro i 42,9 di una misura precedente. Il codice nuovo della storia vale circa l’1% del tempo di calcolo; la causa del resto non è stata isolata.
- **Non verificato:** iPhone e Safari reali, ascolto dell’audio, storia completa giocata da una persona, duelli dei mondi 3–7 nel browser.

Esito della suite sul codice definitivo: **672 test passati, 0 falliti**. Il passaggio fra carriera precedente e storia nuova, andata e ritorno con ricarica della pagina, è stato provato nel browser senza perdere dati.

## Verifiche storiche — release 52

# Pilot Lab e Racing Detail52 — verifica del 7 dicembre 2026

La versione52 continua `abdc44a` nel gioco principale. `worlds7/` invariato. Progressi, auto, crediti e ricambi della51 conservati; la52 aggiunge medaglie e premi del Pilot Lab.

- **617/617 test della suite passati**, compreso il campionato completo di80piste per tre giri. Il primo passaggio aveva sei errori nello stesso harnessVM dei risultati: mancava il nuovo collaboratoreUI nel contesto simulato. Aggiunto lo stub, mantenute tutte le asserzioni; ripetizione completa verde. Dopo gli ultimi fix,18/18 controlli shader/materiali/movimento/gallerie e6/6 sul rimbalzo fisico; gruppi sovrapposti, non da sommare. [Suite finale](docs/tests52.json) · [Primo controllo](docs/tests52-initial.json).
- **Pilot Lab:** tre prove di abilità, premi finiti, ricambi globali realmente montabili nel garage, salvataggi e nessuna nuova ripartenza51. Sette verifiche browser passano anche offline: falsa partenza, reazione, frenata, dodici scambi, montaggio gratuito, interruzione e persistenza. Quattro viewport senza overflow; Chiudi resta fuori dal contenuto scorrevole. Corrette durante la review direzione/posizione del muso e integrazione fino all’istante reale del rilascio, coperta anche da regressione numerica. [Regole](docs/MINIGAMES52.md) · [Prova offline](docs/qa52-trials/offline-report.json) · [Interfaccia finale](docs/qa52-trials/braking-offline.png).
- **24 nuove famiglie di oggetti Blender**, negli otto mondi effettivi.23–30oggetti per ambiente standard,5–12draw aggiuntivi, pacchetto mobile selezionato sotto1MB. Master riaperti con immagini incorporate; geometrie mobile identiche ai master di gioco. Nuove finiture di cerchi, dischi e lenti, più micrograna filtrata del trasparente: nessuna nuova scocca o scansione fotografica dichiarata. [Asset, budget e limiti](docs/DETAILS52.md).
- **Finiture e gallerie:** il QA WebGL ha trovato un vero errore di compilazione su alluminio condiviso fra ruota e parti statiche. Corretta alla radice la composizione dei callback e la proprietà dei materiali, compreso un dispose prematuro; regressioni sulle nove auto e due istanze per auto. La navigazione offline finale passa nove selezioni, otto mondi e quattro modalità senza errori JavaScript, shader oHTTP. [Report finale](docs/qa52-offline/report.json).
- **Dieci chicaneS reali** nei restringimenti e nei rami delle80piste; rivali migliorati con gli stessi limiti fisici. ConfrontiA/B a stessi seed/kit mostrano pressione maggiore nelle prove avanzate e utilità degli aggiornamenti. È documentato anche il caso con più incidentiAI, senza dichiarare una riduzione generale. Palloni che rimbalzano e carichi sospesi rispettano le stesse collisioni per AI e giocatore. Sei scene WebGL dichiaratamente predisposte verificano Smonobinario, tre fasi del rimbalzo, contatto fisico/audio e braccio del carico. [Dati e regole](docs/PLAY52.md) · [Scene diagnostiche](docs/qa52-gameplay/report.json).
- **Pausa e fullscreen:** sei flussi browser e quattro viewport passati. Il gas non attiva più il pulsante Pausa rimasto a fuoco; ripresa esplicita, pedali azzerati, dialoghi e background bloccati. Canvas pari al viewport visibile, aree sicure sui controlli. La FullscreenAPI nel Chrome headless ha rifiutato la richiesta: il fallback informativo e la pausa hanno funzionato; ingresso/uscita nativi hanno test controllati separati. [Prove e limiti](docs/CONTROLS52.md).
- **Box:** risolto l’interblocco di due auto già in coda, emerso col nuovo traffico. Servizio ancora5,000secondi totali, ingresso e uscita inclusi, verificato per AI e giocatore a30/60/120Hz simulati.

**Prestazioni GPU reali:** cameretta e sala giochi, otto auto e audio attivo, profilo Ultra adattivo senza forzare la scala. Dopo 25 secondi di riscaldamento, entrambe le finestre di 10 secondi hanno misurato **60,003 fps**, buffer stabile **1774×3840**, massimo intervallo fra frame **16,8 ms** e **zero frame oltre 50 ms**. Tempo CPU medio del render: **2,03 ms** nella cameretta e **1,79 ms** nella sala giochi. Pilota assistito per il QA, acceleratore riapplicato dopo eventuali recuperi: non è una prova di abilità umana. [Cameretta](docs/performance52-playroom.json) · [Sala giochi](docs/performance52-arcade.json).

**Distribuzione:** build statica e HTML autonomo completati. Il file offline attraversa tutti gli otto mondi e completa i minigiochi con rete disabilitata. Zero richiesteHTTP, errori o risorse mancanti. [Traversata](docs/qa52-offline/report.json) · [Premi e garage](docs/qa52-trials/offline-report.json) · [Dimensione e SHA-256](docs/standalone52.json).

Le misure utilizzano Chrome e la GPU del computer, viewport mobile e display60Hz. Non sono una prova su Safari/iPhone fisico o un display120Hz. Il profilo Ultra punta a4K/120fps quando hardware e browser lo consentono; la risoluzione si riduce sotto carico. Le tracce30/60/90/120Hz in [display52-checks](docs/display52-checks.json) sono sintetiche e distinte dai benchmark GPU. Rendering raster e fisica arcade; nessuna certificazione di realismoAAA o di divertimento con utenti umani.

## Verifiche storiche — release51

# Nuovi mondi 51 — verifica del 7 dicembre 2026

La versione51 continua `b5b2d82` nel gioco principale. `worlds7/` invariato. La ripartenza ora azzera anche crediti, auto e acquisti, con copia preventiva del profilo precedente nel browser.

- **585/585 test della suite passati**, comprese80piste per tre giri, nuovi salti, confluenze, ostacoli, gomme, camera, geometrie e salvataggi. Dopo la revisione finale del garage, **9/9 test mirati** passano sul ripristino degli assetti Bilanciato/Sprint/Endurance: due nuovi casi coprono UI, persistenza gratuita e coefficienti reali, gli altri si sovrappongono alla suite. [Risultati](docs/tests51.json).
- **Otto mondi popolati con oggetti Blender reali**: soltanto il pacchetto del mondo scelto viene preparato prima del100%. Arredi, giochi e stanza chiusa nella cameretta; set specifici per sala giochi, giardino, spiaggia, paddock, spazio, abissi e galeone. Controlli di ingombri, copertura, texture, risorse e retry. La revisione visiva ha scoperto sdraio sollevate di73cm: bounds ora misurati sui vertici, piedi e intero ingombro verificati sulla spiaggia visibile. [Produzione e budget](docs/WORLDS51.md) · [Spiaggia corretta](docs/qa51-offline/world-seaside.jpg) · [Cameretta](docs/qa51-offline/world-playroom.jpg).
- **48 nuovi modelli di ricambi**:42meccanici e6mescole, esportati e reimportati in Blender. Ogni acquisto meccanico cambia architettura; remount gratuito dei pezzi posseduti.45montaggi delle nuove gomme su9scocche conservano centro e ingombro entro0,02mm. Anteprime gratuite, sei sistemi acquistati, gomme e persistenza verificate anche nel file offline;12layout senza overflow. [Garage](docs/GARAGE51.md) · [Transazioni offline](docs/qa51-offline/garage.json) · [Controlli layout](docs/qa51-garage/checks.json).
- **Nove auto coerenti fra garage e gara**: stesso modello effettivo, colore, allestimento e salvataggio, compreso l’avvio diretto. Nuove auto sbloccate con colore di fabbrica e senza potenziamenti ereditati. [Report](docs/qa51-identity/checks.json).
- **Drone e HUD**: dati permanenti sotto metà schermo, quattro viste, locale a due/tre giocatori, ruote sul piano inclinato della guida. Il raccordo delle gallerie è stato corretto dopo una regressione, mantenendo le soglie originali. Verifica del corpo interamente visibile e centrale a30/60/120Hz simulati. [Camera](docs/CAMERA51.md) · [Vista finale](docs/qa51-camera/drone-final-playroom.png).
- **Stunt fisici**:28salti balistici,24restringimenti in monocorsia,40tracciati con bivi,16imbuti a due corsie. I conteggi dei tipi non indicano categorie disgiunte. Sette scene WebGL diagnostiche verificano vuoto sotto il salto, atterraggio, restringimento, pallone, capottamento e scintille; test audio separato sull’evento reale del pallone. I predisposti iniziali sono dichiarati e non spacciati per gare complete. Box invariati:5secondi totali, ingresso e uscita inclusi, per giocatore eAI. [Guida e incidenti](docs/PLAY51.md).
- **Menu Blender/After Effects e materiali Higgsfield**: apertura1080p di4secondi,120fotogrammi, priva di audio; è un movimento2D su una scena Blender originale. Il materiale generato4K serve come base per texture locali, non come scansionePBR. [Sorgenti e manifest](docs/PIPELINE51.md).

**Fluidità misurata:** misure finali in [Cameretta](docs/performance51-playroom.json) e [Sala giochi](docs/performance51-arcade.json), otto auto, audio acceso,25s di riscaldamento e10s cronometrati, Ultra adattivo senza scala forzata. Entrambe mantengono circa60,002fps, buffer1774×3840, massimo16,8ms e zero frame oltre50ms. CPU media renderer1,80ms nella cameretta e1,89ms nella sala giochi. Nessuna suite o altro rendering concorrente nella finestra cronometrata.

**Distribuzione offline:** l’HTML autonomo supera otto mondi, quattro modalità, nove selezioni, nuova partita e recupero Archivio con rete del browser disabilitata. Zero richiesteHTTP, errori o risorse mancanti. Il garage completa separatamente acquisti, rimontaggi, gomme e12layout offline. Dopo il solo ripristino dei preset Motore, il file è stato rigenerato e verificato anche su film, movimento ridotto, fallback2D e persistenza dei tre preset. [Mondi offline](docs/qa51-offline/report.json) · [Integrazione finale](docs/qa51-integration/report.json) · [Dimensione e SHA-256](docs/standalone51.json).

Chrome e GPU del computer, viewport mobile e display60Hz: nessuna prova su Safari/iPhone fisico né garanzia di4K/120fps sui telefoni. Rendering raster e fisica arcade; la resa non equivale a una ripresa fotografica e non viene certificata comeAAA.

## Verifiche storiche — release50

# Nuova scuderia e carriera 50 — verifica del 6 dicembre 2026

La versione50 continua `4d4a657` nel gioco principale. `worlds7/` invariato. La carriera riparte nei nuovi mondi con un backup locale dei risultati precedenti; auto, crediti e acquisti restano disponibili.

- **548/548 test passati**, compreso il campionato completo di80 piste per tre giri, con budget originale. Il primo controllo aveva due errori, conservati nel rapporto iniziale: supporto ai corpi GLB composti da più mesh e inquadratura delle piccole lenti nelle anteprime. Entrambi corretti; il secondo controllo completo passa. [Suite finale](docs/tests50.json) · [Primo controllo](docs/tests50-initial.json).
- **Nove auto ricostruite e rifinite in Blender**: sette adattamenti di tre basi professionali con licenza CC-BY4 e due prototipi originali. Modelli completi e mobili, nove miniature,216 viste e tre scene di caricamento aggiornati. Non sono scansioni delle fotografie dell’utente. Il confronto delle silhouette full/mobile resta sotto1,95%; l’audit sui439 componenti mobili verifica un massimo scostamento esterno inferiore a0,5mm. [Asset, fonti e limiti](docs/FLEET50.md) · [LOD](docs/fleet50-lod-checks.json).
- **Garage e gara coerenti su tutte le nove vetture**: stesso ID del file effettivo, colore, allestimento e salvataggio; anche l’avvio diretto usa la scelta salvata. Il primo test trova una vera espansione del pannello Personalizza oltre320px. Dopo la correzione,12 layout su320×568,568×320,844×390 e1440×900 passano, compresa la visibilità dei primi colori. Nove controlli separati coprono acquisti,12 miniature, persistenza, film e fallback2D. I gruppi non vanno sommati alla suite. [Report e immagini](docs/GARAGE50.md).
- **Ricambi adattati alla scocca reale**: cofano, splitter, alette posteriori, ruote e assali seguono gli ingombri della singola vettura. Il kit freno elettronico conserva le pinze statiche originali. Le54 anteprime di serie superano400pixel utili; le lenti sono controllate separatamente dal contesto carrozzeria. [Montaggio](docs/ASSEMBLY50.md) · [Integrazione carrozzeria](docs/FITTING50.md).
- **80 piste in otto mondi effettivi**: nuova carriera, quattro modalità ordinarie, selettore e Archivio verificati con flotta finale. Nove selezioni garage, primo avvio, caricamento100%, profilo49 migrato con acquisti conservati; zero errori e risorse mancanti. [Flusso locale](docs/qa50-career-local/report.json) · [Regole e regressione della rampa56](docs/CAREER50.md).
- **Box:5,000 secondi simulati totali**, ingresso, riparazione e uscita inclusi, per pilota e AI. Due stress da64 auto e verifica browser delle fasi, pausa e countdown. L’eventuale coda avviene prima dell’ingresso. [Regole, test e limiti](docs/PITS50.md).
- **Rimosso il sottofondo ritmico**, identificato nella cassa del precedente accompagnamento. Nessun nodo musicale continuo; restano i suoni fisici e i segnali di gara. Confronti offline con stessi input, senza descriverli come registrazioni di slot car reali. [Audio e misure](docs/AUDIO50.md).
- **Menu prodotto in Blender e After Effects**: render dell’auto corrente, film1920×1080 di4s/120fotogrammi, avvicinamento sul render, senza audio. È un asset1080p, non un filmato3D in gara. [Produzione e fotogrammi](docs/PIPELINE50.md).

**Fluidità misurata:** Giardino e Sala giochi, otto auto, audio e guida assistita,25s di riscaldamento e10s misurati. Circa60,002fps in entrambi, buffer1774×3840 costante, massimo16,8ms e zero frame oltre50ms. CPU media renderer1,90/2,27ms. Nessun altro rendering o suite CPU concorrente, nessuna scala forzata. [Giardino](docs/performance50-garden.json) · [Sala giochi](docs/performance50-arcade.json).

**Distribuzione offline:** build statica e HTML autonomo completati. Il file da99.443.249byte supera tutte le nove selezioni garage, otto mondi, quattro modalità, migrazione e recupero Archivio con rete del browser disabilitata. Zero richieste HTTP, errori o risorse mancanti. [Prova offline](docs/qa50-offline/report.json) · [Dimensione e SHA-256](docs/standalone50.json).

Le prove browser utilizzano Chrome e la GPU del computer con viewport mobile emulato e display60Hz. Non verificano Safari su iPhone fisico né certificano4K/120fps sui telefoni. Rendering raster e fisica arcade; nessuna certificazione AAA.

## Verifiche storiche — release49

# Playground 49 — verifica del 6 dicembre 2026

Continua Racing Detail48 (`a1a4ba0`) nel gioco principale. `worlds7/` invariato.

- Suite generale **492/492**, campagna separata **3/3**: tutte le100 piste completate per tre giri. Dopo gli ultimi fix, regressioni mirate su fondale e cadute subacquee (43/43), fallback e guide (17/17), ambienti (29/29). Questi gruppi si sovrappongono: non vanno sommati. [Report](docs/tests49.json).
- Box:64/64 auto danneggiate nella fixture degli otto mondi completano almeno una sosta; ogni riparazione misura5.000000000s simulati. Coda, pause, ingresso e rientro, terzo incidente all’ultimo giro e salvataggi coperti. [Regole e limiti](docs/PITS49.md) · [Stress](docs/pit49-stress.json).
- Confluenze: due guide fisiche nel restringimento, rami monocorsia nei bivi, coordinate coerenti fra fisica e renderer. Il fallback mostra anche barriere interne, aperture e corsie dei box. Nessuna risorsa locale non rilasciata nella verifica CPU dei due scenari.
- Asset: nove flotte complete e mobili rigenerate,216 viste, cataloghi e tre loader aggiornati. Kit di246 stati/varianti e42 famiglie;246 immagini distinte, file compresso1.333.488byte. [Auto](docs/FLEET49.md) · [Ricambi](docs/PARTS49.md).
- Browser locale: otto mondi dal menu, caricamento0–100%, acceleratore e corsia touch, pausa e cambio camera, garage e ritorno in gara. Zero errori,404 o richieste fallite. Nove ulteriori controlli su acquisto motore/ala, prova gratuita, persistenza dopo reload,12 miniature, video e fallback2D. [Mondi](docs/qa49-local/slot08-49-worlds.json) · [Integrazione](docs/qa49-local/slot08-49-integration-checks.json).
- Audio: confronto Web Audio con input identici, zero clipping/campioni non validi. L’energia relativa sopra6kHz cala negli scenari motore, griglia e urti; il volume degli eventi non viene descritto come uniformemente inferiore. [Misure](docs/audio49/measurements.json).

**Box nel browser:** umano e AI seguono ingresso, sosta esatta di cinque secondi e rientro. Una pausa reale di600 ms blocca timer e posizioni. Il countdown resta leggibile nel pulsante sopra il gas a320/390/844 px, con opacità piena e nessuna sovrapposizione. Percorsi e box verificati anche nel fallback2D. Fixture di danni predisposta, distinta da una gara naturale. [Report e prove](docs/qa49-pits/slot08-49-pit-visual.json).

**Fluidità misurata:** Giardino e Sala giochi, otto auto, pilota assistito e audio,25 s di riscaldamento e10 s misurati. Entrambi60,002 fps con buffer1774×3840 costante, massimo16,8 ms e zero frame oltre50 ms; CPU renderer media2,34/2,16 ms. Il benchmark ripreme il gas dopo un eventuale recupero da incidente: nella prova Giardino c’è una uscita, poi la macchina riparte e raggiunge83,9 m. Nessun altro rendering o test CPU concorrente. [Giardino](docs/performance49-garden.json) · [Sala giochi](docs/performance49-arcade.json).

**HTML autonomo:** otto mondi, catalogo, caricamento, comandi touch, pausa, garage e ritorno in gara completati con rete del browser disabilitata. Zero richieste HTTP, errori o risorse fallite. [Prova offline](docs/qa49-offline/slot08-49-worlds.json) · [Dimensione e SHA-256](docs/standalone49.json).

Le prove browser utilizzano Chrome e la GPU del computer con viewport mobile emulato. Non rappresentano Safari su iPhone fisico né uno schermo a120Hz. Le auto e le scenografie sono originali; nessuna certificazione AAA o garanzia di4K/120 su tutti i telefoni.

## Release 48

# Racing Detail 48 — verifica del 5 dicembre 2026

Continua la 47 (`afb1dd6`) nel gioco principale. `worlds7/` invariato.

- **458/458 test** della suite completa, comprese le 100 gare per tre giri. Dopo gli ultimi ritocchi a stato UI e cache: **7/7** regressioni di livrea e verifica reale dei pulsanti Sotto/Centra. I conteggi si sovrappongono. [Risultato](docs/tests48.json).
- Nove GLB completi e mobili reimportati: zero facce duplicate o degeneri, zero compenetrazioni nei 145.944 campioni scocca/gomma. Catalogo, 216 viste di gara e tre scene loader rigenerati; hash dei modelli, delle UV e dell’atlante verificati. [Geometrie](docs/FLEET48.md).
- Montaggio: 279 controlli per 31 livelli del freno su nove telai e 88 configurazioni stock/cerchi modificati/angoli di rotazione senza intersezioni pinza-ruota. Le pinze restano ferme; il montaggio non altera la fisica. [Prove](docs/ASSEMBLY48.md).
- Garage: **72 pose**, nove auto × quattro viste × mobile/desktop. Nessuna occlusione dell’officina, nessun bordo fuori dal riquadro, margine minimo 20,38px, zero errori e 404. Due prove in gara verificano distanza e rotazione delle ruote. [Dati](docs/garage48-checks.json) · [Immagini finali e baseline](docs/qa48-garage/README.md).
- Anteprima, scelta esplicita, colori di fabbrica e allestimenti personali: sei scenari di interazione senza scritture o spese durante la sola anteprima. Otto ulteriori controlli reali su acquisto motore/ala, persistenza dopo reload, partenza, pausa e fallback 2D anche nel garage. [Selezione auto](docs/preview48-checks.json) · [Integrazione](docs/qa48-local/slot08-48-integration-checks.json).

**Fluidità misurata:** Giardino Segreto, otto auto, pilota assistito e audio attivo, Ultra adattivo. Dopo 25 s di riscaldamento, finestra da 10 s a **60,003 fps**, buffer **1774 × 3840** costante, p95/massimo 16,8 ms, **zero frame oltre 50 ms**. Tempo medio CPU del renderer 2,08 ms. Display del computer 60 Hz; nessun altro browser, test o render concorrente durante la misura. [Dati completi](docs/performance48-garden.json).

**Distribuzione:** build statica e HTML autonomo completati. Il file scaricabile supera catalogo, cinque mondi, acceleratore e cambio corsia touch, garage e ritorno in gara con rete del browser disabilitata: **zero richieste HTTP**, zero errori o risorse fallite. [Prova offline](docs/qa48-offline/slot08-48-worlds.json) · [Dimensione e SHA-256](docs/standalone48.json).

Le prove browser usano Chrome e la GPU del computer con viewport mobile emulato. Non rappresentano Safari su iPhone fisico né uno schermo a 120 Hz. I modelli sono originali, non scansioni delle fotografie citate dall’utente, che non sono state ritrovate. Nessuna certificazione di realismo AAA o garanzia di 4K/120 su tutti i telefoni.

## Release 47

# Paddock47 — verifica del 5 dicembre 2026

Continua `3c323d4`, versione46, nel gioco principale. `worlds7/` invariato.

- Suite completa **423/423**, comprese tutte le 100 gare per tre giri. Dopo le ultime integrazioni: **28/28** test mirati nuovi e **20/20** regressioni di anteprime/preparazione/render. I conteggi dei gruppi si sovrappongono.
- Audit dei **246** stati/varianti: immagini uniche con margini, nessuna geometria condivisa eliminata. Effetti dei 180 incrementi meccanici e 60 esterni verificati; record distinti per configurazione funzionale. [Ricambi e misura](docs/PARTS47.md) · [Dati render](docs/parts47-render-report.json).
- Obiettivi:16 gare simulate, due stili di guida e tutti i tre tipi di sfida. Prima conquista, persistenza, assenza di doppio premio e equivalenza temporale testate. Cinque regressioni eseguono gli handler reali di risultato, selezione pista e pausa; la controprova senza i due fix fallisce nei tre casi corretti. [Giocabilità](docs/PLAY47.md).
- UI:28 stati DOM/CSS a 320×568,390×844,844×390 e1440×900; focus, ricerca, acquisto e movimento ridotto. Prove reali con GPU: catalogo→circuito selezionato→partenza, cinque mondi con touch gas/scambio, loader 0–100 monotono, cambio camera, pausa/menu e garage→gara. Zero errori JavaScript,404 o richieste fallite. [Flusso locale](docs/qa47-local/worlds-checks.json).
- Integrazione reale: 8 controlli su video, acquisto di motore/ala, anteprima gratuita, persistenza dopo reload e fallback2D anche nel garage. Il video parte una volta e si ferma uscendo dalla home. [Report](docs/qa47-local/integration-checks.json).
- Scene prodotte realmente in Studio3D/Blender/After Effects: master 1920×1080, film di 4 s / 120 frame, posteriori e inizio decodificati dal file distribuito. Poster 100 KB, video 514 KB. [Produzione e limiti](docs/PIPELINE47.md) · [Misure export](docs/studio47-motion-checks.json).

Ultra adattivo, Giardino Segreto, otto auto, audio attivo e pilota assistito: dopo 25 s di riscaldamento, finestra da 10 s a **60,003 fps**, buffer **1774 × 3840** costante, p95/massimo intervallo **16,8 ms**, **zero frame oltre 50 ms**. Nessun altro processo di rendering o browser concorrente; nessuna scala forzata. [Misura completa](docs/performance47-garden.json). È una misura a display60Hz sul computer, non su telefono fisico.

Build statica e HTML autonomo completati. Il file scaricabile supera catalogo, cinque mondi, acceleratore/scambio touch, garage e ritorno in gara con rete del browser disabilitata: **zero richieste HTTP**, zero errori e zero risorse fallite. [Prova offline](docs/qa47-offline/slot08-47-worlds.json) · [Dimensione e SHA-256](docs/standalone47.json).

Le prove browser usano Chrome e la GPU del computer con viewport mobile emulato. Non rappresentano Safari su iPhone fisico né verificano uno schermo a 120 Hz. AAA è una direzione qualitativa; il renderer rimane raster PBR e la fisica un modello arcade di slot car.

## Release46

# Assetto e spettacolo 46 — verifica del 5 dicembre 2026

La versione continua `dca8373` nel gioco principale. `worlds7/` rimane invariato.

- **402 controlli passati**: suite generale finale 399/399 e prova campagna separata 3/3, con tutte le 100 gare percorse per tre giri. La verifica finale include i nuovi asset, la progressione, il feedback dei sorpassi e tutte le correzioni emerse nel primo passaggio.
- 48 simulazioni confrontano tre assetti a guida identica; 10 gare con traffico e imprevisti attraversano i cinque mondi. Test di deriva, rilascio, lancio, recupero, timestep e pool verificano i comportamenti nuovi. [Dati e limiti](docs/DRIVING46.md).
- I nove master e LOD conservano pivot ruote, nomi, ricambi e silhouette. Le 216 viste hanno hash corrispondenti ai GLB attuali. I 60 ricambi esterni sono provati sulle nove scocche. Il pacchetto mobile conserva il precedente limite del 26% dei triangoli del master. [Asset](docs/FLEET46.md).
- Prova visiva della profondità: prima l'auto coperta modificava tutti i 121 pixel centrali campionati, dopo non ne modifica nessuno. HUD verificato a 320/390/844/1440 px, anche con tre giocatori e testi lunghi. [Immagini e metodo](docs/VISIBILITY46.md).
- Garage: 38 controlli pixel/flusso su cinque viewport e nove vetture, acquisto/persistenza e due recuperi di errore simulato. Il bilanciamento non eccede 320 px; l'anteprima è gratuita e l'acquisto sopravvive al reload. [Garage](docs/garage46-checks.json) · [Integrazione e fallback2D](docs/integration46-checks.json).
- I cinque mondi passano il controllo locale con touch gas/cambio corsia, caricamento reale 0–100%, cambio camera, pausa/menu e ritorno dal garage. Nessun errore JavaScript o richiesta fallita. [Report](docs/qa46-local/slot08-46-worlds.json).

Ultra adattivo, otto auto, audio e guida assistita: dopo 25 s di riscaldamento, le due finestre da 10 s misurano **60,00 fps**, buffer **1774 × 3840** e nessun intervallo superiore a 50 ms; massimo 16,8 ms. Nessuna risoluzione forzata e nessun altro carico GPU durante la prova. [Foresta](docs/performance46-forest.json) · [Nuovo giardino](docs/performance46-garden.json).

Build statica e HTML autonomo generati. Il file scaricabile completa i cinque mondi e il ritorno dal garage alla gara con rete disabilitata e **zero richieste HTTP**, zero errori e zero risorse fallite. [Prova offline](docs/qa46-offline/slot08-46-worlds.json). La prima esecuzione non ha terminato il processo di collaudo dopo il garage; il browser non era più attivo. La ripetizione isolata, con milestone e chiusura del browser limitata nel tempo, completa anche il ritorno in gara. Non è stato necessario cambiare il runtime per questa ripetizione.

Le prove browser usano la GPU del computer e viewport mobile emulato. Non rappresentano un telefono fisico o uno schermo a 120 Hz. Le scene isolate e gli eventi predisposti per verificare gli effetti sono esplicitamente distinti dalle gare complete.

## Release 45

# Grandi mondi 45 — verifica del 3 dicembre 2026

La versione parte da `a4dcbc0` e aggiunge cinque avventure senza alterare acquisti, stelle e sblocchi della campagna.

- Suite generale iniziale: **364/364**. Dopo le integrazioni finali, **33/33 controlli mirati** su materiali, mondi, asset, camera, qualità, condizioni e bonus. Le verifiche separate di caricamento e preparazione WebGL passano 15/15; i conteggi sono sovrapposti.
- Carbonio neutro sotto resina e vernici sature, con la stessa finitura in gara e garage. Prova GPU asciutto/bagnato e palette senza errori shader. [Materiali e limiti del confronto](docs/MATERIALS45.md).
- Cinque mondi: menu reale → caricamento monotono 0–100 → touch gas/scambio → pausa → menu; officina e ritorno in gara. Nessun errore JavaScript, asset mancante o overflow nei viewport 320/390/844 px. [Flussi](docs/worlds45-checks.json).
- Modelli Blender reali, 15 immagini master/mobile/card verificate, geometrie percorribili, camera in quadro in quattro viste a 30/60/120 Hz simulati. [Asset, fonti e budget](docs/PLAYGROUND45_ART.md).
- Bonus per azioni completate senza contatto, pagamento limitato e unico. Dieci gare assistite terminano tre giri; cinque simulazioni più veloci verificano la progressione competitiva. 896 zone ambientali controllate sulle 100 tappe. [Guida](docs/SKILLRUN45.md) · [Condizioni](docs/ENVIRONMENT45.md).
- Interruzione intenzionale dei due formati della scenografia: la gara resta ferma, Riprova carica il mondo e avvia con una sola scenografia e otto riflessi auto. Nessuna promessa asincrona rifiutata senza gestione. [Recupero](docs/loading45-checks.json).
- Confronto isolato sullo stesso circuito: v44 e v45 mantengono **60,00 fps**, buffer **1774 × 3840**, massimo intervallo **16,8 ms** e zero fotogrammi oltre 50 ms, con otto auto e audio. Nella v45 il massimo dettaglio arriva dopo **8,73 s** dall'inizio dell'osservazione dopo il caricamento. Anche Orbita 08 mantiene 60,00 fps e lo stesso buffer, con CPU render media 1,86 ms e zero intervalli oltre 50 ms. [Misure](docs/performance45-checks.json).

- HTML autonomo finale: cinque mondi giocabili da file con rete del browser disabilitata, caricamenti 0–100, gas/corsia touch, menu e garage → gara. Zero richieste HTTP, errori JavaScript o asset falliti. [Report e SHA-256](docs/offline45-checks.json).

Le prove browser usano Chrome e la GPU del computer, con viewport mobile e cadenza a 60 Hz. Non verificano Safari su iPhone fisico né garantiscono 120 fps su ogni dispositivo. [Implementazione della release](docs/MOBILE45.md).

## Release 44

# Club Championship 44 — verifica del 3 dicembre 2026

Correzione circoscritta alla pressione prolungata dei comandi touch, a partire da `b87b741`.

- **8/8 controlli mirati** su input e pannelli: rilascio, cancellazione, multitouch, interruttore, accessibilità, menu e rimozione listener.
- Prova browser a 390 × 844 su sorgenti e HTML autonomo: acceleratore tenuto 1,7 secondi, secondo dito sullo scambio, cattura fuori pulsante, rilascio/cancellazione, pausa/ripresa e menu. Nessuna selezione del testo o errore JavaScript; il file autonomo non effettua richieste HTTP.
- Build statica e HTML autonomo rigenerati. Safari e il menu nativo Traduci non sono stati verificati su iPhone fisico. [Dettagli e report](docs/TOUCH44.md).

## Release 43

# Club Championship 43 — verifica del 3 dicembre 2026

La verifica riguarda il gioco principale, a partire da `5829743`.

- Suite generale: **341 test**, 339 superati al primo passaggio; le due fixture rimaste sono state allineate ai modelli meccanici correnti e alla resina asciutta ora completamente rivestita. Le relative verifiche mirate passano. Le ultime integrazioni, compresi costruttore senza pista e recupero del kit in compatibilità, passano 28/28 controlli mirati. Tutte le **100 gare di campagna completano tre giri** nella simulazione assistita; geometrie finite e scambi percorribili.
- Garage: audit reale dei pixel su **300 combinazioni** (54 di serie, 60 esterne, 186 meccaniche). Le otto anteprime vuote riprodotte diventano anteprime del componente o del corretto contesto dell'auto. Cache, arrivo tardivo, retry dopo errore503, Canvas nullo, chiusura durante await e riferimenti esatti verificati. 38 controlli browser coprono cinque viewport, nove auto, acquisti e ritorno dalla gara bagnata. [Report](docs/GARAGE43.md).
- Camera: 26 controlli mirati, quattro viste sui nuovi percorsi a 30/60/120 Hz simulati, 24 pose reali browser. Centro e otto vertici del modello restano in quadro; cambio vista in pausa, Macro sul loop e incidente fuori tunnel corretti. [Report e screenshot](docs/CAMERA43.md).
- Gara: 38 controlli mirati e84 simulazioni comparate, con stessi seed, fisica e hardware. Club/Pro circa1,5% più rapidi in isolamento; nel campione con traffico gli incidenti dei rivali scendono7→2 e la stessa auto potenziata alla tappa67 scende3ª→5ª. Rookie e vantaggio dei ricambi conservati. [Dati e limiti](docs/RACECRAFT43.md).
- Materiali: geometrie/colori reali nei riflessi, proiezione e budget limitati, ripristino dello stato grafico e disposal verificati. Trama e lacquer non richiedono un secondo ambiente completo. [Implementazione](docs/SURFACES43.md).
- Benchmark finale isolato con otto auto, audio e riflessi: buffer **1774 × 3840** per602 campioni, **60,00 fps sul display60Hz**, massimo intervallo16,8ms, zero frame oltre50ms, CPU render media2,10ms. Nessun errore JS o richiesta fallita. [Misura completa](docs/performance43-checks.json).

- Collaudo finale: home → garage → altra auto → gara, pausa, Ultra e ripristino WebGL senza errori o richieste fallite. [Flussi](docs/mobile43-flows.json). WebGL negato dal browser: avvio automatico Canvas2D, gara in movimento, sei miniature visibili e nessun ridisegno nascosto durante la macro. [Compatibilità](docs/fallback43-checks.json).
- HTML autonomo: gara in movimento senza richieste HTTP, anteprima di emergenza incorporata e Riprova funzionante. Caricamento orizzontale con CPU rallentata4× e risorsa ritardata completato al100%. [Offline](docs/offline43-checks.json).

Le prove grafiche usano Chrome e la GPU del computer con viewport mobile emulato; Safari/WebKit non è disponibile. Non sono una certificazione di120fps su telefoni fisici. [Dettagli della release](docs/MOBILE43.md).

## Release 42

# Club Championship 42 — verifica del 3 dicembre 2026

La verifica riguarda il gioco principale, a partire da `aba1c8f`.

- **307/307 test nella suite generale**, 57 file. Dopo le ultime integrazioni: 16/16 controlli WebGL/qualità e 21/21 Canvas/qualità/garage (conteggi sovrapposti); sei test modelli/officina separati. La lunga prova delle 100 gare non è ripetuta: la fisica è invariata rispetto alla 41.
- Garage a 320/390/430 px e orizzontale: sei miniature meccaniche visibili, macro del livello selezionato, anteprima gratuita, acquisto e persistenza, vetture bloccate ispezionabili senza equipaggiamento. Pulsanti ≥44 px e nessun overflow. [Dati e screenshot](docs/GARAGE42.md).
- Menu, HUD, pannello Dati, impostazioni e tre giocatori verificati in verticale/orizzontale. Nessuna sovrapposizione nei viewport controllati e nessun errore JavaScript. Pausa/ripresa e dialoghi non si sovrappongono. [UI](docs/MOBILEUI42.md).
- Sorvolo sul percorso reale nei tre secondi del semaforo, auto in quadro e centrale al via, skip senza gas, movimento ridotto, 30/60/120 fps simulati. Caricamento 0–100% con mappa della pista e gestione del focus. [Regia](docs/LAUNCH42.md).
- Ultra mobile predefinito e adattivo: buffer **1774 × 3840**, otto auto e audio, **60,00 fps sul display a 60 Hz** nella finestra di 10 s dopo 25 s di guida. Massimo intervallo 16,8 ms; zero fotogrammi >50 ms. Calibrazione a 120 Hz verificata con clock simulato anche su desktop. [Misure integrali](docs/performance42-checks.json).
- Home, garage, cambio auto, gara, pausa, Ultra e ripristino WebGL senza errori o richieste fallite. [Flussi](docs/mobile42-flows.json). Fallback 2D con riduzione effettiva del buffer e zero ridisegni nascosti durante la macro del garage. [Controllo browser](docs/fallback42-checks.json).
- Build e HTML autonomo: gara in movimento da file locale, zero richieste HTTP; caricamento orizzontale con CPU rallentata 4× e asset ritardato completato al 100%. [Risultati](docs/offline42-checks.json).

Le prove grafiche usano Chrome e la GPU del computer con viewport mobile emulato, non telefoni fisici né un display a 120 Hz. 4K/120 è il limite del profilo adattivo, non una garanzia per ogni dispositivo. [Dettagli della release](docs/MOBILE42.md).

## Release 41

# Club Championship 41 — verifica del 3 dicembre 2026

La verifica riguarda il gioco principale, a partire da `25579c5`.

- **303 controlli verificati**: suite generale iniziale 295/295 in 55 file, 3/3 test campagna separati e cinque regressioni aggiunte successivamente. La verifica finale mirata audio/gallerie/caricamento passa 25/25. Tutte le 100 gare attraversate per tre giri nella prova assistita. Le correzioni finali di mute audio e copertura degli incidenti hanno proprie regressioni mirate.
- Pioggia e accumulo: conservazione del volume, quota e sopraelevazione, coperture, pausa, drenaggio e aderenza; superfici e shader senza errori. Foglie e ghiaccio verificati geometricamente. [Modello e limiti](docs/WATER41.md).
- Audio: 14/14 test finali; render PCM stereo reali senza NaN o clipping. Urti sincronizzati al contatto fisico, nessun replay dopo mute/pausa, rotolamento legato al bagnato. Nessuna audizione percettiva dichiarata. [Confronti e misure](docs/AUDIO41.md).
- Gara mobile emulata con otto auto, imprevisti, pioggia e audio accesi: campione di 10 s a 60,00 fps, intervallo massimo 16,8 ms, nessun intervallo oltre 50 ms. CPU render media 1,93 ms. Quaranta secondi di guida verificano accumulo e movimento. Le pose ai portali e la successiva caduta sono predisposte separatamente dal benchmark. [Dati](docs/rain41-checks.json).
- Il temporale resta attivo dentro e fuori dai tunnel; tetto visibile, esposizione invariata, acqua assente sotto la copertura. Pausa congela simulazione/acqua e silenzia i motori. Ripristino WebGL completato senza errori o richieste fallite.
- Home, garage, cambio auto, gara, pausa, Ultra, caricamento 0–100% e comandi touch verificati. Dopo guida sul bagnato, 64 gocce attive non compaiono nell'officina. [Flussi](docs/mobile41-flows.json) · [Officina dal bagnato](docs/garage41-checks.json).

Build statica e HTML autonomo generati: gara offline in movimento senza richieste HTTP e caricamento orizzontale completato con CPU rallentata 4×. [Dati finali](docs/offline41-checks.json).

Le prove grafiche usano Chrome e la GPU del computer con schermo mobile emulato, non telefoni fisici. Il modello di acqua è semplificato, il suono è sintetico e il rendering resta raster PBR. Si conservano i risultati e i limiti delle verifiche precedenti qui sotto. [Dettagli della release](docs/MOBILE41.md).

## Release 40

# Club Championship 40 — verifica del 3 dicembre 2026

La verifica riguarda il gioco principale, a partire da `1c0fc20`.

- **274 controlli automatizzati verificati** mediante suite generale e riesecuzioni mirate: fisica, AI, geometrie, progressione, meteo, salvataggi, camera, materiali, caricamento e asset.
- Tutte le 100 gare attraversate per tre giri con guida assistita; sei nuove geometrie con quattro corsie continue, scambi liberi, spirali con luce verticale e salti percorribili. La gara finale sul bagnato conclude in 374,0 s di serie e 255,0 s preparata, senza incidenti. Il limite del solo test sul bagnato scala con la radice dell'aderenza, senza cambiare la simulazione.
- 246 modelli Blender reimportati, hash e buffer verificati; tutti i 60 ricambi montati sulle nove scocche. Ogni livello meccanico produce un'immagine distinta; stessi modelli in officina e gara. Anteprima, acquisto 20→21, salvataggio e parti manuali conservati nel collaudo browser.
- Loop Masone/Riviera: rallenty automatico eliminato; distanza camera massima circa 2,6–2,8 m, auto al centro e camera dal lato corretto alla sommità. Circa 60 fps nel campione, zero errori e uscite. Panoramica e vista dall'alto verificate tramite UI, con correzione della nebbia in quota.
- Foglie, ghiaccio, pozzanghere, olio, pioggia e fumo verificati tramite geometrie reali, shader e pool; meteo automatico coerente col bioma. Rimane il percorso didattico Rookie di serie al 65% su tutte le 15 piste, senza uscite nei test.
- Chrome mobile verticale e orizzontale: home, garage, altra auto, tre nuove piste, pausa, Ultra, cambio corsia sopra il gas e ripristino WebGL. Nessun errore JavaScript o richiesta fallita. Caricamento reale 0–100%, anche con CPU rallentata 4× e risorsa principale ritardata.
- Build statica e HTML autonomo generati. File offline da circa 85,2 MB, gara in movimento da file locale e zero richieste HTTP.

Le prove browser usano la GPU del computer e viewport mobile, non telefoni fisici. Nella sequenza delle tre piste è comparso un intervallo isolato di 412 ms; la ripetizione della terza pista in un browser nuovo ha raggiunto 60 fps con massimo intervallo 28,1 ms. Il report conserva entrambi i campioni e non certifica l'assenza di scatti su ogni dispositivo.

[Dettagli della release](docs/MOBILE40.md) · [Regia e misure dei loop](docs/LOOPS40.md) · [Effetti e limiti delle prove isolate](docs/FX40.md) · [Controlli browser/offline](docs/mobile40-checks.json).

## Release 39

# Club Championship 39 — verifica del 2 dicembre 2026

La verifica riguarda il gioco principale, a partire da `6062575`.

- **247 test superati nella suite generale**, zero fallimenti. Dopo l'integrazione audio sono passati anche 13 controlli mirati su audio, finitura pista e preparazione WebGL; altri 14 controlli mirati coprono effetti, cadute e tracce gomme.
- Carrozzeria centrata durante guida, uscita e rientro, verificata in verticale e in orizzontale proiettando il centro del modello realmente disegnato. Test della regia a 30/60/120 fps simulati e nei tunnel.
- Diagnosi separata con audio acceso prima e dopo: lo stallo nativo `AudioContext` è trasferito nel caricamento. Massimo intervallo fra fotogrammi 505,5→18,8 ms nel campione; zero riprese audio prima del gesto. [Dati e limiti](docs/camera39-benchmark.json).
- Materiali e fumo predisposti prima della gara. Carbonio con normal map mipmapped 128²; HDR condiviso senza nuovi passaggi o sonde mobili. Test di lifecycle e pool delle particelle, preparazione delle texture asincrone e perdita del contesto.
- Chrome mobile: acceleratore touch, cambio corsia sopra il gas, incidente e recupero; home → garage → anteprima auto → gara; pausa, Ultra mobile e ripristino WebGL. Nessun errore JavaScript nelle prove finali.
- Build statica e HTML autonomo generati. File offline da circa 83,6 MB: gara in movimento, zero richieste HTTP. Caricamento 844×390 con CPU rallentata 4× e asset ritardato: concluso al 100%, comandi sbloccati, nessun overflow.

Le prove usano Chrome e GPU Apple M3 Pro con viewport mobile: non certificano la resa o 60 fps su telefoni fisici. [Risultati funzionali](docs/mobile39-checks.json) · [Gara](docs/mobile39-race.png) · [Incidente](docs/mobile39-crash.png) · [Dettagli della release](docs/MOBILE39.md).

## Release 38

# Club Championship 38 — verifica del 2 dicembre 2026

La verifica riguarda la versione principale a partire da `577862b`.

- Suite generale: **225 test superati**, zero fallimenti. Dopo le ultime integrazioni sono passati anche i controlli mirati di caricamento, memoria, preparazione Canvas/WebGL, geometrie, recupero del contesto e limiti di risoluzione/cadenza mobile.
- HTML autonomo verificato da file locale: gara avviata, auto in movimento e zero richieste HTTP. Avvio mobile orizzontale 844×390 verificato anche con CPU rallentata 4× e risorsa principale ritardata; caricamento concluso e nessun overflow.
- E2E Chrome mobile 390×844, DPR 3: home, garage, anteprima di un'altra auto, gara, pausa, impostazione Ultra e riavvio. Cambio corsia sopra il gas; overlay da 0 a 100% con controlli sbloccati alla fine. Zero errori JavaScript e richieste fallite.
- Perdita del contesto WebGL provocata durante la gara: simulazione in pausa, messaggio di recupero, nuova preparazione al ripristino. Test specifici coprono perdita del contesto durante compilazione e chiusura del renderer.
- Canvas: gara con vettura personalizzata e officina preparano tutti i sei gruppi di lavoro. Le 16 viste personalizzate risultano disponibili prima del 100%; disegnare 32 angolazioni successive non attiva rasterizzazione idle né nuove richieste di risorse.
- Sette panorami mobile 2K, otto HDR 512×256 e kit Blender unificato verificati tramite reimport e loader reali. Tutti i 60 ricambi e relativi attacchi conservati. Riduzione del 75% per la memoria delle rispettive immagini; buffer geometrici del kit da 14,19 a 7,58 MiB.
- Tre scene di caricamento renderizzate con Blender Cycles, 960×540, 153 KB complessivi; sorgenti e hash inclusi. Le scene del loader sono composizioni, le immagini di verifica della gara sono screenshot del browser.
- Campione WebGL di dieci secondi comprendente due incidenti: CPU media 8,27→2,59 ms, massimo 603,3→6,7 ms; intervalli fra frame oltre 100 ms 10→0. HDR attivo, scala 100%, 696×1507. [Dati e limiti del confronto](docs/mobile38-benchmark.json).

Il sistema di test forniva 30 Hz anche a una pagina vuota e con il renderer disabilitato. La calibrazione ora evita di ridurre inutilmente la risoluzione in questo caso. Non vengono dichiarati 60 fps verificati su telefoni fisici; i test usano GPU Apple M3 Pro e viewport mobile.

[Dettagli della release](docs/MOBILE38.md) · [Gara mobile](docs/mobile38-race.png) · [Caricamento](docs/mobile38-loading.png).

## Release 37

# Club Championship 37 — verifica del 2 dicembre 2026

La verifica riguarda la versione principale, a partire dal commit `d584224`, e non la sottocartella Worlds 7.

- **211 test verificati** tramite suite generale e riesecuzione mirata dei controlli della pista dopo l'aggiornamento della sua finitura. Campagna completa da 100 gare simulate, AI, collisioni, comandi, geometrie e salvataggi conservano i controlli esistenti.
- Due aspettative obsolete riprodotte anche sulla 36.1 sono state corrette nei test: il countdown non consuma il budget di 360 secondi di guida; la guida pulita viene confrontata con il gas mantenuto per arrivo, incidenti e piazzamento, senza imporre il vecchio numero esatto di incidenti o un margine fisso del 25%. La fisica non è stata modificata.
- Otto HDR reimportati in Blender e decodificati dal loader Three.js incluso: dimensioni, hash e radiance lineare verificati. Richieste obsolete e risorse dopo chiusura controllate.
- Undici atlas auto, 264 fotogrammi: alpha, silhouette, margini, dimensioni e fonti verificati. Sette panorami 4K: confronto con le precedenti immagini e controllo dell'orientamento.
- Chrome con GPU Apple M3 Pro: gara WebGL in movimento, cambi di corsia, garage → gara → garage, viewport desktop e mobile verticale/orizzontale. Zero errori JavaScript e richieste fallite nelle prove finali. Cambio corsia sopra l'acceleratore in entrambi gli orientamenti.
- Garage finale a piena risoluzione e circa 60 fps dopo il riscaldamento. La chiusura rilascia sette texture dell'AO; nessun passaggio AO resta attivo in gara. HDR studio scaricato una sola volta.
- Modalità Canvas2D verificata separatamente; tutti gli undici atlas si decodificano a 1920×864. Le nuove luci HDR e l'AO appartengono al renderer WebGL.
- Build statica e HTML autonomo generati. `SLOT08.html` incorpora gli asset, inclusi HDR e dipendenze del post-processing, e pesa circa 71,4 MB.

Screenshot del gioco in esecuzione: [gara](docs/photographic37-race.png), [garage](docs/photographic37-garage.png), [mobile](docs/photographic37-mobile.png). Sono catture del browser, non render promozionali Blender.

Le misure sono effettuate sulla macchina di test: non rappresentano una certificazione su iPhone o Android fisici. Il motore resta raster PBR; il renderer di compatibilità ha limiti diversi di resa e prestazioni. [Dettagli della release](docs/PHOTOGRAPHIC37.md).

## Verifiche precedenti

# Club 16 — verifica del 22 novembre 2026

**169 test superati** nella suite completa; controlli mirati di camera e scheduling ripetuti dopo la rifinitura finale. Build statica e HTML autonomo generati.

## Movimento e prestazioni

- Interpolazione condivisa fra camera e carrozzeria, testata su curve inclinate a 60 e 120 fps simulati. Test specifici per il passaggio angolare ±π, il rientro dopo un’uscita e la transizione fra camera di partenza e inseguimento.
- Distanza orbitale costante nell’officina; nove carrozzerie interamente contenute nelle quattro aree di anteprima durante 16 rotazioni.
- Scheduling verificato con callback schermo a 60, 120 e 144 Hz: il passo della simulazione resta 120 Hz e il rendering rispetta l’obiettivo selezionato.
- Buffer Ultra verificato a 3840×2160 su viewport 16:9, con limite hardware e budget pixel rispettati; formato verticale proporzionato. Adattamento della risoluzione provato con cadenza a 60/120 Hz e carico simulato.
- 24 piste riviste: minimo raggio, quattro corsie finite, distanza fra sezioni non adiacenti, assenza di scambi in curva e conservazione dei bivi.
- Materiali: conduttori con UV e rugosità mipmapped, carbonio dielettrico e geometrie finite su tutte le 50 tappe.

La verifica GPU e su iPhone fisico resta da eseguire: i test non certificano 120 fps reali né il fotorealismo. Nessun nuovo screenshot di gameplay è presentato come prova di questa versione. La verifica browser locale precedente era bloccata; il sito pubblicato nel browser di controllo richiedeva accesso ChatGPT.

## Verifiche precedenti

# Club 15.1 — inquadratura e colore · 22 novembre 2026

**161 test superati** con `npm test`; build statica e HTML autonomo generati correttamente.

Verifica matematica delle nove carrozzerie GLB: 16 angoli di rotazione per ciascuno dei quattro viewport (1365×930, 390×844, 844×390 e 320×568). Tutti gli estremi del modello restano nell’area libera dai menu; il centro coincide con il centro dell’anteprima. Nuovo test della camera di inseguimento durante le curve e nei tunnel, oltre alla conservazione delle tonalità nella resa più satura delle vernici.

Il controllo visivo dell’anteprima locale è stato bloccato dalla policy del browser. Non sono quindi dichiarati un collaudo visivo GPU né una prova su iPhone fisico. I test di proiezione non sostituiscono questi controlli. Le verifiche browser della versione 15.0 riportate sotto appartengono alla versione precedente.

## Verifiche precedenti

# Club 15.0 — verifica del 22 novembre 2026

**158 test superati** con `npm test`. Nessun cambiamento alla difficoltà, al motore o alle regole di salvataggio della 14.

## Geometrie e asset

- Tutte le 50 tappe: barriere opache, coordinate finite, montanti con piedi e quote coerenti; raggi di prova dalla carreggiata intercettano le facce visibili del guardrail.
- Scenografia nuova: quattro asset Blender, materiali opachi, basi a quota zero, distanze da entrambe le diramazioni e separazione fra landmark; fondazioni livellate.
- Nove auto: contratti di mesh e materiali, scala, proiezione, attributi finiti e modelli distinti. 40.004–57.682 triangoli per auto, 1,07–1,64 MB per GLB.
- Gallerie: pareti opache e tetto nascosto quando la vista deve vedere l’interno, senza simulare trasparenza delle pareti.
- Fallback software: nuovo test di profondità per pixel; due test verificano superfici che si incrociano, indipendenza dall’ordine dei triangoli e vetro davanti/dietro la carrozzeria.
- Suite preesistente: campagna, qualifiche, 50 gare simulate, sblocchi, collisioni, comandi e conservazione del profilo.

## Controlli visivi

I GLB definitivi delle auto sono stati reimportati in Blender e ispezionati dal davanti e dal retro. Verificati specchi ancorati, griglia, alettone, fanali e diffusore. Ispezionati anche i nuovi ambienti e un’esportazione delle mesh runtime di pista e guardrail in Blender. Sono render offline di geometria, non screenshot WebGL.

Nel browser: avvio Club 15, catalogo delle nove auto aggiornato, officina con carrozzeria senza i precedenti tagli fra triangoli, passaggio a Grand Prix, semafori, quattro concorrenti, gas, contatto tra auto, recupero e pausa. Il saldo di prova resta invariato. La correzione della profondità è stata controllata visivamente dopo aver osservato il difetto.

Il browser remoto ha WebGL esplicitamente disabilitato e usa il renderer di compatibilità. Non è stato effettuato un collaudo visivo GPU dell’intero circuito, né test FPS/memoria/touch su iPhone fisico. Il fallback software corregge le compenetrazioni della carrozzeria ma non riproduce i riflessi PBR del renderer 3D.

Build statica e HTML autonomo generati dai sorgenti. After Effects non è stato eseguito in questa sessione; rimane l’esportazione JSX esistente. Le miniature sono migliorate e originali, ma non equivalenti alla fotografia di riferimento.

## Verifiche precedenti

# Club 14.0 verifica del 22 novembre 2026

## Esito

**153 test superati** con `npm test`. Tutte le 50 gare della campagna completate in simulazione con guida assistita. Sono controllate anche unicità delle 50 geometrie, chiusura delle quattro corsie, raccordi dei rami separati, mesh Three.js finite per ogni evento, collisioni e barriere del bivio, due giri di qualifica, ordinamento e posizionamento della griglia, eliminazione, progressi per auto, assetti di fine sviluppo, evoluzione dei rivali e backup/ripristino della partita.

Il reset richiesto avviene solo una volta sul dispositivo, dopo aver salvato la partita precedente. Il test di quota esaurita verifica che un errore non distrugga i progressi. Corretto anche il risultato al quarto posto: non mostra stelle che non sono state assegnate.

## Controlli visivi e interattivi

- Home desktop con cinque modalità, Slot Sans, icone circolari e pannelli trasparenti; selezione Arcade, anteprima del percorso reale e tappe bloccate.
- Avvio delle qualifiche, HUD a due giri, audio e gas a interruttore. Qualifiche complete, classifica cronometrata e partenza dalla griglia verificate nei test di simulazione; non completate interattivamente nel browser.
- Officina mobile e reparto cerchi: miniature, navigazione tra reparti, anteprima vettura e saldo visibile.
- Layout provati con iframe a 390×844, 844×390 e 320×568. Nessun overflow orizzontale delle pagine e del pannello garage controllati. In orizzontale gas e scambio misurano 150×76 pixel CSS e restano ai lati; pausa 48×48.
- Il browser remoto non dispone di WebGL: la verifica visiva usa il fallback 2D e l’officina software. I materiali carbonio/clearcoat, i riflessi, i nuovi fumi e le nuove mesh sono implementati nel renderer 3D, ma non sono stati collaudati visivamente su GPU in questa sessione.
- Restano da provare su iPhone fisico touch, memoria, FPS, temperatura e fullscreen iOS. Le viste in iframe verificano il layout, non le prestazioni del telefono.

Build statica e HTML autonomo vengono generati dai sorgenti. Il JSX per After Effects rimane un’esportazione: non è un collegamento remoto attivo all’app Adobe.

## Verifiche delle versioni precedenti

# Club 13.0 — verifica del 22 novembre 2026

## Esito

`npm test`: **141 test superati**. Comprendono costruzione delle geometrie Three.js di tutte le quindici piste sia a due sia a quattro corsie, 50 gare di campagna completate in simulazione con guida assistita, conservazione del profilo e dei ricambi, collegamento delle quattro corsie attraverso gli scambi, impulsi nei tamponamenti, assenza di collisioni fra quote diverse, guardrail, condizioni facoltative, risultati e confezionamento sintattico del JSX After Effects.

La tenuta di base e il sovraccarico al massimo gas sono quelli della versione 12. Le nuove paraboliche a quattro corsie hanno un profilo dedicato (massimo 0,28 radianti) per mantenere regolare la corsia esterna. Il test del dosaggio analogico ora separa le vetture all'avvio: una vettura più veloce può altrimenti tamponare quella davanti, comportamento intenzionale.

## Verifiche nel browser

- Caricamento, lobby, officina, catalogo cerchi e anteprima meccanica.
- Anteprima Turbofan e del motore senza acquisto: saldo invariato a 275 CR.
- Semaforo a cinque luci, quattro vetture e classifica con Tu/Apex/Volt/Nitro.
- Layout mobile in viewport 390×844, 844×390 e 320×568 tramite iframe di prova. Nessun overflow orizzontale nei pannelli controllati. Pulsanti primari da 44 pixel o più, gas e scambio ai lati in orizzontale, miniature ricambi visibili in verticale.
- Il browser remoto non crea un contesto WebGL: verifica interattiva effettuata sul fallback 2D e sull'officina software. Le nuove geometrie 3D sono costruite e validate dai test, ma non rasterizzate via GPU in questa sessione.
- Non effettuati test touch su iPhone fisico, misure di FPS GPU o verifica nativa del fullscreen iOS. Risultati/premi verificati dalla simulazione; la sequenza d'arrivo completa non è stata ispezionata nel browser.

## After Effects

L'export JSX è autonomo, valida le stringhe e include composizione, cinque luci, marker degli eventi, cartelli contatto e risultato. Verificato come JavaScript compatibile con la sintassi usata da ExtendScript; non eseguito in Adobe After Effects, non disponibile in questo ambiente. Non è una connessione remota al Mac e non registra la gara: può importare una registrazione scelta dall'utente.

## Limiti del modello

Contatti tra rettangoli orientati, impulso e dissipazione; uscite con gravità e guardrail campionati. Nessuna deformazione della carrozzeria, ruota indipendente o soluzione di corpi rigidi completa. Restano da provare visivamente le condizioni limite dei contatti nelle spirali su GPU reale. Una persona contro tre AI; il multiplayer locale rimane a due/tre persone.
