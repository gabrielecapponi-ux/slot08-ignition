# Confezionamento offline 50

La versione HTTP continua a richiedere i GLB completi originali, con cache50. Il generatore di `SLOT08.html` comprime invece i nove GLB completi e il fallback GT con gzip9, partendo sempre dai byte raw correnti: non usa un eventuale `.gz` precedente rimasto nella pipeline. Nel modulo incorporato ci sono soltanto i data URI gzip, senza una seconda copia raw.

`VehicleModels` riconosce questi URI e usa `parseCompressedKit`, già basato su DecompressionStream per il kit di pista/officina. Anche i decoder full offline sono serializzati, con yield fra auto; HTTP e selezione mobile mantengono il proprio percorso. La necessità di DecompressionStream era già presente nel file autonomo. Identità del telaio, errore per modello mancante, retry esplicito e distruzione delle richieste pendenti sono conservati.

L’introduzione ora incorpora il video studio50 e la stessa immagine hero sia nell’attributo `src` sia in `poster`: il primo fotogramma non richiede un file esterno.

Misura sui nove full GLB definitivi in `standalone50-size.json`: 19,090,260 byte raw → 10,181,522 byte gzip, −46.67%. Risparmio nella rappresentazione base64 HTML: 11,878,316 byte, escluso il fallback. Non cambia la complessità delle mesh né dimostra un aumento di FPS.

Verifica CPU: cinque test dedicati più12 regressioni garage/exact-loader e due regressioni mobile, 19/19 passati. I test usano il caricatore originale trasformato come nello standalone, decomprimono tutti i nove asset con DecompressionStream e confrontano ogni byte, caricano il telaio corretto con GLTFLoader, simulano l’assenza del telaio8 e il retry, verificano decoder seriali/disposal e i due attributi dell’hero. Nessun browser/GPU, build completo o rigenerazione di SLOT08.html è stato eseguito per questa verifica.


## Pacchetto finale verificato

`npm run build` e `npm run standalone` completati. HTML99.443.249byte; hash in [standalone50.json](standalone50.json). Il collaudo finale Chrome da file, con rete disabilitata, seleziona tutte le nove auto, carica gli otto mondi reali, verifica quattro modalità, migrazione e Archivio: zero richieste HTTP, errori e risorse mancanti. [Rapporto](qa50-offline/report.json). La prova usa la GPU del computer e non certifica Safari su iPhone.
