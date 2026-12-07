# Guida e circuiti 51

La prima pista ora include un salto reale e un bivio; le prime dieci alternano esse, chicane, imbuti, paraboliche e avvitamenti. Le identità degli 80 circuiti restano stabili. I valori sono parametri arcade, non misure di automobili reali.

## Meccaniche effettive

- **24 circuiti 4→1**, con una sola coppia di conduttori nel tratto stretto; **40 bivi** su rami separati e **16 imbuti 4→2**. La corsia logica conserva identità e distanza: nessun avanzamento gratuito al ricongiungimento. L'AI anticipa la coda usando soltanto freno/gas normali.
- **28 salti**: rampa e vuoto fisico. Il primo è di **0,32 m**, accessibile anche al gas costante del 63%; seguono **0,95 / 1,25 / 1,55 m**. La rampa iniziale alta 0,30 m diventa 0,55 / 0,72 / 1,10 m. Il volo usa gravità e velocità al distacco; acceleratore e aderenza non creano forza in aria. La raccolta si allarga del 30% e rientra in 5 m. Un salto corto recupera prima della rampa. La richiesta di cambio corsia resta in coda fino a uno scambio reale dopo l'atterraggio.
- **14 avvitamenti** compiono un giro completo in 14 m, con quota centrale di 1,15 m e raccordi a derivata nulla. I 10 tracciati lunari conservano i loop verticali esistenti. Posa, metrica e inclinazione seguono la stessa guida; scambi, box e gallerie sono esclusi dalle zone di stunt.
- Un solo oggetto mobile alla volta: pallone in cameretta/giardino/spiaggia, biglia nell'arcade, gomma nel paddock, contenitore negli ambienti tecnici, botte sul galeone. Il primo tentativo avviene dopo 4–7 s; preavviso **1,5 s**, attraversamento 1,9–2,4 s, intervallo successivo 10–18 s. La ricerca scarta auto vicine, salti, curve strette, gallerie, box e bivi. Frenare o attendere l'attraversamento evita il contatto. Un urto devia l'oggetto e impedisce ulteriori colpi nella stessa traversata.
- Collisione continua fra traiettorie: un oggetto veloce non attraversa la vettura fra due tick; le quote separano i ponti. Lo stesso impulso vale per umano e AI. Un urto forte conserva il bilancio traslazionale del contatto e trasferisce parte dell'energia dissipata a una breve componente verticale. Il test di tamponamento a 4 contro 0,5 m/s mantiene energia finale inferiore a quella iniziale, supera π radianti di roll e genera scintille solo dal fondo sull'asfalto. Nessun rallentamento automatico della gara.
- Le sei mescole applicano coefficienti distinti di aderenza asciutta/bagnata/ghiaccio e resistenza al rotolamento; fisica e piano di guida AI leggono gli stessi dati. La gomma da pioggia guadagna sull'acqua ma perde presa e scorrevolezza sull'asciutto. Il magnete resta separato.
- Il primo mondo schiera GT, Touring e Rally con running gear Club omologato GT: varietà reale delle scocche senza una penalità nascosta al principiante. Dal secondo mondo valgono i coefficienti propri dei telai. I box restano **5,000 s totali** ingresso→uscita, con prenotazione prima dell'ingresso e pausa invariata.

I record nuovi usano `physics51 / rules51 / career51`; quelli precedenti non vengono cancellati da questa modifica.

## Verifiche

- `tests/club.test.js`: **3/3**, inclusi **80 circuiti × 3 giri** assistiti entro il budget originale; 171,3 s di esecuzione CPU. Il giro completo precede la successiva attenuazione del solo salto introduttivo e la correzione della componente verticale degli incidenti; non è un benchmark del dispositivo.
- Gruppo `gameplay51 + four-lane + pit-stop49 + pit-traffic50`: **44/44**, inclusi **15 nuovi test51**. Copre traiettoria balistica a 30/60/120 Hz, recupero dopo salto corto, otto auto nell'imbuto, collisione continua/quote, pausa, mescole, energia/roll/scintille, box esatti, memoria e smaltimento del renderer. I 15 test sono già inclusi nei 44: non si sommano due volte.
- Accessibilità `expedition + ignition`, filtro dei casi interessati: **11/11**. Gas Rookie 65%, nove gare assistite Rookie/Club/Pro, coda cambio corsia effettiva/cancellabile. Prova locale dei box a gas 65%/63% inclusa nel gruppo44.
- Ultimo controllo decorazioni `gameplay51 + road-finish`: **19/19**, sovrapposto ai gruppi precedenti. Raycast sul vuoto centrale e laterale verifica assenza di piano/fasce; nell'imbuto resta una sola coppia di conduttori.
- Chrome con WebGL reale, viewport 844×390: **7 scene diagnostiche**, zero errori JavaScript/HTTP. Fixture dichiarate nello [script](../scripts/qa-gameplay51.cjs) e nel [report](qa51-gameplay/visual-report.json): velocità iniziale nota davanti alla rampa; posizioni note dentro il restringimento; pallone preposizionato; tamponamento reale seguito dalla fisica. Atterraggio senza uscita e recupero `slotted` verificati. Le pose preparate non rappresentano una gara completa e i valori FPS non sono misure di prestazione. Il report iniziale ha AudioContext acceso ma bed inattivo; la [regressione audio separata](qa51-gameplay/audio-report.json) passa con `enabled=true`, `active=true`, `context=running` e **1 transiente reale** dopo l’urto del pallone, attraverso il callback originale di main. Nessun errore JavaScript/HTTP.

![Volo reale e assenza del piano nel salto](qa51-gameplay/jump-side-view.png)
![Due auto nella sola guida fisica dell'imbuto](qa51-gameplay/single-slot-road.png)
![Pallone durante l'attraversamento](qa51-gameplay/ball-crossing.png)
![Ribaltamento innescato dal tamponamento](qa51-gameplay/impact-roll-sparks.png)

## Risorse e limiti

Il renderer ostacoli prealloca cinque geometrie semplici e riusa un solo mesh fisico più un anello di avviso; i materiali sono agganciati alla scena prima del warmup, compresa la variante nascosta non colorata. Nessun modello o asset viene caricato al primo incidente. Reset nasconde l'oggetto, destroy libera le risorse private una volta. Canvas2D disegna lo stesso oggetto/raggio/posizione e conserva il buco e la raccolta del salto.

Il modello rimane da slot car arcade: collisioni delle scocche sono impronte orientate con separazione verticale, non corpi rigidi tridimensionali completi. Le barriere durante una caduta sono risolte sui tratti diritti/bancati; un relitto sotto la porzione invertita cade con gravità verso il terreno invece di collidere con ogni elemento superiore dell'avvitamento. Il volo dei salti è progettato su rettilinei dedicati, non come simulatore universale di rampe curve.

Il QA ha rilevato e fatto correggere tre problemi concreti prima del congelamento: coda cambio corsia persa al distacco; fasce/giunti decorativi che attraversavano il vuoto; evento ostacolo erroneamente trattato come contatto tra due auto. Il contratto definitivo è `obstacle-contact {car, label, objectType, speed, position, material}` e non inventa un'auto `other`.

Metodo: `game-design-skill/references/upstream-workflow-quick-design.md`, adattato alle sorgenti del progetto; meccaniche e verifiche precedono i claim visivi.
