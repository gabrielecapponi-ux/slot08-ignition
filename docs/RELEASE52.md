# SLOT08 52 — Pilot Lab e Racing Detail

La52 conserva la partita51 e aggiunge nuovi oggetti, sfide di guida e modi per ottenere ricambi.

- **Pilot Lab:** tre minigiochi nella home, Scatto al verde, Frena sul bersaglio e Dodici scambi. Il primo bronzo sblocca Cerchi Multirazza, Gomme Endurance o AlettoneGT3 per tutte le auto; nuove medaglie pagano crediti una volta sola. Il risultato apre il pezzo nel garage, pronto da montare gratuitamente. [Regole](MINIGAMES52.md).
- **24 nuove famiglie di oggetti Blender** nei mondi: triciclo, zaino, strumenti da disegno, gioco basket, torre bagnino, attrezzature da giardino e da box, capsula spaziale, tartaruga, argano e altre scenografie specifiche. Cerchi, dischi e lenti delle nove auto rifiniti; micrograna della vernice filtrata per evitare scintillio a distanza. [Asset, fonti e budget](DETAILS52.md).
- **Chicane S con dieci ritmi differenti** nelle80piste, con raccordi effettivi nei restringimenti e nei rami monocorsia. Rivali migliorati nella frenata e nella scelta degli scambi. Nuovi rimbalzi e carichi sospesi, con sostegni visibili, preavviso e collisioni anche per gli avversari. [Piste e misureAI](PLAY52.md).
- **Pausa corretta:** acceleratore, pressione prolungata e barra spaziatrice sul pulsante Pausa non riavviano più la gara. Ripresa esplicita, gas rilasciato, dialoghi e cambio scheda gestiti. [Controlli](CONTROLS52.md).
- **Fullscreen mobile:** altezza adattata alle barre del browser e alle aree sicure; API nativa quando disponibile e indicazioni per la schermata Home quando il browser non la offre. Il profilo Ultra continua a puntare a4K/120fps adattandosi al dispositivo: non è una garanzia per ogni telefono.

Corretto anche un interblocco della coda ai box emerso con il nuovo traffico. I box restano di **5secondi totali**, ingresso e uscita inclusi, uguali per giocatore eAI.

Le prove automatiche e browser sono documentate in [QA](../QA.md). I minigiochi e le scene diagnostiche sono verificati anche con input automatizzati dichiarati; questi controlli non certificano la difficoltà percepita da un giocatore o il fotorealismo. Il gioco usa rendering raster e fisica arcade.

Per aggiornare una copia autonoma già scaricata, sostituire il file HTML con quello della release52. I salvataggi rimangono locali al browser. Chi proviene da una versione precedente alla51 applica ancora la ripartenza51 con backup preventivo; chi gioca già alla51 mantiene i propri progressi.
