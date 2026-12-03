# Slot 08 · Giri della morte e camera 40

## Diagnosi

Il rallentamento aveva due cause distinte dalla frequenza dei fotogrammi. La versione 39 applicava un rallenty automatico all'evento `stunt`: per una parte dei successivi 0,74 secondi la simulazione avanzava al 44% del tempo reale. Inoltre la camera passava a una vista lontana del centro del loop, arrivando a 10,03 m dalla vettura a Masone e 11,48 m a Riviera. Nel doppio giro cambiava anche il centro scelto fra il primo e il secondo anello.

Nel campione precedente i due circuiti erano già a circa 60 fps. Il tempo reale della porzione curva era 3,48 s a Masone e 6,98 s a Riviera, contro rispettivamente 3,13 e 6,63 secondi di simulazione. La differenza di circa 0,35 s viene dal rallenty; il forte allontanamento della camera amplificava la sensazione di perdere velocità. [Campione precedente e fotogrammi selezionati](loops40-before.json).

## Correzione

Il passaggio nel loop non attiva più il rallenty; gli incidenti conservano il loro effetto. La camera segue la posizione effettiva della carrozzeria durante tutto il giro, con un braccio laterale vicino e una transizione progressiva nei 2,2 m prima dell'ingresso e nei 2 m dopo l'uscita. Il doppio giro mantiene lo stesso asse, senza cambio improvviso fra i due anelli. La componente verticale e arretrata del braccio segue l'inclinazione del binario: alla sommità la camera resta sotto il deck, dal lato dell'auto capovolta, mantenendo l'orizzonte diritto.

Il centro della carrozzeria resta al centro dell'inquadratura; la traslazione segue il modello interpolato e lo smorzamento riguarda soltanto il movimento relativo della camera. Anche i tunnel usano una zona di raccordo più lunga, condivisa dalle viste inseguimento, drone e laterale, senza le precedenti commutazioni istantanee di drone e laterale.

Le modalità scelte esplicitamente **Panoramica** e **Dall'alto** inquadrano invece tutto il circuito, compresi i dislivelli. Un controllo sulla nuova pista 36 ha rilevato che il puntamento automatico sul pilota spostava la vista fuori dal tracciato, mentre la nebbia della pioggia arrivava a opacità completa prima della superficie. Il nuovo fit usa il volume del circuito e sposta le distanze della nebbia con la quota effettiva della camera. Il raccordo mantiene l'auto in vista mentre la camera sale; le viste vicine conservano la normale nebbia meteorologica e la centratura sul pilota. Il passaggio Pausa → Visuale → Riprendi è verificato nel browser per entrambe le panoramiche, senza errori.

| Misura browser, stesso gas e assetto | Masone prima → dopo | Riviera prima → dopo |
| --- | ---: | ---: |
| Distanza massima camera–carrozzeria nel loop | 10,03 → 2,60 m | 11,48 → 2,82 m |
| Tempo reale della porzione curva | 3,48 → 3,13 s | 6,98 → 6,63 s |
| Fotogrammi con rallenty | 45 → 0 | 45 → 0 |
| Frequenza media render | 60,00 → 60,02 fps | 60,00 → 60,00 fps |
| Intervallo massimo fra fotogrammi | 18,8 → 18,9 ms | 19,7 → 17,8 ms |

Nel campione finale nessun errore JavaScript e nessuna uscita di pista. Il costo CPU massimo della chiamata render, inclusa la piccola strumentazione, è 6,1 ms a Masone e 4,2 ms a Riviera. Il centro effettivo del modello rimane a meno di `7e-15` unità NDC dal centro dello schermo. Il tempo reale e quello simulato coincidono entro il campionamento del fotogramma, senza aumentare la velocità fisica. [Campione finale e fotogrammi selezionati](loops40-final.json).

## Fisica conservata

Non sono stati aumentati motore o aderenza, né ridotte gravità o resistenza dei loop. Con auto Club senza potenziamenti e gas al 100%, il modello fisico mantiene almeno 3,11 m/s nel singolo e 3,06 m/s nel doppio, accelerando in discesa. I valori sono campionati a 10 Hz da una simulazione a 120 Hz, con ingresso preparato 2 m prima del loop a 3 m/s. Nessuna uscita di pista e nessuno slittamento nei campioni.

| Configurazione | Gas | Masone: secondi nel modulo | Riviera: secondi nel modulo |
| --- | ---: | ---: | ---: |
| Club standard | 100% | 3,20 | 6,69 |
| Club standard | 75% | 5,23 | 11,43 |
| Motore, spazzole e rapporti livello 10 | 100% | 2,30 | 4,88 |

La perdita di velocità a gas parziale rimane quindi una conseguenza della salita, della potenza e del freno motore. I potenziamenti conservano un effetto misurabile. Separatamente, acqua, olio e ghiaccio riducono l'aderenza senza ricevere anche la resistenza da detriti solidi; graniglia e foglie mantengono quella resistenza. [Misure fisiche con campioni temporali](loops40-physics.json).

## Verifiche e riproduzione

I test mirati coprono entrambi i loop a 30, 60 e 120 Hz, schermo verticale e orizzontale, centratura del corpo effettivo, distanza della camera, continuità del braccio, posizione sotto il deck alla sommità e passaggi nei tunnel. Il fit panoramico copre tutte le corsie delle nuove piste 26, 36 e 68 in tre proporzioni dello schermo, mantenendo visibile il circuito anche nella pioggia. Insieme ai controlli esistenti di officina, incidenti e recupero passano 15 test.

```sh
node --test tests/loops40.test.js tests/showroom.test.js
node scripts/qa-loop-physics40.mjs
npm run dev
SLOT08_URL=http://127.0.0.1:4173/ node scripts/qa-loops40.mjs current
```

Il probe browser richiede un'installazione di Playwright già disponibile; `PLAYWRIGHT_MODULE` può indicare il suo `index.js` senza aggiungere dipendenze al progetto. `QA_RAW_OUTPUT` salva tutti i fotogrammi; `QA_SCREENSHOTS` indica una cartella per le immagini. Le immagini alla sommità sono pose diagnostiche predisposte dopo il campione cronometrato, in entrambe le orientazioni; non sono fotogrammi del passaggio cronometrato. `QA_BASE_REF=1c0fc20` sostituisce soltanto `main.js` e `camera/rig.js` con le versioni precedenti per riprodurre il confronto della regia.

Le prove browser usano Chrome headless, GPU Apple M3 Pro, viewport mobile 390×844, DPR 3, profilo Fotografica, gas al 100%, audio e imprevisti spenti per isolare il giro. Non sono misure di un telefono fisico. Gli altri moduli della scena provengono dallo sviluppo incrementale condiviso: il confronto verifica rallenty, centratura e distanza, senza attribuire a queste modifiche un aumento generale delle prestazioni grafiche.
