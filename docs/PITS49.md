# Danni e box — versione 49

Documento storico della49. Dalla50, i cinque secondi comprendono ingresso, lavoro e rientro: [regola e verifiche attuali](PITS50.md).

**Tipo:** piccolo sistema aggiunto alla gara. **Data:** 6 dicembre 2026. **Autorità:** richiesta dell'utente, `PhysicsEngine.derail`, `RaceSession`, topologia dei circuiti. Metodo: Quick Design della skill `game-design-skill`, adattato alla richiesta già autorizzata e ai moduli JavaScript del progetto.

## Regole implementate

- Tre uscite serie richiedono una riparazione. `car.crashes` è il seriale: rimbalzi dello stesso incidente, sfregamenti e chiamate duplicate non aggiungono danno. Integrità: 100%, 67%, 33%, 0%. La soglia di tre è una scelta di bilanciamento, non una misura di resistenza fisica dei ricambi.
- Nessuna riduzione aggiuntiva di potenza o aderenza: il costo è la sosta obbligatoria. Evita che una macchina già danneggiata diventi irrecuperabile.
- Giocatore, sette rivali e piloti locali usano lo stesso codice. Prima del box l'auto raggiunge la corsia esterna con un normale cambio adiacente e controllo del traffico. Durante questa manovra restano validi contatti e incidenti. Con traffico incompatibile l'ingresso è rinviato, mai ottenuto attraversando le altre auto.
- Due siding speculari nelle gare a quattro corsie; un siding nelle piste a due corsie. Ogni siding ha otto posizioni di servizio sulla stessa guida, senza passare attraverso un'altra macchina. Un'auto può aspettare in coda o attendere un varco per uscire.
- **Ogni riparazione dura esattamente 5.000 secondi di simulazione**, a macchina ferma. Ingresso, coda e uscita richiedono tempo ulteriore. La pausa congela tutto. La riparazione ripristina integrità e danni; il conteggio storico degli incidenti rimane.
- La terza uscita nell'ultimo giro non annulla l'obbligo: il terzo passaggio salva `pendingFinishAt`, la macchina raggiunge il box e il tempo finale viene assegnato dopo riparazione e uscita. I giri restano tre; il trasferimento non crea un quarto giro. L'interfaccia dice «3 GIRI FATTI · RIPARA PER CONCLUDERE».
- Time Trial, qualifiche, tutorial ed eliminazione non hanno il nuovo obbligo. I piloti già arrivati non ricevono nuovi danni. I premi restano legati al risultato finale già convalidato.

## Implementazione

`track/pit-lane49.js` sceglie un rettilineo diritto, non rovesciato e privo di galleria, salto o bivio. Conserva gli scambi originali e i tunnel generati ricollocandoli quando necessario; non cancella i passaggi scenici assegnati. Sono presenti box su 100 circuiti di campagna, 15 liberi, otto mondi e i due circuiti stunt. La topologia 49 esclude la zona di ingresso e uscita.

`game/pit-stop49.js` gestisce `none → requested → entering → repairing → exiting → none`. `car.pit` espone `damage`, `health`, `remaining`, `stops`, `side`, `offset`, `bay` e distanze longitudinali. `car.state` diventa `pit` solo sul raccordo; `car.pose` segue realmente la guida laterale. La distanza non salta al box e non avanza durante la riparazione. Eventi: `pit-required`, `pit-enter`, `pit-stop`, `pit-repaired`, `pit-exit`, con auto e istante simulato.

Il viaggio nel box usa un controllore cinematico lento, uguale per tutti, con frenata d'ingresso, coda e controllo del varco d'uscita. Non simula il lavoro manuale del meccanico. La corsia principale mantiene il motore fisico 46. I record aggiungono `rules49`: quelli precedenti restano nel salvataggio, ma non vengono confrontati con le nuove regole.

`render/pit49.js` costruisce strade, guida, marcature e banco aperto in **tre draw statiche complessive**, anche con due siding. 1.332 triangoli e 130.032 byte di attributi, nessuna texture esterna, nessun aggiornamento per frame o risorsa condivisa. Geometrie e materiali sono privati e seguono la normale distruzione del circuito. L'HUD riusa le righe esistenti, compresi comandi locali e lista avversari.

## Evidenze e limiti

- Suite mirata: 74/74 test prima dell'aggiunta del controllo di namespace; comprende grafo delle quattro corsie, gallerie, topologia 49, fisica, contatti, SkillRun, obiettivi e risultato. I nuovi test di servizio coprono tempo 5.000s a 30/60/120 Hz, identità fra AI e umano, pausa/reset, coda di otto, piloti locali, ultimo giro e assenza di giri fantasma. Verifica finale dopo il token: 26/26 test di box, ricambi/record e obiettivi; include la nuova regressione `rules49` e la conservazione dei record precedenti.
- `scripts/qa-pit49.mjs`: stress di otto mondi con tutte le otto auto già danneggiate all'avvio. **64/64 auto hanno effettuato almeno una riparazione; tutti i servizi misurati sono di 5.000000000s.** Il giocatore stock assistito termina tutti gli otto percorsi in 100.825–152.767s: nessuna nuova uscita in sette mondi, una nel Giardino. È un test di traffico e accessibilità, non una frequenza stimata degli incidenti naturali.
- Seaside: un rivale accumula altri tre incidenti dopo la prima riparazione ed è ancora in gara quando finisce il giocatore. Orbital e Underwater: un rivale sta completando il rientro. Non ricevono un risultato finale senza adempiere al nuovo obbligo.
- Ultimo controllo di compatibilità: 51/51 test di box, topologia, mondi, salti e imprevisti. Le modalità senza servizio mantengono gli scambi e i tunnel originali; i gate ricollocati rispettano anche la fascia di tre metri prima e dopo gli stunt. Nessuna aspettativa dei test preesistenti è stata ridotta.
- Verifica CPU delle risorse e delle coordinate del builder superata. Nessun dato GPU/FPS o giudizio di leggibilità visiva viene dedotto da queste prove; il collaudo grafico è separato.

Log: `/tmp/slot08-49-pits-tests.log`; stress: `/tmp/slot08-49-world-pits.json`. Non cambiano portafoglio, ricambi acquistati, licenze o stelle.

## Collaudo grafico finale

`scripts/qa-pit-visual49.cjs` ha concluso in 26.692 secondi senza errori JavaScript o richieste HTTP fallite. È una scena diagnostica dichiarata: giocatore e un rivale ricevono tre incidenti pregressi, gli altri sei sono esclusi. In 3D il normale ciclo di simulazione completa ingresso, riparazione e uscita per entrambi; il servizio misurato è di 5.000s, la sosta resta immobile e la pausa reale di 600ms congela timer e posizione. Non vengono assegnati risultati o premi dalla fixture.

Il conto alla rovescia è mostrato nel comando corsia sopra l'acceleratore, anche quando la telemetria è chiusa: «RIPARAZIONE · 4.8 s». Il comando resta disabilitato ma conserva opacità piena, fondo opaco e testo lime. Verificati 320×568, 390×844 e 844×390: carattere 14px, altezza 54px, testo contenuto nel pulsante e controlli dentro il viewport. La regressione CPU comprende pausa, ripristino del normale comando e timer distinti per i due piloti locali; suite HUD e box 22/22.

Nove screenshot documentano ingresso/sosta/uscita 3D, larghezze mobile, raccordo unito, biforcazione e sosta Canvas2D nelle viste drone e dall'alto. Le immagini di countdown, biforcazione e fallback sono state ispezionate. Il fallback usa lo stesso aggiornamento di sessione avanzato a 120Hz fino alla baia soltanto per l'ispezione: non è una misura del tempo reale o degli FPS. Il rapporto dettagliato è `/tmp/slot08-49-pit-visual.json`; immagini `/tmp/slot08-49-pit-*.png` e `/tmp/slot08-49-route-*.png`.
