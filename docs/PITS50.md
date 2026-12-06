# Box: cinque secondi complessivi — versione50

**Modifica di comportamento, richiesta dell'utente.** Sostituisce la regola49 dei cinque secondi a macchina ferma. Metodo: Quick Design della skill locale `game-design-skill`, adattato al codice e alla richiesta già autorizzata; autorità di comportamento: `pit-stop50.js` e `RaceSession`.

## Regola effettiva

Tre uscite serie richiedono ancora i box. Dal passaggio sulla linea d'ingresso all'uscita trascorrono **5.000 secondi di simulazione**: 1,8s ingresso, 1,4s lavoro da fermo, 1,8s rientro. Il percorso laterale è quello reale della49; la posizione è continua e raccordata alla velocità ai due estremi. Pausa e caricamento non consumano tempo. La stessa macchina a stati vale per umani, AI e piloti locali.

Ogni siding accetta una sola auto per volta. La coda attende prima dell'ingresso; un'auto ferma o un relitto sull'uscita impediscono l'ammissione. L'interfaccia distingue **ATTESA BOX** dal countdown e mostra il totale residuo già durante l'ingresso. Il terzo incidente nell'ultimo giro mantiene il risultato in sospeso fino al rientro, senza aggiungere un quarto giro. Le modalità escluse restano Time Trial, qualifiche, tutorial ed eliminazione.

## Prenotazione e traffico

La garanzia dei cinque secondi richiede un **interblocco arcade della guida**, dichiarato qui e non una previsione infallibile delle intenzioni del giocatore. La guida controlla il raccordo d'ingresso e il varco finale. Il traffico che è già vicino all'uscita e può liberarla in anticipo passa; in quel breve tratto riceve potenza minima fino a oltrepassare il varco, così un rilascio tardivo non può parcheggiare davanti a una vettura già ammessa ai box. Chi arriverebbe nella finestra di rientro frena prima del varco. Non viene fermata l'intera corsia principale per tutti i cinque secondi.

L'avvicinamento usa il normale freno motore; una linea di arresto attraversata nello step viene risolta come confine del semaforo, senza spostare indietro l'auto. Il controllore è uguale per tutti, non modifica i coefficienti delle vetture e non aggiunge immunità agli urti. Un nuovo incidente fisico può interrompere un servizio: non viene nascosto né convertito in una riparazione gratuita. La prenotazione esclude i relitti già presenti o prossimi al raccordo; non simula un meccanico umano né una centrale predittiva del traffico.

API: `car.pit.remaining` è sempre il residuo complessivo; `elapsed`, `waiting`, `waitReason` e `clearTo` descrivono cronologia, coda e guida di sgombero. Eventi conservati: `pit-enter`, `pit-stop`, `pit-repaired`, `pit-exit`. Per misurare il servizio totale usare **exit − enter**, non repaired − stop. `pit-stop49.js` conserva l'import pubblico e riesporta il controllore50. Il namespace record è `rules50`; vecchi record, crediti e acquisti rimangono salvati.

## Verifiche

- 46/46 test mirati di audio, box, traffico e HUD: totale5s a30/60/120Hz per AI e umano, pausa, risultato ultimo giro, otto auto in coda, due siding simultanei, umano fermo, relitto, passaggio anticipato con rilascio e frenata del traffico tardivo. Controllo geometrico di tutti gli80 percorsi nuovi e dei125 percorsi già coperti dalla49.
- Stress con tre incidenti pregressi dichiarati per tutte le auto: **64/64** servite negli otto mondi liberi, tutti i servizi completati pari a5.000000000s. Giocatore stock assistito: otto arrivi, nessuna nuova uscita, 95,575–147,908s.
- Campione delle nuove tappe0/14/24/39/49/59/69/79, incluse immersione, loop e spirale: **64/64** auto servite; giocatore stock assistito sempre al traguardo senza nuove uscite, 99,592–180,517s. Sono fixture di accessibilità/traffico, non stime della frequenza naturale degli incidenti o misure del vantaggio competitivo.
- Suite completa finale `club.test.js`: **3/3**, comprese tutte le **80 gare da tre giri** del giocatore stock assistito, scambi occupati, premi e migrazione. Durata85,363s; budget originale invariato. Rapporto `club50-results.json`. La prima esecuzione aveva identificato il raccordo troppo ripido della tappa56, corretto applicando l’attenuazione del banking già usata nell’Archivio.
- Una coda bloccata al Paddock è stata riprodotta e corretta: il controllo usa la lunghezza reale0,29m della vettura anziché una soglia0,30m che considerava occupato il varco dietro al capofila. La regressione conserva la separazione fisica delle carrozzerie.

Riproduzione CPU: `node --test tests/pit-stop49.test.js tests/pit-traffic50.test.js tests/result47.test.js tests/audio.test.js`; `node scripts/qa-pit49.mjs`; aggiungere `--career` per il campione80. Rapporti allegati: `pit50-world-stress.json` e `pit50-career-stress.json`. Lo script grafico `qa-pit-visual49.cjs` ora verifica il contratto50 e scrive risultati con prefisso50; il suo collaudo grafico è distinto dalle prove CPU qui riportate.

## Collaudo grafico50

Chrome ha completato la fixture dichiarata in17,972s, senza errori JavaScript o richieste HTTP fallite. Giocatore e AI hanno impiegato5s esatti da ingresso a uscita, di cui1,4s immobili; la pausa reale di600ms ha congelato timer e posizione. Controllati anche raccordo unito, biforcazione e fallback Canvas2D nelle viste drone e dall'alto. Non è un benchmarkFPS: il test è stato eseguito mentre erano attive verifiche CPU separate.

Il countdown totale è leggibile dentro il comando sopra l'acceleratore a320×568,390×844 e844×390: carattere14px, altezza54px, opacità1, comandi dentro il viewport. Immagini3D e2D ispezionate e allegate in `qa50-pits/`; il rapporto esplicita che i tre incidenti iniziali sono una fixture e che non vengono simulati premi o risultati. Una regressione aggiuntiva verifica che un nuovo urto reale in ingresso, durante il lavoro o in rientro annulli la prenotazione senza lasciare una fase HUD bloccata.
