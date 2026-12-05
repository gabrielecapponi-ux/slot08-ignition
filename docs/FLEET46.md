# Nove carrozzerie e livree46

Le nove auto conservano gli ID0–8, la scala in metri, il gruppo `CAR_GT` e i nomi delle parti sostituibili. Cambiano le sezioni della scocca, i volumi dell'abitacolo e i particolari che definiscono ogni famiglia. Non sono nove colori della medesima mesh.

| ID | Auto | Forma e particolari |
|---|---|---|
|0|GT-08|Fastback largo, passaruota scolpiti, prese ed estrattori, doppia banda con filetto caldo, numero08|
|1|RS Touring|Tre volumi squadrata, tetto alto, cofano/tronco distinti, fari orizzontali e spoiler sul baule, numero21|
|2|LM Prototipo|Abitacolo monoposto stretto, muso centrale basso, parafanghi separati visivamente da canali, ala a profilo curvo, numero32|
|3|Rally|Hatch corta con portellone verticale, parafanghi rivettati, quattro fari da prova e spoiler sul tetto, numero47|
|4|Berlinetta|Cofano lungo, cabina arretrata, parafanghi arrotondati, proiettori circolari e paraurti sottili, numero63|
|5|Endurance GT|Carreggiata larga, cabina arretrata, prese nei fianchi e ala con sostegni a collo di cigno, numero76|
|6|Targa|Apertura vera nel tetto, due sedili visibili, rollbar e due carenature posteriori, numero88|
|7|Gruppo C|Coda lunga, coperture ruote posteriori, cabina in avanti, ala e colori a grandi campiture, numero91|
|8|Hypercar|Profilo a cuneo, pilastri posteriori sospesi, canali laterali, luci ramificate e grafica a freccia, numero99|

Modelli, grafica e numeri sono originali, generati con Blender. I generatori precedenti rimangono nel repository. `blender/fleet46.py` produce nove master editabili separati in `assets/fleet46` e nove GLB. Le livree sono geometria appoggiata alle superfici e materiali distinti: funzionano anche senza texture nel rasterizzatore software. La scelta di una livrea personalizzata nasconde l'intera grafica di fabbrica; le strisce proiettate saltano l'apertura reale della Targa. Lo spoiler originale della Berlinetta viene nascosto quando si monta un'ala alternativa.

La finitura conserva il pigmento vivido della45: metallo0, roughness0,24, clearcoat0,95 e clearcoat roughness0,09, nessuna emissione. Il gloss deriva da un lobo di vernice trasparente. Il carbonio e l'illuminazione delle piste non vengono modificati da questa lavorazione.

## Versioni mobili, officina e compatibilità2D

`blender/fleet46_mobile.py` conserva il58% della geometria di scocca/abitacolo/ali e tutta la stampa di fabbrica. Piccoli dettagli meccanici sono ridotti maggiormente. Ogni GLB esportato viene reimportato in Blender e controllato prima di pubblicare il lotto. Il totale mobile è1.949.047byte gzip, con circa3MiB di buffer geometrici per tutte e nove le auto; i valori precisi e gli hash sono in `assets/mobile-fleet/fleet46-manifest.json`.

Le geometrie complete restano tra39,6k e57k triangoli per auto, sostanzialmente allineate alla45. Mobile passa da9,4–12,4k a10,0–13,2k triangoli, sempre meno del26% di ogni master. La riduzione si concentra su microdettagli e parti meccaniche, conservando la scocca al58% e tutta la livrea. La semplificazione è vincolata al bounding originale di ogni componente per evitare pinne estrapolate. Le livree richiedono2–3 materiali aggiuntivi per auto. Il nuovo nome dei fari Touring è riconosciuto sia dal gruppo animato dei fanali sia dalla macro officina; le luci posteriori della Hypercar partecipano alla frenata. Questi sono conteggi di asset, non un'affermazione di FPS su telefoni reali; il benchmark dell'integrazione rimane separato.

`blender/fleet46_preview.py` reimporta gli stessi GLB e crea immagini CPU per l'atlante officina. Il pigmento usa la stessa trasformazione `vividPaint`; softbox stretti evitano superfici interamente lattiginose. `scripts/art/package-fleet46.py` produce l'atlante768×384, con nove celle256×128, e promuove i file soltanto dopo le verifiche di sorgente.

`blender/fleet46_turntable.py` renderizza24 angoli per ciascuna auto:216 viste Cycles,24 campioni, supersampling1,25 e alfa conservata. Il magenta serve a separare il pigmento dai riflessi neutri; Standard a−0,65EV mantiene questa separazione. La calibrazione è stata valutata anche dopo il vero algoritmo di ricolorazione2D, con lime e viola. Le sprite pre-renderizzate e il fallback dei modelli personalizzati condividono `RACE_SPRITE_METRES=0.45`, evitando tagli della coda lunga o differenze di scala.

## Verifiche

Il confronto `docs/fleet46-silhouette-comparison.json` rasterizza triangoli a128×64 in proiezione laterale e dall'alto, senza colore. Ogni auto cambia silhouette rispetto alla45; la coppia più simile fra le nove differisce comunque di oltre10% nella proiezione laterale. Il test confronta anche ogni copia mobile col suo master, i quattro centri ruota, il diametro, la presenza delle livree e gli hash sorgente di tutte le216 viste.

I test dell'officina verificano i60 ricambi esterni su tutte le nove scocche e i246 gruppi Blender del catalogo. Non cambiano il catalogo, i livelli, gli acquisti o i salvataggi. Evidenza visiva dei modelli effettivi: `docs/fleet46-catalogue.webp`. Le anteprime Blender sono render, non fotografie di prodotti reali.

Convalida finale:19 test mirati iniziali, inclusi60 ricambi×9 scocche e246 gruppi, superati;16 ulteriori verifiche fleet/motion/garage superate dopo ottimizzazione mobile; controllo loader1/1 passato. I tre render loader sono stati rigenerati realmente su CPU con i GLB46 e il kit40 (24 campioni,960×540),145.868byte WebP totali, manifest con hash aggiornati. Nessun aggiornamento del solo hash a fronte di immagini obsolete. Nessuna prova diretta su hardware iPhone/Safari da questa lavorazione: benchmark e QA browser sono documentati dall’integrazione.
