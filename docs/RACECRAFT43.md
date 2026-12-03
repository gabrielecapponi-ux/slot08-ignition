# SLOT 08 · Esse lunghe e rivali, versione 43

Quattro sfide aggiungono controcurve lunghe e cambi di appoggio ritmici alle sei piste speciali già presenti. Sono selezionabili dal pannello delle sfide e occupano quattro tappe esistenti della campagna: restano 100 gare e non cambia alcun ID di stelle, auto o sblocco.

| ID | Pista | Lunghezza | Cambi di segno della curvatura | Gallerie | Scambi |
|---|---|---:|---:|---:|---:|
|52|Esse del Castagneto|206,0 m|6|2|6|
|58|Chicane delle Maree|207,0 m|6|2|10|
|62|Doppia Esse della Cava|230,1 m|6|2|9|
|67|Passo dei Quattro Ritmi|212,8 m|6|2|9|

Gli archi esatti si raccordano a rettilinei; raggi più ampi e cambi alternati richiedono un ritmo del gas diverso dai gomiti stretti della versione 40. Dossi da 0,5 a 2,6 m e sopraelevazione progressiva accompagnano le sequenze. Gli scambi vengono spostati sulle staccate visibili, fuori dalle gallerie. Non sono stati aggiunti incroci di carreggiate o loop sovrapposti. Le quattro geometrie hanno revisione 43 per separare i loro nuovi tempi dai precedenti; le sei sfide originali conservano revisione 40. Rimangono anche i due valichi per ogni mondo.

## Guida dei rivali

Club, Pro e Hyper usano tre nuovi comportamenti, sempre attraverso i normali comandi del giocatore:

- La frenata tiene conto di metà intervallo di reazione e del rilascio del gas. La stima segue la corsia realmente collegata allo scambio, anche quando una corsia esterna deve saltare una X centrale.
- Il gas mantiene il carico richiesto da motore, resistenze e pendenza, con una correzione in base alla velocità desiderata. Il target aumenta fino al 2,4% a preparazione massima; un accenno di perdita di aderenza annulla l’errore ottimistico e una sbandata più marcata fa rilasciare.
- Prima del cambio si controllano la posizione e la velocità relativa delle altre auto. La corsia alternativa viene scelta per un sorpasso utile, un relitto o un vantaggio stimato sull’appoggio successivo, usando l’aderenza reale della pista. L’orizzonte è limitato a 18 m; nessuna lettura della classifica decide il ritmo.

La preparazione cresce gradualmente in campagna. Rookie conserva il controllo precedente e l’assistenza rimane separata dai nuovi rivali. Motore, grip, forze, collisioni e recupero sono quelli comuni del motore fisico. I pezzi degli avversari dipendono dalla tappa e dalla valutazione salvata prima della gara, senza copiare gli acquisti del giocatore. Prezzi, premi, stelle e soglie di accesso non sono cambiati.

## Confronti CPU riproducibili

Dati completi: [racecraft43-balance.json](racecraft43-balance.json). Comando: `node scripts/simulate-racecraft43.mjs > /tmp/racecraft43.json`. Occorre la cronologia Git con il commit 42 `5829743`: lo script ne legge soltanto driver e pianificatore, li carica in una cartella temporanea e la rimuove al termine. Entrambe le versioni guidano sulla geometria 43 con la stessa fisica, gli stessi pezzi e seed 11/88, a 120 Hz. Questi sono piloti sintetici; non sostituiscono una prova con giocatori.

**48 corse isolate,24 coppie.** Sei piste 52/58/62/67/68/26, tre giri, asciutto, auto stock, Club/Pro. La versione 43 usa la massima preparazione di guida per misurare il comportamento sviluppato, indipendentemente dallo stadio della campagna.

| Difficoltà | Tempo medio 42 | Tempo medio 43 | Differenza | Uscite 42/43 |
|---|---:|---:|---:|---:|
|Club|183,499 s|180,737 s|−1,50%|0/0|
|Pro|181,690 s|178,881 s|−1,55%|0/0|

**36 gare con otto auto,18 coppie.** Campagna Club alle tappe 0/52/67, due seed, con tre controlli player: assistenza con gas tenuto; driver pulito senza assistenza a pace 0,98 e auto stock; lo stesso driver con motore 10, grip 8, freno 8, spazzole 5, rapporti 6, diffusore 5. Il driver del player resta quello 42 e non cambia strategia tra i confronti. Nessun errore volontario del player; nessuna scelta di corsia tattica del player. Il kit degli avversari resta identico fra player stock e potenziato.

| Tappa e player | Posizione 42, seed 11/88 | Posizione 43, seed 11/88 | Tempo player 43, media |
|---|---|---|---:|
|0, pulito stock|2°/2°|3°/2°|190,675 s|
|0, pulito potenziato|1°/1°|1°/1°|151,133 s|
|52, pulito stock|7°/7°|8°/7°|180,429 s|
|52, pulito potenziato|1°/1°|1°/1°|138,583 s|
|67, pulito stock|8°/8°|8°/8°|189,200 s|
|67, pulito potenziato|3°/3°|5°/5°|147,850 s|

L’auto potenziata guadagna il 21,85% sul tempo del player stock alla tappa 67, mentre trova un gruppo più competitivo. I rivali sommano 7 uscite prima e 2 dopo nelle 18 gare di ciascuna versione, contando fino al traguardo del player. Tutte le 36 gare terminano. L’assistenza stock termina senza uscite, ottava in entrambe le versioni in questi casi: è un aiuto alla guida, non una vittoria automatica.

Il miglior rivale nel traffico non è sempre più veloce: media 166,766→166,791 s nelle 14 gare per versione in cui almeno un bot aveva concluso quando termina il player. Negli altri quattro casi il player potenziato vince prima del primo bot; il dato è `null`, escluso dalla media. Il beneficio osservato nel traffico è soprattutto la pressione di più rivali e la minore perdita di posizioni per uscite, non un aumento uniforme della velocità del leader. Non si generalizza questo campione asciutto a ogni meteo, circuito e stile umano.

## Verifiche

38/38 test mirati superati:

`node --test tests/racecraft43.test.js tests/technical40.test.js tests/rivalry.test.js tests/expedition.test.js tests/valico.test.js tests/loops40.test.js`

Comprendono chiusura e continuità delle quattro corsie, separazione delle carreggiate, scambi rettilinei fuori dai tunnel, sezioni elicoidali preesistenti, loop e valichi; Rookie stock al 65% completa tre giri su tutte le quattro nuove piste senza uscite; la scelta corsia rifiuta traffico in rapido avvicinamento e relitti sulla stessa quota; l’acqua modifica il calcolo del percorso; il flag umano/AI produce gli stessi input limitati e la stessa traiettoria fisica. Rimangono le verifiche di rival hardware indipendente, guida pulita contro gas tenuto e integrità dei record.

La suite completa della release, inclusa la campagna 100 tappe, viene riportata nel collaudo generale. Nessuna nuova risorsa grafica o pass GPU è necessaria. La valutazione della corsia campiona al massimo 23 punti per corsia soltanto durante una decisione vicina allo scambio; non modifica il ciclo di rendering.
