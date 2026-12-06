# Slot08 49 — scegliere il passaggio, conservare l’auto

La gara deve offrire decisioni leggibili: scegliere uno scambio prima di un imbuto, mantenere il ritmo nel ramo singolo, decidere quanto rischiare prima di danneggiare l’auto. Gli avversari usano le stesse collisioni e la stessa regola dei box.

## Percorsi

`routes49` descrive un tratto fisico: le corsie logiche 0/1 confluiscono nello stesso binario, così come 2/3. Le identità restano persistenti; nessuna auto riceve metri, giri o spostamenti istantanei. Le derivate della confluenza entrano nella metrica e nella curvatura usate dalla fisica. Gli ingombri delle auto continuano a collidere. L’AI riconosce le due corsie fisiche e considera il traffico.

Nei tratti lunghi, le due corsie si separano in due rami monocorsia e poi si ricongiungono. Le carreggiate, i conduttori, le barriere e le viste di compatibilità seguono la stessa trasformazione. Gli scambi e gli imprevisti casuali restano fuori dalle confluenze. Giardino e paddock introducono questa separazione; gli altri mondi possono avere un imbuto più breve. La cameretta conserva il suo percorso compatto.

## Danni e servizio

Tre uscite serie richiedono un passaggio ai box. Rimbalzi ripetuti dello stesso incidente non contano come nuovi danni. La riparazione dura cinque secondi di simulazione; pausa e menu fermano il conteggio. L’ingresso e l’uscita occupano spazio reale e richiedono tempo aggiuntivo. La regola vale anche per gli avversari. I dettagli della coda e dell’arrivo sono verificati nei test `pit-stop49`.

## Officina

I modelli Blender distinguono sei categorie meccaniche e sette famiglie per categoria, con gli stessi 31 stati funzionali compatibili con i salvataggi. L’interfaccia confronta il pezzo montato con quello successivo; il guadagno percentuale è calcolato dalla stessa configurazione usata dalla fisica. La prova non acquista. Il pulsante Monta mostra il prezzo e applica il livello successivo.

Le miniature di meccanica vengono disegnate dal modello reale e conservate in cache. Il catalogo rende le righe visibili, caricando quelle successive durante lo scorrimento. Le immagini di riserva mostrano la stessa famiglia e lo stesso livello.

## Suono

Il motore resta una sintesi originale di rotore, commutatore, ingranaggi e contatti. La revisione riduce l’ordine dominante del commutatore, il volume del fischio degli ingranaggi e la componente acuta degli urti. Il confronto Web Audio usa gli stessi input: accelerazione, rilascio, derapata, tunnel, otto auto, urti e pausa. `audio49/measurements.json` riporta misure del segnale, non un giudizio di ascolto.

## Accettazione

- Tutti i circuiti mantengono giri chiusi, scambi raggiungibili e accesso ai box.
- Le confluenze coincidono tra fisica, guida visibile e barriere; nessun attraversamento tra auto sovrapposte.
- Una sosta ripara in 5.000 secondi anche a 30/60/120 aggiornamenti al secondo.
- I nuovi ambienti sono percorsi giocabili con oggetti 3D attraversati dalla pista.
- Nessun componente o ricompensa precedente viene perso durante un aggiornamento.
- Le verifiche Chrome con viewport mobile non equivalgono a una misura su iPhone fisico; 4K e 120 fps restano obiettivi adattivi, non prestazioni garantite.
