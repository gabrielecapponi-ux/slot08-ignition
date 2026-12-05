# Slot 08 — Racing Detail 48

La 48 continua la 47 (`afb1dd6`) nel gioco principale. La revisione riguarda i modelli delle auto e la loro presentazione nel garage e in gara.

Le nove carrozzerie Blender hanno ruote più proporzionate, passaruota liberi, razze smussate, fari e ali ripuliti dai doppioni. Le pinze avvolgono il disco e rimangono ferme mentre ruota il cerchio; assi e componenti seguono i mozzi più bassi. Nessun coefficiente della fisica viene modificato da queste correzioni di montaggio. [Geometrie e budget](FLEET48.md) · [Montaggio e prove](ASSEMBLY48.md).

Numeri di gara, identità di squadra e scritte degli sponsor sono proiettati sui triangoli della carrozzeria, con una sola texture condivisa. La gomma ha una stampa curva che ruota con la ruota. La vista aperta dell’abitacolo rimuove anche i numeri e le strisce del tetto, evitando adesivi sospesi. Le trasparenze del renderer di compatibilità non applicano due volte l’opacità sulle diagonali delle superfici. [Livree](LIVERIES48.md).

Il garage corregge la vista laterale mobile che finiva dietro una parete. I passaggi fra viste percorrono un arco attorno all’auto; l’ispezione inferiore ritira il sollevatore. La sola anteprima di una vettura conserva l’auto attiva: il pulsante **Usa in gara** conferma la selezione. Ogni anteprima usa il proprio allestimento salvato oppure il colore di fabbrica; guardare una vettura bloccata non spende crediti e non modifica il salvataggio. [Camera e interfaccia](GARAGE48.md).

Le miniature, le 216 viste precalcolate della flotta e le tre scene di caricamento vengono rigenerate dai nuovi asset. L’HTML autonomo include la stessa flotta, lo stesso atlante e le nuove anteprime: per aggiornare una copia già scaricata occorre sostituire il vecchio `SLOT08.html`.

I modelli sono originali e non sono scansioni delle fotografie citate dall’utente, che non risultano disponibili fra gli allegati o nei file del progetto. Le immagini del catalogo sono render Blender. AAA resta un obiettivo qualitativo, non una certificazione di fotorealismo; le prestazioni misurate e i limiti delle prove sul telefono sono riportati in [QA.md](../QA.md).
