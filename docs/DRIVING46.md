# Guida, assetti e contatti — versione 46

La coda ruota di più sotto carico e rientra direttamente quando si rilascia il gas. Il perno anteriore resta nel binario: non vengono spostati i checkpoint, allargate le corsie o aggiunte forze laterali nascoste. La risposta di ingresso dura circa 200 ms, quella di recupero 115 ms. Rookie conserva una deriva più moderata. Il maggiore angolo aumenta anche la resistenza di strisciamento già simulata.

Il motore e le spazzole senza un corrispondente investimento nelle gomme consumano una piccola quota aggiuntiva di aderenza sotto gas (massimo 5,5 punti percentuali). Il freno modifica già la decelerazione effettiva: non è stata aggiunta una probabilità artificiale di incidente. Gli stessi coefficienti valgono per giocatore e rivali. Scocca, ricambi e tuning continuano ad applicare i loro effetti esistenti.

`setupBalance(upgrades, difficulty)` restituisce i rapporti spinta/tenuta/freno sulla base e un consiglio per il garage. Descrive i potenziamenti meccanici; non pretende di riassumere scocca, ricambi, meteo e guida in un unico punteggio. Il campo sperimentale `releaseDistance` è una stima semplificata e non viene mostrato come distanza di frenata nel garage.

## Confronto riproducibile

`node scripts/qa-driving46.mjs` esegue 48 prove: tre giri su Club 0/52/67 e i cinque mondi, tre assetti, due politiche di guida identiche per tutti. Pista asciutta, auto isolata, Club, 120 Hz, seme 46, nessun errore casuale. Il pilota preciso usa pace 0,99/reazione 0,05 s; quello tardivo pace 1,10/reazione 0,18 s. Misura il margine meccanico, non il piazzamento contro traffico. Dati completi in [driving46-results.json](driving46-results.json).

| Assetto | Spesa | Preciso: tempo medio / uscite totali | Tardivo: tempo medio / uscite totali |
|---|---:|---:|---:|
| Base |0 CR|130,70 s / 0|127,18 s / 0|
| Gomme e freno adeguati |34.320 CR|97,82 s / 0|94,93 s / 0|
| Concentrato sul motore |34.930 CR|100,91 s / 0|95,62 s / 1|

Il primo kit monta motore 14, gomme 14, freno 13, spazzole 5, rapporti 6, diffusore 5; il secondo 20/2/1/10/10/2. Tutte le 48 prove finiscono. A budget quasi uguale il primo kit è mediamente più veloce di circa 3% con guida precisa. Il secondo resta controllabile: anticipare e dosare paga ancora. Anche il primo kit ha una lieve prevalenza di spinta rispetto alle gomme; il consiglio del garage la segnala.

Da 4 m/s, rilasciando nello stesso punto su un rettilineo piano, la simulazione reale impiega 1,80 m per scendere sotto 0,1 m/s con il primo kit e 2,96 m con il secondo. Non è il campo stimato del garage. Nel campione stock con guida tardiva, il massimo angolo medio sulle otto piste passa da 25,94° della 45 a 31,04° della 46; il tempo medio cambia da 127,09 a 127,18 s. Non si introduce un rallentamento automatico per mostrare la derapata.

La verifica con stock assistito, sette avversari e imprevisti attivi nei cinque mondi × asciutto/pioggia richiesta completa tutti i dieci eventi, tre giri, zero uscite, 89–136 s. I mondi chiusi e quello lunare restano asciutti; giardino e mare rispettano la pioggia. L'assistenza prudente arriva ottava: questa prova dimostra percorribilità, non vittoria automatica. Dati in [driving46-worlds.json](driving46-worlds.json).

## Incidenti e materiale sollevato

Velocità e deriva reali determinano il lancio, la rotazione e il ribaltamento iniziali. Un'uscita lenta ruota meno, una coda molto caricata può ribaltarsi maggiormente. Traslazione frenata, spin, rollio e gravità in volo sono integrati analiticamente; il contatto continua a usare terreno e barriere reali. A 4 m/s con deriva di 0,76 rad, il rollio iniziale passa da 12,80 a 16,11 rad/s (+26%) e lo spin da 6,40 a 9,39 rad/s (+47%); il lancio verticale viene contenuto. A 1 m/s con deriva di 0,05 rad le rotazioni sono invece ridotte, evitando che ogni piccolo errore sembri un grande stunt. È una risposta arcade agli eventi fisici, non un solutore completo di energia e inerzia del corpo rigido. Il rientro dura sempre 3 s e non fa avanzare il progresso. Le collisioni restano risolte a 120 Hz: l'uguaglianza diretta 30/60/120 è verificata nel tratto libero prima del primo contatto.

Un ingresso effettivo in foglie, ghiaccio o graniglia solleva rispettivamente 6, 4 o 4 piccoli frammenti. Sagome piegate e colori distinguono le foglie dalle scaglie. Niente emissione continua sostando nella zona, niente ghiaccio senza neve, foglie solo nei biomi adatti, niente materiale nei locali chiusi, tunnel o loop. Acqua e fumo mantengono gli emettitori già guidati da umidità e slittamento. Nessun nuovo tipo di pericolo o danno è stato inventato per giustificare l'effetto.

`SurfaceKicks` usa 72 istanze preallocate, 576 triangoli massimi, un solo draw aggiuntivo per passata quando attivo; non richiede texture o trasparenze, né luci o passate supplementari. Matrici e colori vengono allocati prima del warmup. Pausa e riduzione movimento fermano l'effetto, senza riprodurre al ritorno un contatto passato. Reset e destroy liberano stato e risorse. Non viene creata geometria durante la gara. Il nuovo frammento sollevato è nel renderer WebGL; il fallback Canvas mantiene i propri effetti precedenti e la stessa fisica aggiornata.

## Verifica

I 70 test mirati passano; l’aspettativa sul namespace record è stata aggiornata a `physics46:club14:` preservando le altre asserzioni. Copertura: fisica, Rookie e piste, rivalità, racecraft, contatti, SkillRun, fumo, più 7 regressioni 46 per risposta gas, frenata, lancio, timestep e pool. Comando:

```sh
node --test tests/physics.test.js tests/expedition.test.js tests/rivalry.test.js tests/racecraft43.test.js tests/cinematic41.test.js tests/skill-run45.test.js tests/driving46.test.js tests/surface-kicks46.test.js tests/smoke-crash.test.js
```

Il probe `scripts/qa-surface-kicks46.cjs` usa Playwright già disponibile via `PLAYWRIGHT_MODULE`; avvia e chiude un server locale proprio sulla 4186. Due programmi compilati restano due dopo le tre prime emissioni, zero errori WebGL/console. Tre draw nella scena diagnostica: piano, parallelepipedo di riferimento e pool. Nessun dato FPS: era in corso la verifica CPU campagna. [Risultato GPU](surface-kicks46-gpu.json).

Le immagini seguenti sono **scene diagnostiche isolate**, con un parallelepipedo delle dimensioni della vettura come riferimento, non fotogrammi della gara completa:

![Foglie sollevate al contatto](surface-kicks46-leaves.png)

![Scaglie di ghiaccio sollevate](surface-kicks46-ice.png)
