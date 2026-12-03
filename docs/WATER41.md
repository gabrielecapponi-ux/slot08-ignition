# Acqua e superfici v41

La pioggia alimenta un piccolo modello deterministico di deflusso, con **massimo 384 celle distribuite sulle corsie**. La quota effettiva del tracciato e la sopraelevazione determinano dove scorre l'acqua: verso le conche e il lato basso delle curve. Drenaggio e tracimazione limitano l'accumulo a **6 mm**.

Il modello avanza a **20 Hz** dal tempo della simulazione; non dipende dai fotogrammi renderizzati. Parte con pista asciutta, cresce durante conto alla rovescia e gara, si ferma in pausa e riparte da zero con una nuova sessione. Viene creato solo per il meteo piovoso. L'aderenza meteorica varia progressivamente, con minimo **0,68**; gli altri imprevisti mantengono separati i propri effetti. Lo spray delle gomme legge la stessa acqua presente sulla corsia.

I tetti, i ponti sovrapposti, le zone invertite e i vuoti dei salti intercettano la precipitazione. Pioggia visibile e accumulo usano la stessa maschera; le bocche dei tunnel non spengono globalmente il temporale. L'acqua viene disegnata sulla superficie reale della strada, con geometria curva preparata al caricamento.

## Rendering e materiali

Tutte le celle condividono **un solo mesh e un solo passaggio di disegno**, con riflessi HDR e increspature. I buffer sono preallocati; cambiano soltanto profondità e bagnato quando avanza la simulazione. La preparazione dei programmi avviene prima della gara. Il cambio pista libera geometria e materiale.

Le foglie hanno curvature variabili e seguono il profilo locale della strada; bagnate diventano più scure, più lucide e meno sollevate. Il ghiaccio mantiene placche traslucide fratturate e riceve bordi di spessore millimetrico nello stesso mesh, distinguendosi dalla neve bianca. Nessuna nuova texture esterna o animazione casuale viene creata durante la gara.

## Verifiche e limiti

**26 test mirati superati** in `rain-water`, `surface-rendering`, `course-conditions`, `inspection-weather` ed `expedition`: conservazione del volume, deflusso per quota e corsia, identico risultato a 30/45/60/120 aggiornamenti al secondo, pausa, drenaggio, coperture, aderenza, risorse e contatto delle geometrie. Confermato il percorso Rookie con auto di serie al 65% sui quindici circuiti senza uscite. Il ciclo pausa/conto alla rovescia/reset della sessione è verificato anche in `tunnels41`.

La prova WebGL isolata non ha prodotto errori né nuovi programmi passando dall'asciutto all'accumulo. Nel campione: 100 celle, 2000 vertici, un passaggio per l'acqua; dopo 15 secondi la corsia bassa raggiunge 6 mm e quella alta circa 0,025 mm.

È un modello di superficie semplificato, **non una simulazione fluidodinamica**. La precipitazione è accelerata per la durata di una gara (0,085 mm/s); le celle rappresentano aree nominalmente uguali. Non simula onde volumetriche, rifrazione attraverso la profondità o acqua che attraversa i tunnel. Il limite di 6 mm evita crescita illimitata e il materiale segue il fondo stradale. Le seguenti immagini sono **diagnostiche isolate con HDR**, non schermate del gameplay completo né misure delle prestazioni mobili:

| Inizio asciutto | Accumulo sulla corsia bassa, 15 s |
| --- | --- |
| ![Superficie iniziale, prova isolata](water41-dry.png) | ![Accumulo nella corsia bassa, prova isolata](water41-low-lane.png) |
