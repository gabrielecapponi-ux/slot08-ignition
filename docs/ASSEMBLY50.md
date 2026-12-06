# Assemblaggio: contratti della flotta50

La produzione usa il kit49: i 31 livelli freno sono controller elettrici e conservano i dettagli montati sulle ruote dell'auto. Il caricamento dei componenti di precisione non ripiega sul kit40. Applicare le vecchie pinze meccaniche40 alle ruote professionali50 non rappresentava quindi un percorso del gioco.

`tests/assembly48.test.js` mantiene la regressione delle pinze a U e la verifica delle intersezioni durante la rotazione sui modelli49 immutabili2/7 in `assets/fleet50/legacy-rolling49/`. Non modifica i ricambi storici per adattarli a un utilizzo inesistente.

Il nuovo controllo esercita tutti i 31 controller49 su ciascuno dei nove corpi50. Verifica che il controller non richieda la sostituzione delle pinze, che `fitAssemblyMounts` conservi geometrie e trasformazioni di tutti i componenti originali e che il materiale delle parti statiche non riceva lo shader di rotazione. I buffer dei modelli condivisi restano invariati dopo tutti i livelli. I test su assi, coordinate locali, disposizione delle risorse e idempotenza continuano a usare la nuova vettura0.

I modelli0/1/2/5/7 espongono una mesh separata `GT_brake_caliper`; i modelli3/4/6/8 non espongono una mesh con quel nome. Il test protegge l'intero modello originale, senza affermare che tutti e nove abbiano una pinza separata.

`tests/fleet-seats50.test.js` verifica anche il percorso `VehicleModels.read` → `Scene3D.modelFor` sui nove GLB reali: riconoscimento degli interni, nessun sedile o cintura generici sovrapposti quando il kit è assente, colore sedili su materiali privati e template condiviso immutato. Con il kit49 normalmente disponibile, `installHardware` termina già prima della generazione degli interni di emergenza.

Verifica mirata: 9/9 test assemblaggio e test sedili su tutte le nove auto superati. Sono controlli CPU su geometria e stato del renderer; le immagini e le prestazioni vengono verificate separatamente.
