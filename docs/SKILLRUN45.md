# SLOT08 · Guida in serie, versione 45

**Tipo:** piccolo sistema aggiunto. **Data:** 3 dicembre 2026. **Autorità:** `session.js`, `profile.js` e i segnali reali del motore fisico. Il gioco aveva già un premio per il giro senza uscite; questa aggiunta rende leggibili anche sorpassi puliti e derapate riprese. La proposta è dare un obiettivo breve durante la gara, mantenendo utile il traguardo anche quando non si vince. Il divertimento resta da verificare con giocatori: le prove sotto sono simulazioni.

## Regole

| Azione osservata | Punti base | Condizione |
|---|---:|---|
|Sorpasso pulito|20|Rivale in movimento da davanti a dietro, distacco oltre 45 cm mantenuto per 450 ms, senza contatti o rientri. Lo stesso rivale vale una sola volta nella gara.|
|Derapata ripresa|10|Almeno 350 ms di sbandata moderata in curva, più di 60 cm percorsi, poi 250 ms di recupero con pattino ancora inserito. Una volta per curva, massimo tre volte per giro.|
|Giro pulito|30|Giro interamente osservato senza uscite né contatti.|

Le azioni entro 12 s costruiscono una serie, da 1 a 5. Il moltiplicatore è `1 + .25*(serie-1)`, quindi massimo 2; un contatto o un’uscita interrompe la serie e invalida il giro pulito. La pausa congela il tempo della gara. Il punteggio non cambia motore, grip, posizione, input o velocità di nessuna macchina.

Il premio finale è `min(60, floor(punti/5))` crediti. Si incassa solo dopo un traguardo valido, con almeno un giro completato; abbandonare non paga. `finish()` conserva lo stesso risultato e la protezione `Profile.rewarded` già esistente impedisce un secondo pagamento della stessa griglia. Il tetto limita sia le serie molto lunghe sia le ripetizioni intenzionali; i premi già esistenti per posizione e giri puliti restano separati. Ripetere una gara completa continua a dare il normale premio del gioco.

## Integrazione

- `new SkillRun(track,{enabled,onEvent})` all’inizio della gara. Configurazioni in `SKILL_RULES`, nello stesso modulo: è la convenzione dati JavaScript del progetto.
- `update(dt,{player,cars,elapsed,active})` dopo collisioni e avanzamento giri, prima dell’evento finale. Attivo solo nella gara effettiva, non qualifica o tutorial. I modi supportati sono campagna, gara, Grand Prix, Masone, Riviera e i cinque nuovi mondi.
- `last` contiene `{type:'skill',kind,label,chain,points,total,credits,time}`; l’HUD mostra brevemente il feedback senza un pannello che copra la pista. `points` e `chain` sono leggibili separatamente.
- `finish(player)` restituisce `{points,credits,passes,drifts,cleanLaps,bestChain}`. Il profilo aggiunge i crediti una volta sola e mostra il dettaglio nel risultato.

Stato limitato alla gara: una voce per rivale, tre sezioni di derapata per giro, nessun timer esterno, nessuna nuova risorsa grafica. I dati del giocatore vengono soltanto letti.

## Osservazioni nelle gare reali simulate

Dati: [skillrun45-simulation.json](skillrun45-simulation.json). Club, seed 45, asciutto, tre giri, motore fisico 120 Hz; il player è un driver sintetico prudente a target 0,98 senza assistenza e senza tattiche di corsia. Non è una misura del comportamento di un giocatore umano.

Dopo la progressione specifica dei nuovi mondi (rivali × 0,94/0,97/0,99/1/1,015), senza modificare la campagna:

| Mondo | Posizione | Tempo | Uscite | Sorpassi premiati | Derapate riprese | Punti | Bonus |
|---|---:|---:|---:|---:|---:|---:|---:|
|Cameretta|1°|81,450 s|0|1|0|118|23 CR|
|Giardino|3°|117,525 s|0|2|6|277|55 CR|
|Mare|7°|110,283 s|0|3|6|276|55 CR|
|Orbita|7°|98,842 s|0|0|8|250|50 CR|
|Abissi|8°|91,708 s|0|0|3|93|18 CR|

Il pilota arriva sempre al traguardo e riceve azioni di guida realmente osservate, anche quando chiude nelle ultime posizioni. Le prove precedenti con assistenza prudente producevano soprattutto 2–3 giri puliti e 12–18 CR. Prima dei coefficienti dei mondi, aumentando la precisione del driver da 0,98 a 1,00 si osservavano 6–9 derapate recuperate su quattro mondi e miglioravano diversi piazzamenti; un kit medio riduceva i tempi ma aggiornava anche i rivali, come previsto dalle gare a meccanica uguale. I confronti preliminari sono conservati nel JSON e distinti dalla configurazione finale.

## Accettazione

47/47 test mirati superati: `skill-run45`, `environment45`, `course-conditions`, `inspection-weather`, `smoke-crash`, `cinematic41`, `expedition`, `racecraft43`.

Le prove dedicate coprono sorpassi senza contatto, ripassaggi non ripetibili, avversari incidentati, recupero obbligatorio della derapata, limite per curva/giro, pausa, giro sporco, scadenza serie, premio finale/idempotenza e lo stesso risultato a 30/60/120 Hz. Le gare simulate verificano anche l’integrazione con `RaceSession` e il pagamento singolo attraverso `Profile`.

**Metodo applicato:** struttura ridotta del [workflow Quick Design](/Users/gabrielecapponi/.codex/skills/game-design-skill/references/upstream-workflow-quick-design.md), adattata alla richiesta già autorizzata e ai moduli/dati presenti nel progetto. Non esiste un GDD separato per questa meccanica; questo documento ne definisce regole e limiti.
