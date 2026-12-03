# Slot 08 · Effetti di aderenza e contatto 41

La perdita di aderenza ha un breve accento sulla ruota posteriore esterna: un piccolo sbuffo e due particelle di gomma al primo slittamento laterale. Il fumo continuo e le tracce restano proporzionati allo slittamento reale. Non vengono aggiunte forze, scossoni della camera o incidenti casuali.

Le ruote sollevano piccoli ventagli di gocce e foschia quando incontrano acqua effettiva. L'effetto legge `track.rainWater.wetnessAt(distance,lane)` e `depthAt(...)`, oltre alle chiazze d'acqua già presenti. Con il modello d'accumulo disponibile, il semplice cambio di meteo non crea spruzzi su una pista ancora asciutta. Olio e ghiaccio non vengono scambiati per acqua. La traiettoria delle gocce è balistica e termina al primo contatto con il piano di lancio.

Gli effetti d'urto iniziano al contatto fisico, non al distacco dell'auto dal binario. La simulazione registra punto, velocità normale, materiale e parte del corpo che ha colpito. Le scintille richiedono un sottoscocca esposto contro metallo o pavimentazione dura; scocca, gomma, terra e contatti privi di materiale conosciuto non producono scintille. I contatti lievi hanno intensità minore. Le schegge di plastica e gomma ruotano, rimbalzano e svaniscono; la nube sull'asfalto è più leggera della polvere sul terreno. La durata del recupero e le forze fisiche restano invariate.

I frammenti WebGL e Canvas2D condividono risposta al contatto e curve di volo. Il profilo di base usato dal progetto After Effects rimane invariato; il gioco estende la prima caduta quando il contatto avviene su un guardrail sopra il terreno.

## Budget e ciclo di vita

- 128 sbuffi e 320 tracce pneumatici, come nella versione precedente.
- 80 istanze condivise per gocce e piccoli residui di gomma; un solo draw call aggiuntivo quando attive, nessuno quando il pool è vuoto.
- Otto emettitori d'urto con sette frammenti e dieci scintille ciascuno, già predisposti prima della gara.
- Geometrie, attributi colore e materiali esistono prima della compilazione dei materiali. Le emissioni riutilizzano i pool.
- Pausa e delta zero congelano gli effetti; reset e distruzione liberano stato e risorse. Movimento ridotto elimina particelle e urti senza riprodurre contatti vecchi alla riattivazione.

## Verifica

Passano 25 controlli mirati: metadati generati da cadute reali e guardrail, esclusione delle scintille su plastica/terra, contatti ripetuti, pausa, reset, disposizione delle risorse, acqua accumulata, capacità dei pool, traiettorie a 30/60/120 Hz e parità dei frammenti Canvas2D.

La scena di prova WebGL usa la vettura del gioco e pose diagnostiche predisposte per slittamento, acqua e impatto. Zero errori JavaScript/shader; 12 programmi compilati prima e dopo tutti gli effetti. Il test isolato di otto vetture che emettono acqua misura 0,318 ms medi e 0,700 ms massimi per aggiornamento effetti più rendering, sul computer host. Non è un benchmark del gioco completo o di un telefono fisico. [Dati e condizioni](cinematic41-effects.json).

```sh
node --test tests/cinematic41.test.js tests/smoke-crash.test.js tests/impact-animation.test.js tests/course-conditions.test.js
npm run dev
node scripts/qa-cinematic41.mjs
```

Il probe usa Playwright già installato; `PLAYWRIGHT_MODULE` permette di indicarne il percorso senza installare dipendenze. `SLOT08_URL` sceglie il server e `QA_SCREENSHOTS` la cartella delle tre immagini diagnostiche.
