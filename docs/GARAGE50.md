# Garage 50

## Direzione dell'interfaccia

La priorità è riconoscere la macchina che si guiderà e capire che cosa si sta comprando. L'auto rimane il soggetto principale; la navigazione presenta tre attività: **Le tue auto**, **Prestazioni**, **Personalizza**. I reparti estetici compaiono solo dentro Personalizza.

- Colori: banco `#edf2f5`, pannelli `#ffffff`, testo `#213544`, selezione `#075ce5`, accento gara `#ff4c29`, conferma `#19b787`.
- Carattere: Slot Sans già incluso, titoli compatti; descrizioni e prezzi allineati a sinistra.
- Desktop: auto a sinistra, catalogo a destra. Telefono: auto sopra, catalogo sotto, una sola area di scorrimento. Nome dell'auto effettivamente selezionata sempre nell'intestazione.
- Il gesto deve corrispondere al risultato: toccare una macchina disponibile la seleziona. Una macchina bloccata mostra chiaramente che è solo un'anteprima.
- Le animazioni rispondono alla scelta di un reparto o al montaggio; rispettano il movimento ridotto.

```
Nome auto                         Crediti / Chiudi
In gara: nome effettivo
Le tue auto | Prestazioni | Personalizza
       automobile reale nella vista 3D
            comandi della visuale
       catalogo del reparto selezionato
```

La revisione elimina la riga di dieci reparti come ingresso principale: nascondeva l'azione essenziale su mobile. Non aggiunge un altro livello di statistiche. Le schede meccaniche conservano il confronto fra componente montato e prossimo livello, il beneficio e il prezzo.

## Identità dell'auto

La selezione aggiorna profilo e sessione insieme. Alla chiusura del garage viene applicato l'assetto della stessa auto. Anche l'avvio da un collegamento diretto inizializza il telaio dal profilo salvato.

Il caricatore non sostituisce più una carrozzeria mancante con l'auto 0. Se un modello della griglia non arriva, la partenza si ferma con **Riprova**; il tentativo successivo ripete solo le richieste fallite. Questo protegge l'identità della vettura anche con una connessione interrotta.

## Verifica

I test `garage50.test.js` esercitano la selezione reale, l'anteprima bloccata e il passaggio garage→sessione. Le prove browser usano profili locali di test e interazioni reali con le schede; l'accesso diagnostico legge l'identità della geometria renderizzata e non sceglie la macchina al posto dell'interfaccia.

| Evidenza | Esito e copertura |
| --- | --- |
| [Identità e primo controllo layout](qa50-garage/identity-and-initial-layout.json) | Le nove auto selezionate conservano telaio, colore, assetto e geometria esatta fra garage e gara. Il collegamento diretto `?mondo=arcade` conserva l'Hypercar selezionata. Nessun errore JavaScript; il successivo controllo layout si interrompe con `hidden navigation`. Il rapporto iniziale non è quindi un collaudo interamente passato. |
| [Controllo layout conclusivo](qa50-garage/layout-final.json) | Dopo la correzione, 12/12 combinazioni passate: tre sezioni a 320×568, 568×320, 844×390 e 1440×900. Navigazione e chiusura dentro il viewport, nessuna eccedenza orizzontale, catalogo utilizzabile; verificata anche la visibilità del primo colore senza scorrere oltre le intestazioni. Nessun errore JavaScript. |
| [Integrazione dell'interfaccia](qa50-garage/integration-checks.json) | Nove controlli registrati: film di 4 s riprodotto una volta e fermato in garage; anteprima gratuita con confronto assetto; dodici miniature visibili renderizzate; acquisto di un'ala e persistenza dopo ricarica; pausa dell'accento di sorpasso; gara e macro del garage nel renderer 2D. Nessun errore JavaScript. |

Il controllo del sorpasso nell'ultima riga usa un evento diagnostico dichiarato: verifica animazione, pausa e mancata intercettazione dei tocchi, non certifica un sorpasso ottenuto guidando. Il renderer 2D è richiesto esplicitamente con `renderer=2d`; è stata verificata la risposta al gas. Queste prove funzionali non sono benchmark FPS.

Le nove identità non diventano diciotto prove contando separatamente garage e gara. La ripetizione dell'Hypercar nel controllo layout non aggiunge una decima auto; i due layout parziali del primo tentativo non si sommano ai dodici conclusivi.

## Anteprime dei componenti originali

Le nuove lenti sottili risultavano quasi invisibili nell'inquadratura laterale della coppia di fari. La macro ora inquadra una lente reale frontalmente, con la carrozzeria sottostante e un'etichetta esplicita. Il riflettore condiviso con altre finiture non determina più lo zoom. Gli splitter sottili dei prototipi sono riconosciuti e osservati maggiormente dall'alto. Se il modello non contiene un'appendice separata, viene mostrata la vettura esatta con la spiegazione «integrato» o «senza alettone separato».

Il gruppo mirato `garage43`, `garage42`, `garage-materials47`, `workshop49` e `inspection-weather` passa 26/26 controlli. `garage43` usa il kit49 di produzione: tutte le 54 anteprime originali superano 400 pixel a 160×120 (minimo 527); le 60 varianti manuali e i 186 livelli meccanici restano renderizzati. Una prova aggiuntiva cambia temporaneamente solo il materiale della lente: la differenza di 266–1.519 pixel dimostra che la lente è visibile, oltre al contesto della carrozzeria. Questi sono controlli mirati, non un totale da aggiungere nuovamente alla suite generale.

## Immagini conservate

- Auto selezionate con i propri ricambi automatici: [Berlinetta S, livelli 7](qa50-garage/berlinetta4-garage.jpg), [Hypercar 09, livelli 11](qa50-garage/hyper8-garage.jpg) e [stessa Hypercar in gara](qa50-garage/hyper8-race.jpg). Sono catture del passaggio d'identità a 390×844, precedenti alla sola correzione conclusiva del layout.
- Layout finale: [Personalizza a 320×568](qa50-garage/layout-320-paint.jpg), [Prestazioni a 568×320](qa50-garage/layout-568-mechanics.jpg), [Le tue auto a 844×390](qa50-garage/layout-844-fleet.jpg), [Personalizza a 1440×900](qa50-garage/layout-1440-paint.jpg).
- Flussi: [confronto assetto](qa50-garage/upgrade-comparison.png), [acquisto](qa50-garage/purchase.png), [macro nel garage 2D](qa50-garage/fallback-garage.png).
- [Nove fari originali](qa50-garage/stock-lights-cpu.png): tavola diagnostica raster CPU, non schermata del gioco completo.
