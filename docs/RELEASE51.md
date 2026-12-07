# SLOT 08 — Nuovi mondi 51

La versione 51 riparte dalla **Cameretta Turbo** con una carriera di **80 piste in 8 mondi** e nuove scelte di guida già dalla prima gara.

**Ripartenza completa:** al primo avvio vengono azzerati progressi, crediti, auto e potenziamenti, come richiesto. Prima del reset il vecchio profilo viene conservato nel browser nella chiave `slot08.before-restart51`. Il reset avviene una sola volta; se il salvataggio fallisce, il gioco propone Riprova. Restano necessari **18 stelle e almeno 6 piste con 2 stelle** per accedere al mondo successivo. I 100 circuiti classici sono ancora nell’Archivio. [Backup e regole](RESTART51.md).

- **Otto ambienti popolati:** arredi e giochi, cabinati, orto e pergola, attrezzature da spiaggia, officina, rover, coralli e carichi del galeone. I nuovi oggetti Blender sono presenti nelle scene di gara; la cameretta ha pareti, soffitto e finestra reali. [Ambienti](WORLDS51.md).
- **Garage rifatto:** pagine Le tue auto, Ricambi e Personalizza; anteprima gratuita, effetto e prezzo leggibili. **48 componenti Blender: 42 modelli meccanici, serie compresa, più 6 mescole.** Ogni sistema meccanico ha sei acquisti riconoscibili, ai livelli 5/10/15/20/25/30. I pezzi inferiori già posseduti si rimontano gratuitamente. Le gomme cambiano battistrada, aderenza e rotolamento. [Officina](GARAGE51.md).
- **Piste e incidenti:** restringimenti a due corsie e in monocorsia, bivi, 28 salti balistici e 14 avvitamenti. Palloni e altri ostacoli coerenti con il mondo arrivano con preavviso. Urti fisici possono provocare capottamenti e scintille da contatto; la richiesta di scambio resta prenotata durante il volo. [Guida e verifiche](PLAY51.md).
- **Camera e comandi:** Drone arretrato con più pista davanti e vettura centrale; ruote e deriva seguono il piano delle guide. Dati permanenti nella fascia inferiore, cambio corsia sopra l’acceleratore e controlli locali indipendenti. [Camera e HUD](CAMERA51.md).
- **Box mantenuti:** dopo tre uscite serie, cinque secondi **totali dall’ingresso all’uscita**, uguali per giocatore e AI. La coda attende prima dell’ingresso; pausa e caricamento congelano il timer. [Regole dei box](PITS50.md).
- **Presentazione nuova:** apertura di menu prodotta in After Effects da una scena Blender; materiali della cameretta generati con Higgsfield. Le sorgenti e la provenienza sono documentate. [Produzione](PIPELINE51.md).

Le verifiche comprendono la suite automatica, gare assistite sui circuiti della carriera, controlli delle geometrie e prove Chrome su garage, camera, salto, restringimento e collisione del pallone con audio attivo. Gli scenari diagnostici preparati sono dichiarati nei report. Il rendering resta adattivo al dispositivo: queste prove non certificano prestazioni 4K/120 fps su ogni telefono. [QA generale](../QA.md).

Il salvataggio resta locale al browser. Per aggiornare una copia autonoma già scaricata occorre sostituire il file HTML con quello della nuova release.
