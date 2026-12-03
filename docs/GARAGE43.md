# Garage43 · anteprime verificabili e recupero degli errori

La diagnosi ha riprodotto due difetti concreti, oltre alla qualità grafica:

- Il garage disegnava prima della fine di `prepareGarage`. La cache conservava anche canvas vuoti, e controllava soltanto l'identità di AssetKit. Dopo il caricamento mancava un ridisegno esplicito.
- Otto delle54 combinazioni “Automatico” (sei categorie su nove auto) non contenevano triangoli selezionati. Sette non hanno un'appendice separata nel modello originale. L'ottava, l'alettone della Berlinetta, usa il nome `GT_rear_spoiler`, non riconosciuto dal selettore precedente. Il cofano mostrava spesso soltanto le fughe senza la superficie.

Ora `Workshop.prepared()` viene atteso dal loader principale dopo i modelli e prima del100%. Funziona sia con Scene3D sia con `renderer.studio` della compatibilità Canvas2D. La cache si aggiorna con revisioni kit/fleet e UUID del modello; conserva soltanto immagini con pixel effettivi. Chiusura e richieste superate invalidano il completamento asincrono.

Le componenti stock realmente assenti mostrano la **stessa auto selezionata**, spiegando “Di serie senza alettone separato” o “Scarico integrato nella carrozzeria”. Non viene inventato un ricambio. Il nuovo selettore include lo spoiler della Berlinetta e la lamiera del cofano.

`VehicleModels.exact()` impedisce al garage di presentare l'auto0 come un modello non ancora disponibile. Il fallback precedente di `forChassis()` rimane in gara. Un download fallito è ricordato, evitando richieste a ogni frame; il pulsante “Riprova anteprima” avvia una nuova richiesta coalescente. Una risposta arrivata dopo la distruzione non trattiene risorse.

Se il canvas non può essere creato, oppure il modello esatto non è disponibile dopo la preparazione, appare un'immagine di riferimento del ricambio/livello o dell'auto selezionata con un pulsante di ricaricamento. Gli atlanti di emergenza per la meccanica vengono rasterizzati dai veri31 livelli di ciascuna delle sei categorie GLB. Non sostituiscono il modello montato e sono etichettati come riferimenti.

Le macro usano adesso colori interpolati sui vertici con le normali originali: superfici tonde sfumate, depth test e riflessi morbidi. Il rasterizzatore di gara rimane invariato. Nessun secondo contesto WebGL viene aperto; nessuna animazione aggiuntiva durante la corsa.

## Verifiche CPU

- `tests/garage43.test.js`: nove regressioni.54 Automatico,60 esterni e186 meccanismi producono realmente pixel; errori caricamento e retry; cache inizialmente vuota e arrivo esatto; canvas nullo; chiusura durante await; interpolazione e depth test.
- `tests/garage42.test.js`: tre verifiche mantenute, incluse cache24 e nessun dispose dei buffer condivisi.
- `tests/workshop40.test.js`: le due verifiche di immagini diverse confermano ancora tutte le varianti esterne e tutti i livelli meccanici.
- `tests/mobile-assets.test.js`: dieci verifiche passate, comprese serializzazione decoder, retry del kit e ownership dei materiali.
- Audit originale256×160: 8 immagini vuote su54. Dopo: zero, minimo2175 pixel occupati. Sette immagini sono intenzionalmente viste contestuali dell'auto, una è stata recuperata riconoscendo lo spoiler.

## Risorse e riproducibilità

`node scripts/build-garage-references.mjs` usa il GLB originale, il raster CPU e Pillow/WebP. Non usa rendering GPU, rete o immagini generate. Provenienza, SHA256 e dimensioni sono in `assets/garage43/manifest.json`. Sei atlanti768×288, totale126178 byte trasferiti,0,844MiB decodificati ciascuno (5,06MiB tutti insieme nel caso di emergenza). I31 livelli occupano le prime31 celle di una griglia8×4. Le immagini non sono scaricate nel normale percorso di caricamento riuscito.

Per il browser: `PLAYWRIGHT_MODULE=/percorso/playwright node scripts/qa-garage43.cjs`. Il probe usa un profilo isolato, verifica i pixel del canvas (non soltanto dataset HTML), testa cinque viewport e nove auto, acquisti e ritorno dalla gara con pioggia, poi forza un canvas nullo e un503 sul modello7. Non misura FPS. Le acquisizioni sono salvate in `/tmp/slot08-43-*`.

Limite: WebKit/Safari non è installato nell'ambiente. Il test esegue Chrome mobile emulato e simula esplicitamente l'allocazione Canvas2D fallita; non equivale a una certificazione su un iPhone fisico.

## Esito browser

Chrome ha superato35 verifiche dei pixel (7 categorie×5 viewport:320×568,390×844,430×932,844×390,1440×900), la selezione delle nove auto e tre casi di ciclo di vita: ritorno Pausa→Menu→Officina dopo una gara con pioggia mantenendo motoreLv.1 e alettone3; canvas macro deliberatamente nullo recuperato con Riprova; modello7 in503 mostrato come riferimento Auto8 e poi caricato al secondo tentativo. Zero eccezioni JavaScript. Le immagini del fallback usano un viewport SVG annidato, ritagliando la cella esatta e mantenendo le proporzioni anche nel pannello compatto.

[Controlli e conteggi dei pixel](garage43/checks.json) · [Meccanica390](garage43/mechanics-390.png) · [Meccanica320](garage43/mechanics-320.png) · [Landscape](garage43/parts-landscape.png) · [Desktop](garage43/mechanics-desktop.png)

L'ulteriore test del costruttore reale di SoftwareGarage ha individuato due casi del percorso compatibilità: il nuovo CameraRig riceve `null` come pista nel garage e il volume galleria deve tollerarlo; inoltre un errore iniziale del kit lasciava `studio.kit` indefinito senza possibilità di raggiungere il loader al retry. Il garage ora conserva il proprio AssetKit e `prepareAssets({retry:true})` recupera lo stesso caricamento, mantenendo ownership e disposal. Il test forza un503 sul kit, poi carica il GLB reale e verifica i pixel della miniatura motoreLv.12 dopo Riprova. Un secondo retry non scarica o duplica le risorse; destroy azzera i247 root posseduti (scena sorgente più246 gruppi separati). Tutti15 test combinati garage42/43 e inspection-weather sono passati dopo questa correzione.

[Fallback canvas](garage43/context-fallback.png) · [Fallback modello esatto](garage43/model-fallback.png)
