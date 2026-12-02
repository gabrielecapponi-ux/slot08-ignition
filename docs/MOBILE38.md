# Slot 08 · Mobile HDR 38

La versione 38 continua il gioco principale 37 e interviene sui blocchi segnalati in avvio, gara e officina.

## Caricamento reale

L'interfaccia di caricamento viene mostrata prima di importare il gioco. Tre scene originali Blender Cycles mostrano officina, pista e griglia: 960×540, 153.182 byte complessivi. Sono immagini composte usando le geometrie effettive della flotta e dei ricambi, non catture del gioco in esecuzione. Sorgenti e hash sono in [assets/loading/manifest.json](../assets/loading/manifest.json); il generatore è [blender/loading_scenes.py](../blender/loading_scenes.py).

La percentuale segue sei gruppi di lavoro completato: asset, illuminazione, pista, griglia, preparazione dei materiali e primo fotogramma. Non avanza per un timer. Il 100% compare solo a preparazione conclusa e rimane visibile prima della partenza. La simulazione e i comandi sono sospesi durante il caricamento. Garage, cambio auto, nuove gare e cambio di vista nella modalità compatibile usano lo stesso percorso.

Una preparazione interrotta offre un nuovo tentativo. La perdita del contesto WebGL ferma la gara; il ripristino prepara nuovamente la scena. Se viene interrotta anche la chiusura del caricamento, la gara non parte dietro il messaggio di errore.

## Resa e memoria mobile

- HDR lineare con esposizione, riempimento e riflessi più luminosi; vernici brillanti senza trasformarle in sorgenti luminose.
- Sette panorami 2048×1024 e otto HDR 512×256: un quarto della memoria delle rispettive immagini desktop, prima di mipmap e riflessi precalcolati.
- Un unico kit mobile: 7,58 MiB di buffer geometrici invece di 14,19 MiB. I ricambi di precisione sono caricati entrando in officina. Forme, nomi, attacchi e tutti i 60 ricambi sono verificati.
- Flotta compatta stabile durante tutta la gara, compresi gli incidenti. Non viene sostituita da modelli pesanti durante la guida.
- Ombre di contatto leggere su mobile; AO del garage e mappe delle ombre restano disponibili nel percorso desktop.
- Tutti i profili mobile, incluso un precedente Ultra salvato, hanno risoluzione adattiva e obiettivo massimo di 60 fps. La cadenza dello schermo viene misurata mentre il caricamento tiene fermo il renderer, per non ridurre inutilmente la risoluzione su un display limitato a 30 Hz.
- Il renderer compatibile limita il canvas mobile a circa 500.000 pixel e prepara prima della partenza le 24 angolazioni delle auto standard e le 16 angolazioni delle auto personalizzate. Le cache delle immagini rimangono limitate.

[Misure e rigenerazione degli asset](../assets/mobile/README.md).

## Verifiche

La suite generale ha superato 225 test. I controlli mirati successivi coprono anche preparazione WebGL/Canvas, risorse condivise, retry, limiti mobile e ciclo di caricamento. Le regole di guida e la progressione non sono state modificate.

Nel browser Chrome con GPU Apple M3 Pro sono verificati home, gara, garage, anteprima di un'altra auto, impostazione Ultra mobile, posizione del cambio corsia sopra il gas e perdita/ripristino del contesto WebGL. Nessun errore JavaScript o richiesta fallita nelle prove funzionali finali.

Nel campione WebGL di dieci secondi, comprendente due incidenti, il tempo CPU medio di invio della scena passa da 8,27 a 2,59 ms e il massimo da 603,3 a 6,7 ms. Le pause fra fotogrammi sopra 100 ms passano da dieci a zero. Il caricamento fino all'avvio, countdown incluso, passa da 8,75 a 5,37 secondi. Il profilo finale mantiene HDR e risoluzione 696×1507 alla scala 100%.

La macchina di test ha fornito 30 Hz anche su una pagina vuota e con il renderer disabilitato. Per questo gli fps del prima/dopo non sono confrontati come se il display fosse rimasto identico: questi dati dimostrano la riduzione del lavoro tardivo e degli scatti nel campione, non 60 fps garantiti sui telefoni. [Dati e metodo](mobile38-benchmark.json) · [Cattura del gioco aggiornato](mobile38-race.png).

Le misure sono eseguite su un computer con viewport mobile, non su un iPhone o Android fisico. Il gioco usa rasterizzazione PBR; le immagini del caricamento usano Cycles. Illuminazione HDR non significa che il browser attivi automaticamente la modalità HDR fisica del display.

Build statica e HTML autonomo generati. `SLOT08.html` (circa 83,6 MB) è verificato da file locale con zero richieste HTTP e gara in movimento. Il caricamento mobile orizzontale è verificato anche con CPU rallentata 4× e risorse ritardate: nessun overflow o errore JavaScript. [Caricamento nel browser](mobile38-loading.png).
