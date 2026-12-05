# Obiettivo di gara e ricambi — versione 47

**Tipo:** piccola aggiunta a SkillRun e audit dei ricambi. **Data:** 5 dicembre 2026. **Autorità:** `session.js`, `skill-run.js`, `profile.js`, `setup.js`, `part-effects.js` e catalogo `workshop.js`. La fisica 46 e la licenza da sei piste / diciotto stelle restano la base.

## Proposta approvata

Ogni circuito propone una sfida personale, leggibile prima del via e durante la corsa: un sorpasso pulito, due derapate riprese oppure un giro pulito. Le piste iniziali e la Cameretta propongono il giro pulito. L'obiettivo offre un traguardo anche quando il podio è lontano; il suo effetto sul divertimento richiede una prova umana, non è dimostrato dalle simulazioni.

## Regole

- Un solo obiettivo, deterministico per identità del circuito. Riprovare, cambiare auto, assistenza, difficoltà o meteo non cambia obiettivo né genera una nuova ricompensa. Una geometria di campagna scelta in Grand Prix condivide la conquista della stessa pista.
- Il progresso legge i contatori convalidati di `SkillRun`: nessuna nuova approssimazione di sorpassi o sbandate. Una deriva vale dopo il recupero; un rivale vale una volta; contatti e uscite invalidano le azioni come nella versione 46.
- Premio: **40 CR**, soltanto dopo i tre giri e il traguardo, alla prima conquista di quel circuito. La conquista è salvata nel profilo. Le gare successive possono ripetere la sfida, mostrando «già conquistato», senza un secondo bonus.
- Il bonus non cambia punti, stelle, criteri di promozione o forze delle macchine. I normali premi gara restano quelli esistenti. Abbandono, qualifica, tutorial, Time Trial, eliminazione e multiplayer locale non pagano il nuovo premio.
- Stato: obiettivo attivo → completato nella gara → premio assegnato al traguardo. Il reset crea un nuovo tentativo; la pausa non accumula progresso. L'importazione dei vecchi salvataggi aggiunge solo un contenitore di conquiste vuoto.

## Audit completato

Il catalogo contiene 186 stati meccanici (sei categorie × livelli 0–30, compreso il livello base) e 60 varianti esterne acquistabili. Motore, gomme/magneti, freno, spazzole, rapporti e fondo devono produrre un effetto reale a ogni incremento. Cinque categorie esterne hanno coefficienti già applicati in gara; le dieci luci sono personalizzazione visiva e devono essere dichiarate tali. «Automatico» segue l'aspetto dei livelli meccanici, senza sommare di nascosto un secondo bonus esterno.

## Integrazione e accettazione

Il nuovo modulo osserva SkillRun dopo collisioni e avanzamento giri. `session.challenge` espone chiave, tipo, testo, obiettivo, progresso e completamento. `profile.hasChallenge(key)` espone la conquista persistente all'interfaccia. Il risultato finale espone `challenge` e `challengeBonus`; il profilo decide il pagamento e lo salva insieme al premio gara.

Verificati: identità stabile e non duplicabile fra modalità; nessun premio anticipato o ripetuto; caricamento vecchi dati; tutte le transizioni dei 246 stati/varianti e le descrizioni; obiettivi ottenibili in gare realmente simulate; pausa e risultati equivalenti a 30/60/120 Hz. Non viene aggiunto lavoro GPU.

**Metodo applicato:** struttura ridotta del workflow Quick Design della skill `game-design-skill`, adattata ai moduli JavaScript e alla richiesta già autorizzata. Questa spec è il documento del piccolo sistema, non un nuovo GDD generale. I risultati sotto sono evidenza tecnica; non sostituiscono una prova umana del divertimento.


## Effetti dichiarati e realmente applicati

I coefficienti della versione 46 sono conservati. L'audit simula ogni incremento meccanico: accelerazione e distanza effettiva per motore, spazzole, rapporti e fondo; distanza di arresto per il freno; margine laterale in curva per gomme/magneti. Nessuno dei 180 acquisti meccanici è un livello senza effetto.

| Categoria | Effetto sul parametro di gara | Valore a livello 30 |
|---|---|---:|
|Motore|spinta +6% e regime massimo +3,4% per livello|+180% / +102%|
|Gomme e magneti|tenuta +2,7% per livello|+81%|
|Freno motore|decelerazione al rilascio, forza +8% per livello|+240%|
|Spazzole|spinta +2,2% per livello|+66%|
|Pignone e corona|regime massimo +1,8% per livello|+54%|
|Fondo aerodinamico|resistenza divisa per `1 + .035 × livello`|−51,22% resistenza|

Sono variazioni dei parametri, non promesse di un identico miglioramento del tempo sul giro: velocità terminale, curve e frenata emergono dalla simulazione.

| Esterno selezionato | Per variante numerica | Limite variante 10 |
|---|---|---|
|Cerchi e pneumatici|+0,5% tenuta|+5%|
|Alettone|+0,6% tenuta **e** +0,3% resistenza|+6% / +3%|
|Cofano e aspirazione|+0,25% spinta|+2,5%|
|Kit aerodinamico|−0,6% resistenza|−6%|
|Scarichi|+0,2% regime massimo|+2%|
|Luci|personalizzazione luminosa|nessuna modifica della guida|

I bonus delle categorie agiscono sugli stessi parametri usati da `RaceSession`. Cerchi 10 e ala 10 sommano +11% tenuta; ala 10 con aero 10 lascia una resistenza complessiva −3%. «Automatico» segue la forma dei livelli meccanici e non aggiunge una seconda prestazione nascosta. L'ala di serie resta di serie. La descrizione del regime massimo non viene confusa con una garanzia sulla velocità effettiva. Acquisto, salvataggio, caricamento e montaggio in gara delle sei categorie sono verificati; la resa dei modelli è documentata separatamente in `PARTS47.md`.

L'audit ha trovato e corretto un confronto scorretto dei record: prima cofano, kit aerodinamico, scarichi e tuning diversi condividevano la stessa chiave. Il nuovo segmento `parts47` include i cinque esterni funzionali e il tuning attivo; luci, vernice, decal e abitacolo rimangono equivalenti. Un tuning ancora bloccato sotto motore 20 non divide i record. Il prefisso fisico resta `physics46`; i vecchi tempi restano salvati, senza essere confrontati con configurazioni diverse.

## API finale

- `session.challenge`: `enabled`, `key`, `kind`, `label`, `hint`, `target`, `progress`, `complete`, `reward`.
- `RaceChallenge.update(skillRun, active)`: legge i contatori; restituisce `true` solo alla prima transizione al completamento. `RaceSession` emette allora `{type:'challenge', challenge:snapshot}` una volta nella gara. Nessun credito viene assegnato dall'evento.
- `profile.hasChallenge(key)`: storia delle conquiste, separata dal tentativo corrente. Le chiavi accettate sono soltanto 122: 100 campagna/Grand Prix, 15 libere, cinque mondi e due circuiti stunt. Valore massimo dell'intero bonus aggiunto: 4.880 CR, conquistati su circuiti distinti.
- `session.reward.challenge` e `challengeBonus`: risultato del tentativo e pagamento effettivo. `claimed` indica la conquista salvata; `credits` è 40 soltanto al primo traguardo riuscito, altrimenti 0.
- `describePart(key, variant)` usa gli stessi tassi di `partMultipliers(appearance)` applicati in gara. Luci e opzione automatica sono dichiarate esplicitamente.

Lo stato nuovo occupa un oggetto per gara e al massimo 122 booleani nel profilo. L'aggiornamento legge un numero, senza timer esterni o allocazioni periodiche. Lo snapshot viene creato soltanto al completamento.

## Verifiche e simulazioni

50 test mirati passano: `parts47`, `race-challenge47`, `skill-run45`, `progression46`, `stories`, `driving46`, `rivalry`. Comprendono tutte le 180 transizioni meccaniche e le 60 varianti esterne; recupero della deriva, finale osservato prima del pagamento, evento singolo, pausa/reset, salvataggi precedenti, chiavi bounded, ricompensa ripetuta, modalità escluse e conservazione della licenza 46.

```sh
node --test tests/parts47.test.js tests/race-challenge47.test.js tests/skill-run45.test.js tests/progression46.test.js tests/stories.test.js tests/driving46.test.js tests/rivalry.test.js
node scripts/qa-play47.mjs
```

Cinque regressioni aggiuntive in `result47.test.js` verificano le transizioni dell'interfaccia senza browser: risultato con obiettivo seguito da gara locale o tutorial; scelta di un nuovo circuito durante la preparazione automatica Arcade; avvio automatico ordinario ancora funzionante; HUD in pausa che distingue progresso, conquista persistente e modalità escluse. Il test esegue le funzioni originali di `main.js` in una VM con DOM minimo e `RaceSession`/`Profile` reali; l'HUD esegue il proprio `render`, usando gli ID effettivi di `index.html`. Non misura layout, focus visivo o prestazioni del browser.

`node --test tests/result47.test.js tests/race-challenge47.test.js`: **11/11 passati**, inclusa la regressione già esistente dello snapshot evento, che resta invariato dopo reset. Una controprova su copia temporanea, rimuovendo soltanto le due correzioni di `main.js`, fa fallire esattamente i tre casi attesi (locale, tutorial e scelta pista); timer ordinario e HUD restano verdi. Il sorgente applicativo non viene modificato dalla controprova. Le cinque nuove verifiche si aggiungono alle 50 sopra, senza ripetere le simulazioni fisiche.

[Le 16 gare simulate](play47-simulation.json) usano stock Club, seed 47, tre giri, sette rivali, asciutto, imprevisti deterministici e 120 Hz. Il pilota sintetico preciso usa pace 0,99/reazione 0,05 s e normali strategie di corsia. Tutte le gare finiscono con zero uscite. Il pilota preciso centra 8/8 obiettivi; l'assistenza prudente centra 3/8, gli obiettivi di giro pulito. Quindi la sfida non viene assegnata automaticamente al semplice utilizzo dell'assistenza.

| Circuito | Obiettivo | Pilota preciso: risultato / tempo | Progresso convalidato |
|---|---|---|---|
|Cameretta|un giro pulito|1° / 80,950 s|3 giri puliti|
|Giardino|un sorpasso pulito|2° / 116,742 s|2 sorpassi|
|Mare|due derapate riprese|3° / 109,400 s|6 derapate|
|Orbita|un giro pulito|7° / 99,750 s|3 giri puliti|
|Abissi|due derapate riprese|7° / 89,992 s|9 derapate|
|Campagna 0|un giro pulito|2° / 189,975 s|3 giri puliti|
|Campagna 1|un sorpasso pulito|2° / 183,858 s|1 sorpasso|
|Campagna 2|due derapate riprese|1° / 262,050 s|9 derapate|

Ogni prova usa un profilo nuovo per misurare la prima conquista. I test separati verificano che ricaricare il profilo e ripetere la gara, anche in un'altra modalità equivalente, paghi zero bonus aggiuntivo. Nessuna misura FPS o GPU è stata eseguita per questo sistema. La fisica, gli imprevisti, il numero di giri e gli avversari non sono stati facilitati per far riuscire le prove.
