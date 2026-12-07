# Pilot Lab52

## Cambiamento

Nuovo piccolo sistema richiesto dal giocatore: tre prove brevi di abilità per ottenere ricambi, imparando azioni utili in gara. Accesso dalla home, nessun costo per tentativo. I progressi51 vengono conservati; non viene eseguito un nuovo reset.

| Prova | Regola | Bronzo / Argento / Oro | Ricambio al primo bronzo |
|---|---|---|---|
| Scatto al verde | Cinque luci, verde dopo2,8–4,8s; un tocco anticipato è falsa partenza | ≤500 /320 /220ms | Cerchi Multirazza |
| Frena sul bersaglio | Tenere il gas, rilasciare e fermarsi a11m; accelerazione2,45m/s², freno3,5m/s², massimo6,5m/s | errore≤80 /40 /16cm | Gomme Endurance |
| Dodici scambi | Due corsie, dodici portali, ritmo progressivo; tre urti terminano il tentativo | ≤2 /1 /0errori | AlettoneGT3 |

I parametri sono bilanciamento di gioco, non misure di abilità umana validate. Il modello vive in `src/game/trials52.js`, separato dall’interfaccia. Frenata e passaggio dei portali usano passi massimi1/120s; la reazione usa il tempo effettivo fino all’evento di input. Lo stato pubblico permette alla QA di osservare la prova senza assegnare punteggi.

## Premi e salvataggi

Ogni prima medaglia paga60/80/110crediti. Un oro diretto paga250crediti, recuperando anche i due traguardi inferiori; il massimo delle tre prove è750crediti. Ripetere una medaglia aggiorna solo l’eventuale record e non paga di nuovo. Nessuna stella di campionato viene attribuita.

Il ricambio diventa disponibile gratuitamente per tutte le vetture della scuderia, comprese quelle sbloccate in futuro. Non viene montato automaticamente. Il pulsante sul risultato apre la categoria e il pezzo esatti nel garage. Se il pezzo era già acquistato, il premio non rimborsa una seconda volta il suo prezzo. Gli assetti di ogni vettura restano indipendenti.

Le medaglie sono conservate in `trials52` nel profilo esistente. La scrittura del premio è atomica: se lo storage fallisce, crediti e sblocco non cambiano e si può ritentare. I risultati incompleti, interrotti o non validi non assegnano premi.

## Interfaccia e interruzioni

Dialogo responsive, comandi tattili e barra spaziatrice, obiettivi e istruzioni visibili. Il renderer3D della gara si ferma mentre il laboratorio è aperto; anche il film della home si interrompe. Cambio scheda, perdita del focus o un’interruzione del frame oltre300ms annullano il tentativo: una pagina sospesa non può maturare un premio. Chiudere il laboratorio non riavvia una gara in pausa. Nessun movimento decorativo con preferenza di movimento ridotto; il movimento necessario alle prove resta visibile.

## Verifica

`tests/trials52.test.js` copre falsa partenza, tre fasce di reazione, distanza di arresto a30/60/120Hz, portali e tre errori, interruzione, premi unici, proprietà del ricambio su auto future, persistenza e fallimento dello storage. Il browser probe `scripts/qa-trials52.cjs` usa input reali e osserva lo stato per temporizzare le azioni: non assegna punteggi né inietta premi. Non rappresenta una prova di difficoltà con giocatori umani.

Metodo: specifica ridotta adattata dal workflow `game-design-skill / upstream-workflow-quick-design.md` alle regole e all’architettura già presenti nel progetto. Valori e ricompense sono proposte implementate per questa release, non soglie tratte da ricerche.
