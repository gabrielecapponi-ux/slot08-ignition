# Slot 08 · versione 42

La versione prosegue il gioco principale 41 (`aba1c8f`). Si conservano campagna, progressi, ricambi e tutte le modifiche a pioggia, acqua, suono e incidenti.

## Garage e interfaccia

La scheda Meccanica o Ricambi mostra subito un modello grande su fondo chiaro. **Vedi auto** torna alla vettura con il componente montato. Le miniature usano le stesse geometrie dei 246 modelli Blender esistenti: il livello selezionato cambia realmente il pezzo. Le auto hanno immagini più grandi e le vetture bloccate restano ispezionabili; anteprima gratuita, acquisto e montaggio restano distinti.

Gara, Garage e Impostazioni hanno etichette sempre leggibili. La home scorre in un solo pannello; meteo, modalità, campagna e sei sfide tecniche restano raggiungibili. In gara velocità, giro, tempo, posizione e minimappa accompagnano i comandi: cambio corsia sopra l'acceleratore. **Dati e camera** mette in pausa e raccoglie mappa estesa, telecamere, avversari e regolazione del gas; richiudendolo riprende soltanto la gara che aveva messo in pausa. Anche tre giocatori sono utilizzabili a 320 px.

Verifica visuale a 320 × 568, 390 × 844, 430 × 932 e 844 × 390, senza overflow orizzontale. In garage i pulsanti principali e le miniature interattive hanno bersagli di almeno 44 px. [Report garage](GARAGE42.md) · [Report UI](MOBILEUI42.md).

## Caricamento e regia

Il percorso reale viene proiettato nel caricamento, insieme a nome, lunghezza, corsie e linea di partenza. La progressione 0–100% segue la preparazione delle risorse. Nei tre secondi del semaforo esistente, una traiettoria morbida porta la camera dalla pista vista dall'alto alla vettura in griglia, senza aggiungere attesa. **Vai alla griglia** salta il movimento senza accelerare o interrompere il conto alla rovescia. Movimento ridotto, pausa e cambio scena interrompono correttamente il sorvolo. Nessun passaggio grafico aggiuntivo. [Regia e test](LAUNCH42.md).

## Obiettivo 4K / 120 fps

**Ultra adattivo** è il nuovo profilo predefinito, applicato una sola volta all'aggiornamento. Le scelte successive in Impostazioni → Grafica vengono conservate. Il limite mobile precedente a 60 fps viene rimosso per i profili a 120. Il renderer misura la frequenza del display durante la preparazione e distingue un calo della GPU dalla reale frequenza dello schermo.

Ultra permette 3840 px sul lato lungo e un massimo di 8,29 milioni di pixel, rispettando la dimensione massima delle texture della GPU. Sul mobile parte con una scala prudente e cresce gradualmente se rimane margine; sotto carico riduce la risoluzione. Il pannello Grafica mostra risoluzione e fps effettivi. Il fallback Canvas2D mantiene un budget separato, riduce davvero il buffer sotto carico e non disegna continuamente la scena nascosta dietro la macro del ricambio.

Misura riproducibile con Chrome, viewport mobile 390 × 844, DPR 3, GPU del computer e display a 60 Hz: Grand Forest Tour, otto auto, giocatore assistito e audio acceso. Dopo 25 secondi di guida, finestra di 10,016 s senza screenshot:

| Misura | Risultato |
| --- | --- |
| Buffer per tutti i 602 campioni | 1774 × 3840 |
| Frequenza effettiva | 60,00 fps |
| Intervallo massimo | 16,8 ms |
| Fotogrammi oltre 50 ms | 0 |
| CPU per render, media / massimo | 2,22 / 4,50 ms |
| Errori JS / richieste fallite | 0 / 0 |

Questi dati non certificano 120 fps su un telefono fisico. I clock a 90/120 Hz sono coperti nei test automatici; risoluzione e frequenza effettive dipendono da dispositivo, display e carico. Il gioco conserva il rendering raster PBR e l'illuminazione HDR esistenti. [Dati integrali](performance42-checks.json) · [Screenshot del campione](performance42-mobile.png).

## Verifiche e distribuzione

Suite generale: 307 test superati in 57 file. Verifiche successive mirate includono 16 controlli su preparazione WebGL e qualità, poi 21 su compatibilità Canvas2D, qualità e miniature; i conteggi si sovrappongono. Sei test dei modelli/officina eseguiti separatamente. La simulazione della campagna non è stata modificata; il lungo attraversamento delle 100 gare resta documentato nella 41.

Verificati home → garage → anteprima → gara, pausa, impostazioni, acquisti persistenti e ripristino del contesto WebGL. Il fallback mostra tutte le sei miniature meccaniche e interrompe il rendering dello sfondo durante la macro. Build statica e HTML autonomo generati; gara offline in movimento senza richieste HTTP. Caricamento concluso al 100% anche con CPU rallentata 4× e risorsa principale ritardata.

[Flussi mobile](mobile42-flows.json) · [Fallback](fallback42-checks.json) · [Offline e caricamento rallentato](offline42-checks.json) · [QA generale](../QA.md).
