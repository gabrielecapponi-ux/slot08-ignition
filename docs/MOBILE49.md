# Playground 49

La versione continua Racing Detail 48 (`a1a4ba0`) nel gioco principale. La precedente edizione `worlds7/` rimane invariata.

## Giocare

Dalla home scegli una delle otto avventure. Sala giochi, paddock e galeone sono nuovi; la spiaggia attraversa un tubo asciutto sotto il livello del mare. Nel giardino e nel paddock i rami monocorsia si separano e si ricongiungono; altri tratti adatti stringono da quattro a due guide. Questi passaggi cambiano strada, contatti e lettura del traffico, oltre all’aspetto.

Tre uscite serie fanno richiedere i box. La macchina raggiunge una guida laterale, aspetta il proprio spazio e si ferma cinque secondi per riparare. Gli avversari seguono lo stesso procedimento. Se il danno arriva vicino al traguardo, la riparazione va completata prima del risultato. La pausa congela il timer. [Regole e prove](PITS49.md).

## Garage e audio

Le nove carrozzerie e i dieci kit aero non hanno più le appendici laterali segnalate. Il nuovo kit meccanico distingue sette famiglie per ciascuna delle sei categorie: le evoluzioni mantengono compatibili i 31 stati precedenti. Sono presenti 246 stati/varianti originali e 246 immagini distinte. [Asset](FLEET49.md) · [Ricambi](PARTS49.md).

La schermata Meccanica mostra il pezzo montato e il successivo, l’incremento relativo effettivo, l’utilità e il prezzo. **Prova gratis** non compra; **Monta** applica l’acquisto. Il riepilogo dell’assetto si espande quando serve. Le dodici miniature delle sei righe vengono disegnate dal modello mentre si scorre.

Il timbro sintetico del rotore, delle spazzole e degli ingranaggi segue ancora velocità e carico. Il bilanciamento abbassa il fischio e filtra gli acuti degli impatti senza togliere il feedback. Le misure Web Audio su input identici verificano assenza di clipping e campioni non validi: sono misure, non una certificazione di ascolto. [Confronto](audio49/measurements.json).

## Distribuzione e verifiche

Vedi [QA](../QA.md) per controlli funzionali, prestazioni misurate e prova dell’HTML offline. I salvataggi non vengono azzerati; i record ricevono un namespace separato per le nuove regole. La copia HTML già scaricata va sostituita con quella della nuova release.

Le prove grafiche utilizzano Chrome e la GPU del computer, con viewport mobile emulato. Non rappresentano Safari su iPhone fisico né uno schermo a 120 Hz. Le scene e le auto sono modelli originali; questo aggiornamento non è una scansione fotografica né una certificazione AAA.
