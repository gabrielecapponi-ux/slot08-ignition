# Club Championship 37 — resa fotografica

La release prosegue direttamente dalla 36.1. Le nove carrozzerie e i progressi restano compatibili. Il nuovo profilo **Fotografica**, disponibile dal pannello Grafica, privilegia materiali, ombre e nitidezza con un obiettivo di 60 fps e risoluzione adattiva. Il collegamento `?gara=hyper&grafica=photo` seleziona il profilo per quella visita.

## Luce e materiali

Otto mappe HDR lineari illuminano sette ambientazioni reali e l'officina. La fotografia visibile sullo sfondo e la mappa che produce riflessi sono separate: il colore già compresso di una WebP non viene più usato come unica sorgente di luce. Gli HDR sono normalizzati e reimportati in Blender, poi decodificati con il loader Three.js incluso nei test. Il disco solare è limitato per evitare di sommare due volte la luce del sole.

La carrozzeria non emette luce. Pigmento, lacca, riflessi e ombre descrivono i volumi; la luce puntuale del garage è stata ridotta per evitare superfici uniformemente sbiancate. Il tone mapping Neutral conserva le tonalità delle livree. Le ombre in gara seguono un'area più piccola intorno alla vettura, mantenendo dettaglio vicino alle ruote.

Nel garage, i profili Fotografica, Dettaglio e Ultra applicano un'ombra di contatto SSAO a 16 campioni, con buffer dimezzato e lato massimo 768 pixel. Colore e antialias restano alla risoluzione principale. I vetri non entrano nel prepass delle normali; l'effetto viene distrutto uscendo dall'officina e non viene eseguito in gara.

## Asset e ambiente

- Sette panorami fotografici 4096×2048, qualità WebP 85, 5,73 MB complessivi. L'allineamento e l'esposizione sono confrontati con quelli precedenti; nessuna rotazione aggiunta dell'orizzonte.
- Undici atlas per le nove carrozzerie e due varianti GT: 24 viste ciascuno, 48 campioni Cycles, denoise e supersampling 1,5×. Dimensioni finali invariate, 4,27 MB complessivi, nessun aumento della cache dei fotogrammi durante il gioco.
- Alberi con palette naturale, foglie piegate, corteccia, ramificazioni meno regolari; ciuffi ed erba ridimensionati. Terreno con dettagli più piccoli, campionamento meno ripetitivo e raccordo lontano senza il vecchio basamento rettangolare.
- Gallerie in cemento con giunti e sostegni neutri. Tribuna e torre con serramenti, pannelli, grondaie, ancoraggi e spigoli smussati; finiture distinte per cemento, vetro, metallo zincato e vernice.
- Pista con carbonio in scala millimetrica, contrasto meno marcato e resina più opaca sull'asciutto; la pioggia conserva la propria finitura bagnata.

## File riproducibili

- `blender/photographic_lighting.py`: preparazione e reimportazione degli HDR.
- `blender/race_environments.py`: panorami fotografici 4K.
- `blender/race_turntable.py` e `blender/verify_race_turntable.py`: immagini delle auto e controlli di alpha, silhouette e margini.
- `blender/fleet37-photographic-master.blend`: master GT con illuminazione incorporata.
- `assets/lighting/sources.json`, `assets/biomes/location-sources.json` e `assets/race-fleet/photographic-manifest.json`: sorgenti, elaborazioni e hash.

Fotografie e HDR provengono da [Poly Haven, licenza CC0](https://polyhaven.com/license). Gli addon di post-processing sono quelli ufficiali [Three.js r180](https://github.com/mrdoob/three.js/tree/r180/examples/jsm); note in `vendor/addons/POSTPROCESSING_SOURCE.md`.

## Verifica e limiti

Le prove comprendono gara WebGL, garage, ritorno in gara, viewport mobile verticale e orizzontale, modalità compatibile e caricamento degli asset. I risultati aggiornati sono in [QA.md](../QA.md). I contatori FPS raccolti su Chrome/M3 Pro non certificano la velocità di un telefono fisico.

Il rendering giocabile resta PBR in tempo reale. Le carrozzerie sono modelli originali e le strutture sono ottimizzate per il browser: non sono scansioni fotografiche né un rendering path-traced durante la gara. La modalità Canvas2D utilizza le nuove immagini Cycles, ma non può riprodurre le luci e le ombre dinamiche del renderer WebGL. I progetti After Effects già presenti rimangono utilizzabili.
