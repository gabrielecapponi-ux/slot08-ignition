# Ricambi49: architetture riconoscibili e fiancate pulite

Il problema osservato non era l’assenza di mesh: il kit40 aveva246 gruppi, ma molte differenze fra livelli consistevano in piccoli fori, alette o denti e non erano comprensibili a dimensioni di una miniatura. I freni includevano inoltre quattro pinze lontane dalla scheda, una rappresentazione poco coerente con la frenatura elettrica delle slotcar.

La49 conserva i186 stati meccanici (6categorie×31livelli) e60 ricambi esterni. Le famiglie sono ora silhouette e costruzioni diverse: base, livelli1–5,6–10,11–15,16–20,21–25 e26–30. I cinque stadi dentro ciascuna famiglia restano rifiniture della stessa architettura; non vengono spacciati per cinque motori completamente differenti. Livelli, prezzi, bonus e salvataggi non sono modificati dal generatore.

`assets/workshop49/families.json` fornisce nomi, anatomia e descrizioni collegate alle formule effettive di `src/game/setup.js`, per il garage. Non contiene nuovi valori prestazionali inventati.

| Sistema | Famiglie da base a26–30 | Effetto già implementato |
|---|---|---|
|Motore|13D chiuso,13D finestrato,Long-can,Flat-can,Armatura aperta,Can alettato,Brushless compatto|Spinta e velocità massima|
|Tenuta|Barra singola,Barra con staffa,Doppia barra,Coppia di dischi,Magnete aU,Array a quattro poli,Ponte multipolare|Forza di tenuta|
|Freno|Ponticello freno,Modulo resistivo,Scheda MOSFET,Doppio dissipatore,Modulo con condensatore,Scheda a ponte,Controller endurance|Freno motore al rilascio|
|Contatti|Pattini base,Guida compatta,Guida profonda,Trecce larghe,Doppio contatto,Guida a molla,Cartuccia endurance|Spinta tramite contatto elettrico|
|Trasmissione|Corona piena,Corona in ottone,Corona a tre razze,Corona alleggerita,Corona con mozzo metallico,Corona a sei razze,Corona a doppia flangia|Velocità massima|
|Fondo|Fondo piatto,Doppio canale,Quattro canali,Tunnel Venturi,Canali divergenti,Fondo a gradino,Estrattore a due stadi|Resistenza aerodinamica minore|

I motori hanno aperture vere nella cassa e avvolgimenti visibili, albero, bronzina, portaspazzole e terminali. Le forme short/long/flat sono informate dal [catalogo ricambi ufficiale Slot.it](https://slot.it/wp-content/uploads/2024/12/SLOT.IT-SPAREPARTS-2025-web-ok-1.pdf), senza incorporarne fotografie o mesh. Le unità sono design originali del gioco, non riproduzioni certificate di prodotti. Il controller di frenatura rappresenta il sistema elettrico del gioco: non aggiunge una simulazione elettronica né freni idraulici alle ruote.

Le guide comprendono lama, perno e trecce incrociate; le corone hanno denti tangenziali e veri spazi aperti fra le razze; i fondi distinguono canali rettilinei, divergenti, tunnel e doppio stadio. Rame, alluminio, polimeri, circuito e ceramica hanno materiali separati. Le superfici conservano un budget mobile e non dipendono da texture di etichette per distinguersi.

Le appendici laterali che tagliavano le livree delle auto erano `GT_quarter_intake`, `GT_quarter_scoop`, `GT_intake_blade`, le diagonali e barre `GT_side_skirt`, `GT_side_skirt_touring` e `GT_venturi_blade`. Il generatore49 le elimina da tutte le nove scocche. Sono tolte anche le minigonne lunghe dei dieci kit aero, così la selezione automatica non le rimonta. Le livree rimangono proiettate sulla superficie verniciata originale; passo, carreggiata e attacchi ruota restano invariati.

Le fonti40/48 restano conservate. Nuovi generatori: `blender/workshop49.py`, `workshop49_preview.py` e `fleet49.py`. Nomi di montaggio `MECH_*` e `PART_*` invariati; extra `workshop40=true` mantenuto per compatibilità e `workshopRevision=49` aggiunto. Il controllo finale comprende reimportGLB, limiti geometrici, assenza di buffer condivisi eliminati e differenze reali in pixel e silhouette delle42 famiglie. Le immagini del catalogo sono render dei modelli, non foto di parti commerciali.

## Consegne e verifica finale

La tavola [delle 42 famiglie](../assets/workshop49/families.webp) mostra i modelli effettivi con etichette; non usa icone sostitutive. Il [catalogo estetico](../assets/workshop49/catalogue.webp) conserva il layout di 11 colonne e 7 righe richiesto dal garage. I sei atlanti in `assets/garage49/` contengono esattamente tutti i 186 livelli per il fallback, con hash della stessa sorgente.

Il kit finale contiene 246 gruppi, occupa **1.333.488 byte gzip** e ha **7.855.656 byte di buffer geometrici** (7,49 MiB), sotto i limiti concordati di 2,5 MB e 10 MiB. I fili delle trecce sono continui e solidi: eliminare le superfici interne inutili dei conduttori ha ridotto anche la memoria. I materiali e i gruppi di montaggio non cambiano nome. `workshop40=true` preserva la compatibilità; `workshopRevision=49` identifica i modelli nuovi. Il master è `assets/workshop49/workshop49.blend`.

Il catalogo WebP occupa 153.286 byte, la tavola delle famiglie 154.088 byte e i sei atlanti di emergenza 165.112 byte complessivi. I tre loader sono stati rigenerati dalle scocche e dai ricambi correnti: 145.014 byte totali. Le fonti precedenti rimangono nel repository.

`tests/workshop49.test.js` supera 4 verifiche: contratti e budget di tutti i gruppi; differenza in pixel e silhouette nei 36 passaggi fra famiglie adiacenti; controller elettrico senza pinze fittizie con fitting idempotente; assenza delle barre laterali su tutti i 10 kit aero. Le differenze misurate nel vero `benchView` sono almeno **9,32% nella silhouette** e **21,21% nei pixel**, non soltanto un hash diverso. Le sei verifiche legacy di `assembly48.test.js` restano intatte sul kit40, compresi clearance, rotazione e proprietà delle risorse delle pinze cosmetiche storiche.

[Il report CPU completo](parts49-render-report.json) verifica **246 immagini uniche su 246**, nessuna immagine vuota o tagliata e nessun buffer condiviso eliminato. In questa esecuzione locale: mediana 4,712 ms e p95 8,792 ms a 256×192. Sono tempi di costruzione di anteprime ferme su questo computer, non FPS della gara o prestazioni misurate su un iPhone. La cache del garage e il rendering della gara rimangono responsabilità dell’integrazione esistente.

Complessivamente sono passati 22 test mirati distinti: 11 fleet/geometria/motion, 4 kit49, 6 mount legacy e 1 loader. Tutti gli export sono stati reimportati in Blender; il report e i manifest contengono gli hash finali. Non è stato necessario modificare `assembly48.js`: l’adattatore ignora correttamente un controller senza materiale `caliper`, mantenendo sicuro il percorso storico con pinze.
