# Slot 08 · Pioggia e suoni delle miniature 41

Release del 3 dicembre 2026, proseguimento della versione principale 40 (`25579c5`). Auto, acquisti, crediti e campagna conservati. I record cronometrati hanno una nuova revisione perché l'aderenza sul bagnato ora evolve durante la gara.

## Temporale e gallerie

Due cause producevano il cambio improvviso verso il bel tempo: il tetto veniva nascosto quando il giocatore entrava nel tunnel e un filtro meteo sullo schermo passava da pioggia ad asciutto. La vista di guida mantiene ora il tetto. Pioggia, nuvole, sfondo ed esposizione restano nello stesso stato ai due lati del portale; la geometria della galleria occlude le precipitazioni. Le viste panoramiche possono ancora rimuovere i tetti per leggere il percorso.

Una copertura nuvolosa nel mondo sostituisce le particelle sovrapposte allo schermo in 3D. Una sola piccola texture procedurale, senza nuovi download o riflessioni ricalcolate a ogni fotogramma. Sotto il tetto si attenua la luce sulle superfici e sulle vetture, senza cambiare l'esposizione dell'esterno. Una vettura incidentata che vola oltre il portale, fuori dalle pareti o sopra la volta torna alla luce esterna in base alla sua posizione effettiva. Anche la galleria costiera usa pareti in cemento con giunti e variazioni minerali. In 2D la tinta meteo rimane stabile; le particelle in primo piano si fermano sotto copertura.

| Prima: tetto nascosto avvicinandosi | Dopo: copertura e temporale coerenti |
| --- | --- |
| ![Avvicinamento predisposto, prima della correzione](rain41-before.png) | ![Stessa posa predisposta, dopo la correzione](rain41-after.png) |

Le immagini del confronto sono pose diagnostiche predisposte, non campioni di prestazioni. La scritta VIA e la velocità ferma dipendono dal loop di simulazione fermato durante questa verifica.

## Acqua, suono ed effetti

La pioggia alimenta celle di superficie che scambiano acqua secondo quota e sopraelevazione. L'acqua si raccoglie nelle conche e sul lato basso delle curve, con drenaggio e tracimazione; tetti e ponti la intercettano. Film, pozzanghere, aderenza, rumore di rotolamento e spray delle gomme leggono lo stesso stato. Foglie bagnate più scure e aderenti, ghiaccio fratturato con bordi sottili. [Modello, immagini isolate e limiti](WATER41.md).

Il timbro delle vetture deriva da rotore elettrico, commutazione, pignone, spazzole e guida. Segue velocità, carico e ricambi; al rilascio si sente il trascinamento degli ingranaggi. In galleria resta udibile la pioggia esterna attenuata e filtrata, con una breve riflessione del motore. Plastica, gomma, binario e terreno hanno transienti distinti. [Confronto ascoltabile e misure](AUDIO41.md).

Derapata e perdita di aderenza producono piccoli sbuffi, tracce, gocce e residui. La botta, la polvere e i frammenti partono al contatto fisico, dopo la fase di volo. Le scintille richiedono il sottoscocca contro una superficie dura. I suoni vecchi non ripartono dopo pausa o disattivazione audio. [Effetti e budget](CINEMATIC41.md).

## Verifica integrata

Chrome con GPU del computer, schermo mobile emulato 390×844, profilo Fotografica, risoluzione adattiva, otto auto, guida assistita, imprevisti e audio accesi. Dopo 20 secondi di guida, il campione cronometrato di 10 secondi misura **60,00 fps**, intervallo massimo **16,8 ms**, nessun intervallo oltre 50 ms; CPU del rendering media **1,93 ms**. Non è una misura su un telefono fisico.

Dopo 40 secondi la profondità massima del campione arriva a 4,44 mm; la pista dentro la galleria resta asciutta. Pausa: acqua e tempo fermi, motori silenziosi. Una caduta provocata dopo la guida produce il click di sgancio durante il volo e l'urto al contatto, circa 731 ms dopo; è una prova predisposta della fisica reale. Il temporale resta attivo nelle tre pose davanti, dentro e oltre il portale, con esposizione 1,14 e intensità dello sfondo 0,74 costanti. Zero errori JavaScript, shader o richieste fallite. [Dati integrali](rain41-checks.json).

Nel gioco completo il numero di programmi WebGL varia 80→81→80 durante gli imprevisti dinamici: non si dichiara assenza totale di varianti compilate durante una gara. Gli effetti isolati e l'accumulo non introducono nuove compilazioni al loro primo utilizzo; i pool hanno dimensioni limitate. Il picco CPU del campione è 17,3 ms.

Home, garage, cambio auto, gara, pausa, Ultra, caricamento 0–100% e ripristino del contesto WebGL passano senza errori. Dopo una guida sul bagnato con 64 gocce attive, l'officina nasconde spray, nuvole e pista. Anche il recupero dei riflessi nei biomi senza HDR fotografico ricrea la cubemap dopo una sospensione WebGL; [prova dedicata](restore41-checks.json). Il cambio corsia rimane sopra l'acceleratore. [Flussi mobile](mobile41-flows.json) · [Ingresso in officina dal bagnato](garage41-checks.json).

Le verifiche automatizzate coprono **303 controlli**, mediante suite generale e regressioni mirate finali. Le 100 gare della campagna sono state attraversate per tre giri nella prova automatica assistita, compresi i nuovi circuiti tecnici e il nuovo modello di pioggia. La verifica della fisica non garantisce il piazzamento di un giocatore umano.

![Gara effettiva sotto la pioggia, mobile emulato](rain41-mobile.png)

![Interno della galleria, posa diagnostica](rain41-tunnel.png)

La build statica e il file autonomo `SLOT08.html` (85.285.960 byte) sono stati generati. Il file offline avvia una gara in movimento senza richieste HTTP. Il caricamento mobile orizzontale conclude anche con CPU rallentata 4× e risorsa principale ritardata. [Verifica offline e caricamento rallentato](offline41-checks.json).

## Portata della simulazione

Il deflusso è un modello di superficie a 20 Hz, con pioggia accelerata per gare brevi e profondità massima di 6 mm. Il suono è una sintesi originale orientata alla meccanica delle miniature, verificata mediante render PCM e analisi; non è una registrazione calibrata di una slot reale. Il motore grafico resta raster PBR con illuminazione HDR e panorami fotografici, senza ray tracing. Le sei piste tecniche, l'officina Blender e la progressione della [versione 40](MOBILE40.md) rimangono disponibili.
