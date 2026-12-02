# Slot 08 · Carbonio e regia mobile 39

La versione 39 continua il gioco principale 38, a partire da `6062575`.

## Carbonio, luce e ambienti

La superficie usa il tessuto Blender esistente, una normal map periodica da 128×128 pixel e una resina lucida. Il rilievo delle fibre resta sotto il riflesso liscio del rivestimento. Le texture hanno mipmap per attenuare lo scintillio a distanza; bagnato e asciutto conservano rugosità diverse. La pista condivide l'illuminazione HDR della scena, regolando la propria intensità senza spegnere le vernici delle auto. Non ci sono riflessi a schermo intero o nuove catture dell'ambiente a ogni fotogramma.

Nei sette ambienti con panorami fotografici sono ridotti gli oggetti da plastico e le specie fuori contesto. Rocce più contenute, normali arrotondate, sottobosco e vegetazione coerenti sostituiscono elementi più artificiali. Due campionamenti orientati diversamente attenuano la ripetizione del terreno, riutilizzando le immagini già caricate. I mondi fantastici mantengono le proprie scenografie.

## Fumo, cadute e camera

Il fumo ha densità irregolare, bordi morbidi, espansione e dissolvenza progressive. Una riserva fissa di 128 particelle sostituisce le precedenti 192, con opacità individuale e senza nuovi passaggi di rendering. Polvere e scintille degli urti seguono i contatti fisici; una semplice sgommata non genera scintille. Le tracce degli pneumatici hanno bordi sfumati e una densità più leggera. Le animazioni rispettano il movimento ridotto e la pausa.

Camera e vettura usano la stessa posizione interpolata anche durante il ribaltamento. La rotazione continua non cambia verso passando per 180 gradi; il rientro non trascina il modello attraverso la scena. La camera di inseguimento punta il centro reale della carrozzeria, smussa il movimento relativo e attraversa gradualmente le zone dei tunnel. Durante il recupero il coach non invita a frenare un'auto già fuori pista.

## Preparazione e fluidità

Il caricamento attende anche il campione Blender del carbonio e le texture del terreno prima di compilare i materiali. Fumo e istanze sono predisposti prima della prima sbandata. Le risorse restano riutilizzate e vengono rilasciate alla chiusura.

Un test separato ha individuato uno stallo di circa mezzo secondo nel costruttore nativo `AudioContext`, al primo gas. Se la preferenza audio è accesa, il contesto sospeso e le voci silenziose vengono ora preparati dietro il caricamento. L'audio si attiva soltanto al gesto dell'utente. Con audio acceso in entrambe le prove, l'intervallo massimo fra fotogrammi è sceso da 505,5 a 18,8 ms; prima del comando ci sono zero chiamate `resume`. [Tracce e metodo](camera39-benchmark.json) · [Probe riproducibile](../scripts/qa-audio39.mjs).

Le scene di caricamento Blender, i panorami fotografici, le auto e il progetto After Effects provengono dalle release precedenti. Questa versione migliora il rendering e il comportamento in gioco; non aggiunge nuovi render promozionali.

## Verifiche e limiti

La suite completa ha superato 247 test prima dell'ultima integrazione audio. Dopo la preparazione audio sono passati anche 13 controlli mirati di suono, pista e caricamento; altri 14 controlli mirati coprono effetti, cadute e tracce gomme. Geometrie, campagna, urti, preparazione dei materiali e centratura della camera sono compresi nella verifica. [Dati della camera e delle prestazioni](camera39-benchmark.json).

Le misure usano Chrome con GPU Apple M3 Pro e viewport mobile, non un telefono fisico. Il campione di rendering con audio spento raggiunge circa 60 fps senza intervalli oltre 50 ms; non va confrontato direttamente con il primo avvio audio della versione precedente. L'illuminazione è PBR con HDR dell'ambiente: non equivale a ray tracing né garantisce l'attivazione HDR dello schermo.

Nel browser sono verificati acceleratore touch, cambio corsia sopra il gas, incidente e recupero, home, officina, anteprima di un'altra auto, impostazione Ultra e perdita/ripristino WebGL. L'HTML autonomo avvia la gara senza richieste HTTP. Il caricamento orizzontale termina anche con CPU rallentata 4× e risorsa principale ritardata. Nessun errore JavaScript nei flussi finali. [Risultati funzionali](mobile39-checks.json).

Screenshot effettivi del gioco: [gara mobile](mobile39-race.png), [incidente](mobile39-crash.png), [orizzontale](mobile39-landscape.png).
