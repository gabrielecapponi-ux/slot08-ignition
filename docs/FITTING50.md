# Montaggio esterni 50

La nuova flotta usa carrozzerie e ruote di proporzioni diverse. I ricambi conservavano gli attacchi nominali del kit: sul modello Hypercar i passaruota da 33 mm restavano sopra gomme da 20,63–22,33 mm e il punto fisso del cofano, x=75 mm, cadeva sul parabrezza che arriva a x=101,26 mm.

`part-fitting50.js` misura scocca, vetratura e quattro mozzi nel sistema locale del modello. `addCarStyle` applica lo stesso adattamento in gara, officina WebGL e officina software:

- Cerchi e passaruota seguono centro e raggio delle quattro gomme; l'esterno degli archi rimane a 1,5 mm dalla spalla effettiva.
- Il cofano aggiuntivo viene ridimensionato uniformemente nello spazio davanti al vetro. Solo la sottile piastra di appoggio segue la superficie reale, a 0,35 mm; prese e dettagli mantengono le proporzioni. Per le varianti alte la protrusione caratteristica è limitata al 18% dell’altezza della scocca, con limite compreso tra 6 e 13 mm: si riduce uniformemente l’intero pezzo, senza schiacciare i dettagli. Piastre ventilate e NACA non subiscono questo limite.
- Splitter e diffusore seguono rispettivamente muso e coda; la larghezza dello splitter è misurata sul muso e non sui parafanghi posteriori. Il bordo sottile segue il profilo locale della scocca a ciascuna quota laterale con 4 mm di sporgenza; la piastra resta appena sopra il fondo scocca (Hyper8: 2,96–5,11 mm dal piano pista). Canard e dettagli rigidi mantengono la forma. I front_splitter di serie dei prototipi sono sostituiti dal kit, non sovrapposti. Ali, lampade e scarichi usano quota e larghezza della carrozzeria invece di attacchi universali.
- Le pinne posteriori conservano forma e quota: è la punta a terminare 4 mm oltre la coda, mentre il bordo anteriore entra sotto la scocca. Prima il bordo di attacco era già 4 mm oltre la coda, lasciando tutto il pezzo sospeso. Sui due casi segnalati, auto 4 con aero3 e auto 8 con aero5, un raycast conferma il contatto fra il bordo d’attacco e il sottoscocca reale; fronte e passaruota restano invariati.

Selezione automatica, acquisti e coefficienti di gara restano identici. Nessun componente viene eliminato per nascondere il difetto. Non si aggiungono pass GPU o geometrie per frame: il lavoro avviene al montaggio. Il cache delle quote è limitato a 2.048 punti e quello del profilo frontale a 64 sezioni per sorgente immutabile e usa una WeakMap. Solo i buffer deformati di cofano e aero sono privati e vengono distrutti dal normale ciclo di vita dell'auto; i template del catalogo restano condivisi.

## Verifiche

- `tests/part-fitting50.test.js`: 10/10 prove passate, 60 varianti × nove telai, coordinate finite, nessuna perdita di primitive, buffer sorgente intatti, fitting idempotente, raggi degli archi, bordo splitter entro 5 mm dal profilo fisico misurato indipendentemente anche fra i vertici, sostituzione/ripristino degli splitter di serie, appoggio del cofano verificato con raycast indipendente, mozzi e trasformazioni locali, scelta automatica e distruzione dei buffer una sola volta. Il controllo posteriore verifica la sporgenza e l’attacco interno sui 90 kit aero e il contatto geometrico dei due casi segnalati.
- Verifica finale effettuata sui nove GLB promossi in `assets/`; durante la preparazione era disponibile anche l’override `FLEET_FITTING_DIR=/tmp/slot08-fleet50-final:/tmp/slot08-fleet50-prototypes`.
- Revisione indipendente CPU di trasformazioni, cache e lifecycle: nessun difetto concreto individuato.
- Regressioni assembly48, car-motion, livery48 e orientamento livrea: 18/18 passate.

La copertura geometrica non equivale a una verifica manuale di ogni combinazione estetica. Pezzi estremi, come scarichi laterali e ali a più piani, mantengono intenzionalmente la propria sagoma. La prova visiva rappresentativa è riportata insieme alle catture finali della release.

## Evidenza visiva

Catture nel vero garage WebGL a 390×844, nessun errore JavaScript. Non sono benchmark FPS.

Le catture finali dei modelli distribuiti mostrano [Berlinetta S, auto 4 con tutti i livelli a 7](qa50-garage/berlinetta4-garage.jpg) e [Hypercar 09, auto 8 con tutti i livelli a 11](qa50-garage/hyper8-garage.jpg). Il relativo [rapporto d'identità](qa50-garage/identity-and-initial-layout.json) conferma che ciascuna usa la propria geometria e mantiene lo stesso assetto sulla griglia; è conservata anche la [vista dell'Hypercar in gara](qa50-garage/hyper8-race.jpg). Le immagini precedono la sola correzione conclusiva del layout: il problema di navigazione rilevato nello stesso rapporto e il successivo esito 12/12 sono documentati in [GARAGE50](GARAGE50.md), senza dichiarare passato l'intero primo tentativo.

Rimangono disponibili i passaggi diagnostici precedenti:

- [Hypercar prima del fitting](fitting50/hyper8-before.jpg) e [prima correzione](fitting50/hyper8-after.jpg): stessi ricambi automatici, archi attorno alle gomme e cofano davanti al vetro. Questa coppia precede l'ultima conformazione del bordo splitter e l'attacco delle pinne posteriori; non rappresenta il risultato finale sopra.
- [Gruppo C con Ram Air ridotto](fitting50/groupc-ramair-after.jpg): fixture dichiarata con motore10, hood4 e colore lime predefinito, per mostrare esattamente il ricambio alto. Il setup automatico creato dall'ordine di selezione delle auto può invece scegliere una piastra ventilata.

Le prove numeriche 10/10 e le regressioni mirate sopra non vanno sommate di nuovo al totale della suite generale. Le immagini coprono casi rappresentativi e la verifica manuale non pretende di coprire tutte le 540 combinazioni.
