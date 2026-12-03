# Grandi mondi 45 — 3 dicembre 2026

Questa versione parte da `a4dcbc0` e segue tre richieste: eliminare la dominante azzurra della pista, rendere le auto più vive e riconoscibili, dare alle gare nuovi luoghi e obiettivi di guida.

## Colori e materiali

Il carbonio è un dielettrico neutro sotto resina. Solo la componente di luce ambientale del materiale viene attenuata e desaturata: i riflessi locali delle vetture conservano il colore. La vernice usa una finitura unica, con pigmento più saturo e clearcoat meno esteso. L'esposizione della gara è moderata senza cambiare la luminosità del panorama. Nessun nuovo passaggio grafico per queste correzioni. [Valori, confronti framebuffer e limiti](MATERIALS45.md).

La luce lunare usa un rimbalzo neutro più forte e un sole più alto per conservare la leggibilità delle vernici in ombra; lo sfondo spaziale resta quello del render. Non aggiunge luci né passate rispetto al profilo precedente.

La risoluzione mobile parte ancora in modo conservativo, ma risale più rapidamente quando misura margine stabile. Nei clock simulati a 60 e 120 Hz supera l'88% entro otto secondi e raggiunge il massimo entro tredici; sovraccarico CPU o fotogrammi mancati impediscono la risalita. Non aumenta il budget massimo e conserva la riduzione rapida sotto carico. Le auto non devono restare alla risoluzione iniziale per una parte eccessiva delle gare brevi.

## Cinque avventure

| Mondo | Percorso | Contesto |
| --- | --- | --- |
| Cameretta Turbo | Ponte basso, due chicane, quattro corsie | Pavimento in legno, giochi, libri, trenino; ambiente asciutto |
| Giardino Segreto | Esse concatenate e galleria della serra | Vasi, fiori, annaffiatoio, panca; meteo esterno |
| Marea Sprint | Salto da 1,15 m, soglia 135 km/h, ritorno tecnico | Spiaggia, conchiglie, barca e boe; acqua solo dove motivata |
| Orbita 08 | Loop verticale e doppia chicane | Rover, habitat e pannelli solari; regolite e assenza di precipitazioni |
| Abissi di Vetro | Spirale in discesa di 2,5 m e ritorno in salita | Osservatorio asciutto sotto cupola, acquari, coralli e pesci all'esterno |

La home mostra le cinque scelte, libere da sblocchi. I record hanno identità distinte; le avventure non alterano medaglie e sblocchi della campagna. Il menu normalizza selezione, meteo ammesso e percorso. Il pulsante finale passa al mondo successivo. Sono disponibili collegamenti diretti tramite `?mondo=playroom`, `garden`, `seaside`, `orbital` e `underwater`.

Oggetti e fondali renderizzati hanno sorgenti Blender modificabili. I panorami master sono 4096 × 2048, le copie mobile 2048 × 1024. Le copie mobile riducono la memoria del panorama; il buffer del gioco resta governato dal profilo grafico adattivo. Il caricamento attende modelli, scenografia e shader prima della partenza; richieste superate vengono smaltite e un errore può essere ritentato.

Le panoramiche hanno terreno continuo oltre il percorso, senza bordo rettangolare o ingrandimento del suolo fotografico del panorama. Il mare incontra una riva irregolare e non si sovrappone alla sabbia sotto la pista. [Controllo visivo nei cinque mondi](playground45-perimeter.webp).

## Guida e condizioni

Le azioni premiate richiedono sorpassi completati senza contatto o derapate realmente recuperate. Una stessa macchina non può essere ripassata all'infinito per accumulare punti. Pausa, uscita e contatto hanno regole esplicite; il pagamento finale è limitato e idempotente. Il sistema non aggiunge accelerazioni artificiali. [Regole e simulazioni](SKILLRUN45.md).

I rivali dei cinque mondi hanno coefficienti progressivi `.94`, `.97`, `.99`, `1`, `1.015` applicati alla difficoltà scelta. Non dipendono dalla posizione del giocatore. La campagna mantiene i suoi avversari. Nella simulazione con pilota automatico prudente a `.98` e componenti di serie, le posizioni sono 1ª, 3ª, 7ª, 7ª e 8ª: questi numeri verificano la progressione, non prevedono il risultato di una persona.

Le regole ambientali sono condivise da meteo, depositi e particelle. Neve, ghiaccio e acqua evitano scambi, coperture, tratti invertiti e salti. L'olio viene lasciato dietro una vettura realmente in movimento. I record con condizioni modificate usano una nuova chiave, conservando quelli precedenti. [Dettagli e limiti fisici](ENVIRONMENT45.md).

## Verifiche

- Suite generale: **364/364 test** superati. Le regressioni aggiunte successivamente sono verificate separatamente.
- Materiali: 21 controlli mirati, prova GPU asciutto/bagnato e palette, senza errori shader. Queste pose congelate non misurano il frame rate.
- Dieci gare dei nuovi mondi completano tre giri con auto di serie, guida assistita e imprevisti; cinque simulazioni di guida più veloce verificano azioni e bonus effettivi.
- Il controllo delle condizioni copre 896 zone su 100 tappe e quattro condizioni meteo, senza intersezioni vietate con scambi e coperture.
- Risoluzione e frequenza: 14 controlli mirati, inclusi risalita del dettaglio, ritorno sotto carico, display a 30/60/120 Hz e indipendenza della velocità fisica dal rendering.
- Integrazione finale: 33/33 controlli mirati sui sette file della release. Camera: quattro viste di guida nei cinque mondi, verticale/orizzontale a 30/60/120 Hz simulati, compresi salto, loop e uscita.
- Browser: cinque avventure aperte dalle card reali, caricamento 0–100, gas e cambio corsia multitouch, pausa/menu, garage e ritorno in gara. Zero errori JavaScript o richieste fallite; nessun overflow a 320/390/844 px. [Report dei flussi](worlds45-checks.json).
- Errore 503 imposto su entrambi i formati del modello: la gara non parte con oggetti mancanti; Riprova completa il caricamento con una sola scenografia. [Report del recupero](loading45-checks.json).
- Sul circuito di confronto, v44 e v45 raggiungono 60,00 fps e 1774 × 3840, con otto auto e audio. Massimo intervallo 16,8 ms, zero intervalli oltre 50 ms nella finestra di dieci secondi; CPU render media 2,09 → 2,25 ms. La v45 raggiunge il massimo dettaglio dopo 8,73 s dall'avvio dell'osservazione dopo il loader. Il tempo corrispondente della v44 non era registrato. [Misure e metodo](performance45-checks.json).

Anche Orbita 08, con loop e scenografia definitiva, mantiene 60,00 fps nel campione isolato, 1774 × 3840 e zero intervalli oltre 50 ms; CPU render media 1,86 ms, massimo dettaglio dopo 8,66 s. Queste misure non includono il costo degli screenshot.

L’HTML autonomo finale è stato aperto da file con la rete del browser disabilitata: tutti i cinque mondi, caricamento 0–100, gas/corsia multitouch, pausa/menu e garage → gara superati, senza richieste HTTP o errori. Il file misura 94.439.251 byte; hash e controlli sono nel [report offline](offline45-checks.json).

Le misure browser usano Chrome e la GPU del computer, anche quando il viewport è mobile. Non sono prove su un iPhone fisico: 4K/120 rimane il limite del profilo adattivo, non una frequenza garantita su ogni telefono. Il divertimento richiede inoltre una prova umana; le simulazioni verificano percorribilità, competizione e regole.
