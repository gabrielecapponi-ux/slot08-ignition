# Montaggio dei ricambi — 48

L'audit usa i GLB effettivi della flotta e `assets/workshop40/parts.glb.gz`. La fisica, gli acquisti e i coefficienti dei ricambi non cambiano.

## Difetti e correzioni

Le pinze del kit meccanico erano blocchi pieni alle coordinate del vecchio mozzo, z ±0,080 m. Il mozzo delle vetture è a ±0,075 m. Il bordo della pinza poteva quindi attraversare il retro delle razze. Spostare semplicemente il blocco all'interno non risolveva: il blocco intersecava il disco dei cerchi acquistabili.

`assembly48.js` misura mozzi, raggio e disco dalle geometrie. Costruisce la pinza montata con due guance sottili ai lati del disco e un ponte esterno. Le dimensioni dei pattini continuano a distinguere i livelli del freno. Il modello della centralina e il materiale rimangono quelli del kit. La pinza resta solidale al telaio, mentre pneumatico e cerchio ruotano.

`fitAssemblyMounts(root, source)` adatta anche gli organi interni al nuovo mozzo più basso: assi sulla quota misurata, corona all'asse posteriore, motore e altri organi ridimensionati uniformemente attorno al loro attacco. Una semplice traslazione verso il basso avrebbe portato parte del motore sotto il piano della pista; una scala soltanto verticale avrebbe reso ovali gli organi tondi. Si tratta di montaggio visivo, senza modifiche alla simulazione.

`installCarMotion` riutilizza una preparazione già presente: una seconda chiamata non crea rotori annidati, non avvolge due volte lo shader di rotazione e non sostituisce nuovamente i materiali. Le pose dipendono dalla distanza percorsa, senza accumulare spostamenti ai mozzi.

La classificazione delle ottiche comprende anche `GT_headlight_lens` e `GT_stage_lamp_lens`: la Roadster 48 conserva una sola ottica anteriore e deve continuare a ricevere il trattamento dei fari, anche senza la vecchia firma LED sovrapposta.

Il banco del freno applica lo stesso `fitBrakeMounts` con i riferimenti nominali. Le quattro pinze vengono soltanto avvicinate alla centralina per l'ispezione; si usano i loro centri misurati. Questa disposizione conserva la leggibilità dei 31 livelli senza cambiare la geometria installata. Il solo atlante `garage43/brake.webp` è stato rigenerato in CPU:

```sh
node scripts/build-garage-references.mjs brake
```

## Risorse e verifiche

La nuova pinza usa un unico buffer privato e lo stesso materiale condiviso. Il gruppo delle quattro pinze passa da 112 a 368 triangoli, da 5.280 a 13.728 byte di attributi/indici, senza nuovi draw call. La costruzione avviene durante la preparazione della vettura, non a ogni fotogramma. Il buffer privato viene liberato alla rimozione dell'auto; geometrie e materiali del catalogo restano intatti.

`tests/assembly48.test.js` verifica:

- 31 livelli del freno sui nove telai, con distanza misurata dalle razze;
- intersezioni fra bordi triangolari della pinza e geometrie reali di ruota, disco e cerchio: stock più dieci kit, freni 0 e 30, quattro angoli di rotazione (88 configurazioni);
- geometrie condivise immutate, coordinate locali anche con un genitore traslato/ruotato/scalato e rilascio del buffer privato una sola volta;
- montaggio basso a quota 0,026 m, senza ovalizzare motore/corona né applicare due volte la correzione;
- pivot unici, pinze ferme e rotazione equivalente a 30/60/120 Hz, con posa invariata a distanza ferma.

I 17 test di assemblaggio, animazione ruote, montaggio e materiali dell'officina passano anche sui nove GLB definitivi con `fleetRevision: 48`, mozzo a quota 0,026 m e relative versioni mobile. I sei test del catalogo `workshop40` erano passati separatamente prima della sostituzione finale dei GLB, comprese le 60 varianti sui nove telai; non sono attribuiti a un secondo controllo degli asset definitivi. La prima esecuzione ha rilevato una regressione nella leggibilità della macro del freno; è stata corretta la disposizione sul banco e rieseguita l'intera suite materiali, conservando la soglia del test.

Queste sono verifiche CPU geometriche e di lifecycle, non una certificazione che ogni triangolo della carrozzeria sia privo di intersezioni. Le catture WebGL dell'integrazione e l'audit dei nuovi GLB sono documentati separatamente. Nessun benchmark GPU è attribuito a questo intervento.

## Revisione finale delle livree

La vista vetri rimuove anche strisce e numero del tetto: la maschera `excludeRoof` attraversa il montaggio WebGL e software e fa parte della chiave della cache. Un test sul GLB GT definitivo verifica che nessun vertice della livrea rimanga nel volume del tetto rimosso. I buffer delle nove livree normali sono identici byte per byte prima e dopo questa correzione; i dati per i render precalcolati non cambiano.

Il rasterizzatore software assegna ora ogni bordo condiviso a un solo triangolo trasparente. Il test di un adesivo composto da due triangoli verifica colore uniforme sulla diagonale, con entrambi gli orientamenti e ordini di disegno; evita l'applicazione doppia dell'opacità durante l'ispezione meccanica. `livery48` e `garage-materials47`: 12/12 verifiche passate. I pacchetti effettivamente caricati (`worldkit`, `mobile/scene`, `workshop40/parts`) non possiedono né liberano la texture condivisa delle livree quando vengono distrutti.
