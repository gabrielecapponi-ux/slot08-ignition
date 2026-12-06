# Fleet49: eliminazione delle appendici laterali

Le nove auto mantengono le scocche, gli interassi e le finiture48. Questa revisione risolve un difetto visivo specifico: piastre e barre laterali attraversavano sponsor e numeri sulle portiere, dando l’impressione di un paraurti sovrapposto. Non dichiara una ricostruzione perfetta o fotografica delle auto.

Sono stati eliminati da tutti i GLB, completi e mobili: `GT_quarter_intake`, `GT_quarter_scoop`, `GT_intake_blade`, `GT_side_skirt`, `GT_side_skirt_touring` e `GT_venturi_blade`. Il primo campione ha rivelato che l’Endurance aveva una seconda piastra specifica della famiglia: anche quella è stata tolta prima della promozione. Le minigonne dei dieci kit aero sono state eliminate nel kit49, affinché la scelta Automatico non rimonti le barre sulle fiancate.

Le decal continuano ad aderire alla superficie di carrozzeria originale mediante lo stesso helper48. Pivot, quota degli assi26mm, passo187mm, carreggiata150mm, apertura Targa e contratti dei gruppi sostituibili restano invariati. Il root esporta `fleetRevision=49`. I ricambi e le 42famiglie meccaniche sono documentati in [PARTS49.md](PARTS49.md).

Sono stati rigenerati realmente: nove masterBlender con livree, noveGLB, novecopie mobili, catalogo768×384, novefogli di24angoli (216viste complessive) e tre scene loader già esistenti. Non si sono aggiornati soltanto gli hash di immagini vecchie. Le fonti48 sono conservate; nuovi generatori `blender/fleet49.py`, `fleet49_mobile.py`, `fleet49_masters.py`, `fleet49_preview.py`, `fleet49_turntable.py` e `loading49_scenes.py`. Il modulo d’importazione decal48 resta condiviso e usa UV/triangoli identici al runtime.

Il totale scende da425.680 a425.160 triangoli completi,12.555.948byteGLB. Le nove copie mobili occupano2.567.802bytegzip, sotto2,5MiB. Dettagli per auto in `fleet49-budget-comparison.json`; manifest e fonti in `assets/fleet49/` e `assets/mobile-fleet/fleet49-manifest.json`.

I test verificano l’assenza delle sei appendici in entrambe le versioni, le silhouette diverse delle nove auto e la fedeltà mobile, pivot e diametri, normali continue dei vetri, zero facce coincidenti/degeneri, campioni scocca/gomma senza penetrazioni e hash diGLB/decal/atlante delle216viste. Il catalogo è un render Blender dei modelli, non una fotografia commerciale. QA browser, benchmark e limiti su dispositivi fisici appartengono alla verifica d’integrazione.

Convalida locale: 11/11 test fleet, geometria e motion, più i nuovi controlli dei ricambi e il test loader. Tutte le 216 viste hanno hash coerenti con GLB, decal e atlante finali e margine minimo di 2 pixel.
