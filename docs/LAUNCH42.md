# Presentazione del circuito — release 42

Il caricamento mostra il circuito selezionato, ricavato da 257 campioni della stessa geometria usata in gara. Nome, lunghezza, corsie e indicatore della griglia appartengono alla pista corrente. La linea colorata segue esclusivamente la percentuale delle risorse effettivamente preparate; il tempo non fa avanzare il caricamento.

Quando modelli, materiali e shader sono pronti, il primo fotogramma 3D mostra l'intero circuito dall'alto. Nei tre secondi del conto alla rovescia già previsto la camera sorvola una curva reale e scende verso la griglia. Posizione, mira e campo visivo usano un raccordo quintico; la mira acquisisce la macchina prima della discesa, mantenendola visibile anche in landscape. Al verde la camera coincide con l'inseguimento normale. Le auto conservano le posizioni fisiche reali: questa presentazione non anticipa la gara e non aggiunge una sosta.

Il pulsante **Vai alla griglia** salta solo il movimento della camera. Funziona con tocco, Enter e Space; Space non raggiunge il comando dell'acceleratore. La preferenza di movimento ridotto salta il tour, anche quando cambia durante il conto alla rovescia. Pausa, cambio pista, cambio camera, apertura officina e perdita/ripristino del contesto annullano il movimento. Le gare locali mantengono la loro inquadratura condivisa.

Il tour usa il renderer e il ciclo di gioco già esistenti: nessuna seconda RAF, scena duplicata, texture, passaggio di postproduzione o ritardo artificiale. I punti del percorso e il fit iniziale vengono calcolati durante la preparazione; si ricalcolano soltanto se cambia il rapporto della finestra. La vista 2D di compatibilità mantiene la mappa reale nel caricamento.

## Integrazione

- `LoadingScreen.setTrack(track|null)` riceve la pista dopo il setup della gara; `null` conserva l'immagine dell'officina.
- `LoadingScreen.bindLaunch({skip})` collega il controllo accessibile.
- `LoadingScreen.updateLaunch(session, active)` aggiorna la visibilità del controllo dal ciclo esistente.
- `Scene3D.prepareRace` prepara e arma il tour solo per una nuova griglia in stato `ready`.
- `Scene3D.launchActive()` e `skipLaunch()` espongono lo stato e l'interruzione.
- `Scene3D.setGarageMacro(flag)` sospende i fotogrammi 3D ripetuti quando la macro del ricambio li copre, mantenendo il primo render e gli aggiornamenti richiesti. L'ingresso in officina conserva la scala corrente del profilo adattivo.

## Verifica

```sh
node --test tests/launch42.test.js tests/loading.test.js tests/loading-flow.test.js tests/loops40.test.js tests/showroom.test.js tests/tunnels41.test.js tests/webgl-preparation.test.js
PLAYWRIGHT_MODULE=/percorso/playwright/index.js node scripts/qa-launch42.mjs
```

La verifica Node comprende: fit dell'intero circuito; visibilità della macchina in ogni fotogramma; raccordo esatto al verde; identità della traiettoria a 30/60/120 Hz; annullamento, movimento ridotto e separazione tra skip e progresso. Copre portrait e landscape su quattro tracciati, inclusa la variante tecnica 36. I controlli precedenti su loop, garage, tunnel e ripristino contesto rimangono inclusi: **38 test superati**.

Il probe browser salva `launch42-checks.json` e le immagini `launch42-loading.png`, `launch42-aerial.png`, `launch42-grid.png`, `launch42-landscape.png`. Usa Chrome desktop con viewport mobile e DPR 2, audio spento. Controlla mappa corrente, passaggio countdown→running, centratura al verde, shader stabili, skip e movimento ridotto. Le catture durante la sequenza influenzano i tempi: questi dati documentano il comportamento, non certificano gli FPS di un telefono fisico.

L'ultima esecuzione integrata ha superato entrambi i viewport (390×844 e 844×390): nessun errore JavaScript, 77 programmi prima e dopo la sequenza, auto entro l'inquadratura in tutti i campioni e centrata al verde. Skip da tastiera verificato con gas a zero e countdown ancora a 2,975 s; movimento ridotto rispettato. Le quattro immagini sono state ispezionate dopo la correzione dei comandi touch nascosti.
