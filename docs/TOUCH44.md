# Comandi touch 44 — 3 dicembre 2026

Su iPhone la pressione prolungata sull'etichetta dell'acceleratore poteva selezionare il testo e aprire i comandi nativi, tra cui Traduci. La versione 43 aveva `user-select:none` sul pulsante e annullava `contextmenu`, ma mancavano le proprietà WebKit sui discendenti e la protezione del gesto iniziale.

## Correzione

- Canvas e HUD di gara applicano `-webkit-user-select:none`, `user-select:none` e `-webkit-touch-callout:none`. Pulsanti di guida e relativi figli mantengono `touch-action:none`.
- Un listener `touchstart` non passivo annulla il comportamento predefinito solo sulle superfici di guida attive. Copre anche `selectstart`, `contextmenu` e `dragstart`.
- Il gas rimane gestito dai Pointer Events, inclusi cattura, rilascio, cancellazione e perdita della cattura. Il touchstart non preme una seconda volta e non modifica il funzionamento dell'interruttore.
- Menu e dialoghi non ricevono il blocco touch. Tastiera e attivazioni assistive con `click.detail === 0` restano disponibili. I listener vengono rimossi con il controller.
- La versione 44 aggiorna gli URL di moduli e CSS per evitare dipendenze obsolete nella cache. Il comando `npm run standalone` incorpora la stessa correzione nel file autonomo.

Apple documenta la selezione nativa durante la pressione prolungata e l'uso di `-webkit-user-select` in [Preparing Your Web Content for iPad](https://developer.apple.com/library/archive/technotes/tn2010/tn2262/_index.html). La distinzione fra selezione, callout e gesture touch è discussa dagli sviluppatori WebKit in [bug 231161](https://bugs.webkit.org/show_bug.cgi?id=231161); quel problema storico della lente risulta risolto e non viene assunto come un difetto corrente di tutte le versioni di iOS.

## Verifiche

`node --test tests/input-controls.test.js tests/input-touch44.test.js tests/mobile-ui42.test.js`: **8/8 test superati**. Coprono guardie di stato, piloti inattivi, canvas multiplayer, rilascio/cancellazione, interruttore con click assente o presente, cambio corsia con gas premuto, accessibilità, pulizia dei listener e pausa dei pannelli.

`scripts/qa-touch44.cjs` usa touch attendibili di Chrome a 390 × 844: pressione di 1,7 secondi sull'etichetta, due dita per gas/scambio, dito spostato fuori dal pulsante, rilascio e cancellazione, pausa/ripresa e ritorno al menu. Controlla gli stili dei discendenti, selezione vuota, movimento dell'auto, eventi cancellabili e assenza di errori. In Chrome `touch-action:none` può rendere il touch non cancellabile: il ramo cancellabile viene verificato separatamente senza attribuirgli lo stato di gesto attendibile.

I report [sorgenti locali](touch44-local.json) e [HTML autonomo](touch44-offline.json) registrano gli esiti. La verifica del file autonomo richiede zero richieste HTTP. Build statica e HTML autonomo rigenerati.

Queste prove non usano un iPhone fisico: l'assenza del menu nativo Traduci deve essere confermata sul dispositivo dell'utente. Il fix riguarda il gioco principale, non la precedente edizione Worlds 7.

## Aprire la versione aggiornata

Sul telefono aprire [Slot 08 versione 44](https://gabrielecapponi-ux.github.io/slot08-ignition/?v=44). Una copia già scaricata resta invariata: va sostituita con una generata dai nuovi sorgenti. L'anteprima dell'app File non equivale al browser usato per le verifiche.
