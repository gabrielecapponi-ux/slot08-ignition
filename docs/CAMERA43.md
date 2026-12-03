# Camera 43 — cause, correzioni e verifiche

## Cause riprodotte

- Il cambio vista dal menu di pausa non produceva alcun movimento: il rig usciva prima di applicare la vista richiesta. Stessa causa al ritorno dall'officina in una gara ancora in pausa.
- La vista Macro era esclusa dal raccordo del giro della morte. Al culmine la lente rimaneva 0,648 m sopra il centro dell'auto, dal lato opposto della pista rispetto alla carrozzeria capovolta.
- Durante un incidente la galleria veniva scelta dalla distanza congelata sulla corsia, anche quando il corpo era già fuori dal tunnel o sopra il tetto.
- La precedente sfera di inquadratura non seguiva le dimensioni effettive della carrozzeria. Nella galleria poteva allontanare la lente oltre il muro, soprattutto in verticale.
- Nell'integrazione è stata rilevata e corretta l'inizializzazione senza pista del garage software: la cache delle gallerie ora accetta `null`, rimane vuota e si popola al successivo `setTrack`.

I dati numerici prima/dopo sono in [camera43-before.json](camera43-before.json) e [camera43-after.json](camera43-after.json). Il probe della pausa applica la stessa variazione Chase→Rail per 120 aggiornamenti a 60 Hz: movimento prima 0 m, dopo 1,677 m. Al culmine la nuova Macro si trova 0,599 m sotto l'auto, dal lato visibile del piano capovolto. Queste sono misure di posizione, non misure FPS.

## Comportamento risultante

Le quattro viste di inseguimento (`chase`, `drone`, `macro`, `rail`) puntano il centro del modello realmente renderizzato. La proiezione degli otto vertici del suo bounding box mantiene la sagoma entro il 78% centrale di ciascun asse. Il raccordo della vista continua anche durante la pausa per 1,2 s, poi torna fermo; in reduced motion la nuova vista è applicata direttamente.

La Macro segue ora il medesimo raccordo continuo delle altre viste negli stunt. Per i tunnel il rig prepara una cache delle sezioni interne ogni volta che cambia pista; durante la guida verifica la posizione reale, vincola la lente entro la volta e, se serve, amplia il campo visivo anziché spingerla attraverso il muro. Questa è una verifica analitica della galleria, non un sistema generale di collisioni con ogni oggetto della scena. Il controllo del terreno campiona cinque punti della linea di vista: sale quanto serve e scende con smorzamento temporale.

Panoramica e vista dall'alto conservano il loro significato di vista del circuito; il tour iniziale conserva il conto alla rovescia di 3 s. Nessun nuovo render pass, texture, RAF o calcolo della fisica dipende dalla camera. Le sezioni del tunnel sono precalcolate e i vettori di proiezione vengono riutilizzati.

## Verifica riproducibile

```sh
node --test tests/showroom.test.js tests/loops40.test.js tests/launch42.test.js tests/camera43.test.js
PLAYWRIGHT_MODULE=/percorso/playwright/index.js node scripts/qa-camera43.mjs
```

Il secondo comando usa il server locale sulla porta 4173; `SLOT08_URL` e `QA_OUTPUT` possono cambiarne destinazione e cartella risultati. Playwright non è una nuova dipendenza del progetto. Il probe apre Chrome, percorre il normale cambio vista dal menu di pausa, poi usa pose diagnostiche ferme con renderer e modelli effettivi. Chiude sempre il browser.

- **26/26 test mirati passati**, inclusi creazione garage senza pista e successivo `setTrack`, ritorno officina→gara in pausa, crash fuori dal vecchio tunnel, clearance del terreno, culmine del loop, tour e panoramiche.
- Le nuove piste tecniche 52, 58, 62 e 67 vengono percorse numericamente per un giro completo, nelle quattro viste e nei due orientamenti, a 30/60/120 aggiornamenti al secondo. Tutti gli otto vertici rimangono nel margine; differenza fra posizioni finali 30/120 Hz inferiore a 8 cm e 60/120 Hz inferiore a 5 cm.
- **24 pose browser verificate**: quattro viste × curva sopraelevata, galleria e culmine del loop × verticale/orizzontale. Errore massimo del centro: `2.481e-15` NDC; massimo assoluto dei vertici: `0.780000000000003` NDC. Nessun errore JavaScript; lente dentro il volume del tunnel in ogni vista della prova.
- Sei catture ispezionate: [verticale, galleria](camera43-portrait-tunnel.png), [orizzontale, galleria](camera43-landscape-tunnel.png), [verticale, loop](camera43-portrait-loop.png), [orizzontale, loop](camera43-landscape-loop.png), [verticale, curva sopraelevata](camera43-portrait-s-bend.png), [orizzontale, curva sopraelevata](camera43-landscape-s-bend.png). Il suffisso `s-bend` del probe identifica la curva sopraelevata della pista Spirale del Bosco; le quattro nuove esse sono coperte dai test numerici separati.

Le misure complete sono in [camera43-checks.json](camera43-checks.json). Chrome desktop emula viewport 390×844 e 844×390, DPR 2: questo audit verifica inquadratura e geometria, non afferma prestazioni su un telefono fisico. Il benchmark di fluidità della release è separato.
