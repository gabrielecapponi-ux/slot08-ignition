# Guida e imprevisti 52

Estensione della carriera51: gli80 identificativi, gli sblocchi e gli acquisti restano validi. I nuovi record usano `career52`, `rules52` e `conditions52`; il modello delle forze resta `physics51`. I record precedenti rimangono salvati, senza essere confrontati con le nuove traiettorie.

## Piste

Le prime dieci gare hanno dieci profili S differenti, ripresi nei successivi sette mondi: una o due oscillazioni, verso e ampiezza variabili. Le chicane deformano il piano, le guide e le posizioni fisiche delle auto; la metrica include la lunghezza aggiunta. Posizione, tangente, curvatura e variazione di curvatura si raccordano a zero alle estremità. La deformazione occupa soltanto il rettilineo già riservato al restringimento: rimangono24 monocorsie,40 bivi e16 imbuti a due corsie, oltre ai salti e agli avvitamenti51.

Tutti80 circuiti conservano box e scambi accessibili. Il controllo numerico campiona le quattro guide e confronta la metrica analitica con lo spostamento reale. Un controllo aggiuntivo non ha trovato nuove interferenze fra la chicane e le altre sezioni del piano, usando campioni ogni20/35cm e separazione verticale1,5m; resta un controllo discreto, non una certificazione continua delle intersezioni.

## Rivali e confronto riproducibile

I rivali considerano il tempo perso sulla curva dello scambio, anticipano la prenotazione fino a3,2m e frenano sulla velocità relativa del traffico. L'alimentazione continua del motore tiene conto anche della resistenza della mescola. In Club/Pro/Hyper aumentano gradualmente precisione e ritmo; Rookie mantiene esattamente i coefficienti precedenti. Nessuna forza aggiuntiva, teletrasporto o dipendenza dal piazzamento. Il materiale dei rivali dipende ancora dalla gara e dal rating salvato, non dagli acquisti del giocatore.

Prova CPU `node scripts/sim-balance52.mjs`: tre giri, seed5208, asciutto, ostacoli disattivati, passo1/120s, giocatore GT con driver51 invariato a ritmo0,96. I vecchi driver sono letti dal commit `abdc44a`; entrambi i gruppi usano la geometria52. Il kit bilanciato segue la progressione della prova e rimane identico fra prima/dopo. Numeri singolo seed: dimostrano cambiamenti misurabili, non rappresentano ogni stile umano.

| Gara visibile | Kit giocatore | Posizione prima→dopo | Primo rivale al traguardo prima→dopo | Incidenti rivali prima→dopo |
|---|---:|---|---|---|
|1|0|1→1|non ancora arrivato|0→0|
|4|0|1→1|non ancora arrivato|0→0|
|8|1|1→1|non ancora arrivato|0→0|
|24|4|4→6|113,22→111,91s|0→0|
|48|9|7→8|112,81→111,31s|0→0|
|68|13|8→8|114,66→113,37s|4→8|
|80|17|2→7|101,88→98,48s|0→0|

Nelle prime tre prove il vantaggio alla bandiera sul rivale più vicino scende rispettivamente3,52→1,37m,10,25→9,27m e14,09→9,80m. La gara68 mostra il compromesso concreto: maggiore pressione e più incidenti nel traffico di questo seed; non viene rivendicata una riduzione generale degli urti.

Nella gara24, passando il kit del solo giocatore da4 a10, lo stesso pilota passa da6° a1° e da116,12 a102,09s. I sette kit avversari sono identici fra le due prove. Riproduzione: `ROUNDS=23 MODES=after KIT=10 node scripts/sim-balance52.mjs`. Dati completi in [balance.json](qa52-gameplay/balance.json) e [upgrade.json](qa52-gameplay/upgrade.json).

## Oggetti coerenti con il mondo

Un unico attore fisico, alternato per numero dell'evento:

- Cameretta, giardino, spiaggia e sala giochi: ogni secondo evento è un singolo rimbalzo; culmine42cm oltre l'altezza del corpo al27,5% della traversata, possibilità reale di passare sotto; nell'ultimo45% la palla è atterrata e rotola, quindi le corsie sul lato opposto devono evitarla o frenare.
- Officina, base orbitale, cupola e galeone: ogni secondo evento è un carico oscillante, con palo, traversa e tirante visibili; nel galeone è una botte. Il preavviso dura2s. La testa segue un arco azionato, non una seconda simulazione del pendolo.

Il corpo visibile usa la stessa posizione della collisione. Il controllo continuo del contatto distingue quote diverse e applica la stessa regola a giocatore e AI; l'AI prevede anche l'altezza futura. Dopo l'urto il carico si stacca e il tirante scompare. Il contratto resta `obstacle-contact`, con posizione dell'urto, materiale e tipo, senza inventare un'altra auto.

Il renderer riusa un corpo e tre supporti: al massimo quattro draw per l'oggetto, più il segnale di preavviso; geometria/materiali sono preparati nel costruttore e distrutti una volta. Nessuna allocazione di geometria o vettori Three nel ciclo di animazione. Canvas2D mostra la stessa testa e gli stessi punti del sostegno. La pausa congela il tempo della sessione; reduced-motion disabilita la pulsazione del segnale, senza alterare la posizione fisica del pericolo.

## Verifiche e limiti

I nuovi test coprono le80 geometrie, dieci profili distinti, raccordi, metriche, Rookie invariato, costo dello scambio, input senza modifica del setup, generazione contestuale, traiettorie30/60/120Hz, auto realmente in movimento sotto il rimbalzo e in urto dopo l’atterraggio, quota del contatto, equità AI/giocatore e riuso/disposal dei supporti. I controlli esistenti di accessibilità, recupero, salto, deriva e contatti sono conservati.

La maggiore varietà del traffico ha esposto un interblocco preesistente: due auto danneggiate davanti ai box potevano bloccarsi perché il piccolo residuo di velocità del paraurti veniva trattato come traffico in arrivo. Ora la prima auto entra, mentre il segnale trattiene il follower già in coda allo stesso ingresso. La regressione verifica entrambi i tipi di pilota e30/60/120Hz; il servizio continua a durare **5,000s totali dall'ingresso all'uscita**. Una vera auto ferma all'uscita o un relitto continuano a impedire l'ammissione.

La suite completa della carriera e le prove GPU sono gestite nella validazione integrata della release. Questo documento non attribuisce alle misure CPU un risultato di fluidità WebGL né assenza assoluta di incidenti.
