# Livree e finitura 48

Le livree della flotta 48 sono stampate virtualmente sulle superfici effettive della carrozzeria. Le vecchie targhette spesse e i numeri costruiti con cubetti sono sostituiti da nove numeri di gara, nove identità di squadra originali e scritte degli sponsor richieste per l'aspetto racing. Sono composizioni tipografiche, non scansioni di decal ufficiali.

Il generatore `scripts/art/liveries48.py` produce un atlante WebP lossless di 2048×1024, condiviso fra tutte le vetture. Gli sponsor (Torqua, Frenix, Krono, Lubra 8, Voltare, Corsaro, Motrix, R9 Wheels) sono inventati: dalla 60 nessun marchio reale compare sulle auto. Le scuderie sono inventate; le auto non sono repliche ufficiali di un costruttore. Non sono state recuperate le fotografie citate dall'utente, quindi non viene dichiarata una corrispondenza a quei riferimenti.

`race-livery.js` ritaglia la grafica contro i triangoli verniciati del GLB. Il distacco è 0,10mm lungo la normale interpolata: la grafica segue cofani, portiere e tetti, lasciando liberi vetri e aperture. Numeri e sponsor condividono una sola mesh e un solo materiale per vettura. Le varianti del garage usano lo stesso percorso di proiezione. La gomma ha una stampa tipografica curva che ruota con la ruota; il bordo del cerchio resta libero.

La cache geometrica conserva al massimo quattro varianti per modello, così la visita dell'intero catalogo non accumula tutte le combinazioni in memoria. Le mesh installate possiedono copie indipendenti.

L'atlante viene caricato prima che il modello risulti pronto. Il rasterizzatore di compatibilità campiona realmente colore e alpha della texture, con interpolazione prospettica delle UV e controllo della profondità. La scritta non viene ridotta a una macchia di colore. Il file HTML autonomo include lo stesso atlante.

`export-livery48.mjs` esporta posizioni, normali, UV e colori generati dallo stesso codice, per riprodurli nei render Blender del catalogo e delle viste di gara. Non è una livrea ridisegnata separatamente per le miniature.

I test dedicati verificano il distacco dalla scocca, l'assenza di triangoli sopra un'apertura reale, l'alpha, l'occlusione dietro parti più vicine e le UV prospettiche. La verifica estetica usa anche le immagini del gioco reale.
