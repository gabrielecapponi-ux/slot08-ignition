# Garage42 — anteprime e ricambi leggibili

La Scuderia conserva l'auto3D grande e le viste orbitabili. Nei reparti Meccanica e Ricambi l'elemento selezionato occupa invece il banco principale, su fondo chiaro: il catalogo è visibile subito nel pannello scorrevole. **Vedi auto / Vedi ricambio** passa fra componente e modello installato; acquisto o montaggio rimangono accanto al banco e non coprono le miniature.

## Diagnosi verificata

- L'atlante esterno40 era corretto (11 colonne ×7 righe); il CSS successivo ritagliava ogni ricambio in un cerchio e riduceva il contrasto. Rimossi ritaglio e oscuramento.
- Le sei miniature meccaniche usavano sempre i campioni al livello20 dell'ultima riga dell'atlante, anche con una macchina al livello0. Ora ogni immagine è rasterizzata dal medesimo GLB che viene installato, al livello effettivamente montato o in anteprima.
- La voce Automatico usava l'immagine del modello di serie indipendentemente da auto e potenziamenti. Ora mostra effectiveParts della configurazione automatica della macchina selezionata.
- Le auto dell'atlante originale occupavano solo86px e le bloccate venivano quasi desaturate. Le nuove card hanno immagini rettangolari più grandi, a colori, con stato e mondo di sblocco separati dal nome.
- Il grande titolo decorativo e la macro dentro al pannello spingevano il catalogo sotto la prima schermata. La macro è ora esterna al pannello, il titolo è compatto e i contenuti restano scorrevoli.
- L'opacità del nuovo menu ready oscurava anche il canvas sotto il garage. Il garage è escluso dall'oscuramento.

## Geometria, acquisti e risorse

Nessun modello originale sostituito: 9auto, 60ricambi esterni, 31livelli per ciascuna delle6famiglie meccaniche provengono dai file già presenti. Gli atlanti Blender esistenti sono preservati; non sono state create icone generiche o immagini inventate.

La macro e le miniature di livello usano part-bench.js e il software rasterizer con geometrie/materiali reali. La macro si adatta al rettangolo disponibile, fino a960×640pixel. La cache delle miniature riusa al massimo24canvas da256×192: 4,5MiB di pixel, senza copiare o disporre i buffer condivisi dei modelli. Non servono texture aggiuntive scaricate dalla rete o un secondo contesto WebGL.

Workshop chiama renderer.setGarageMacro(flag): il renderer3D aggiorna lo sfondo necessario e ferma l'animazione nascosta quando si osserva il ricambio. Il ritorno all'auto riattiva la vista normale; il rettangolo #orbit-pad continua a guidare l'inquadratura.

L'anteprima non modifica proprietà o crediti. Il montaggio acquistato usa gli stessi metodi Profile.equip/upgrade e viene conservato nel salvataggio per la gara. Auto bloccate: anteprima consentita, selezione di guida invariata.

## Verifiche

- 3test nuovi in tests/garage42.test.js: pixel realmente diversi ai livelli0/1/30, Automatico derivato dai potenziamenti invece del ricambio manuale, riuso/cache limitata e nessun dispose di geometrie condivise.
- 6test workshop40 già presenti superati:246assemblaggi,60ricambi su9auto,31livelli×6famiglie, montaggio e persistenza.
- Chrome mobile con DPR2:320×568,390×844,430×932 portrait e844×390 landscape, Scuderia/Meccanica/Alettoni in ciascuno. Nessun erroreconsole/404, nessun overflow orizzontale, nessun pulsante visibile sotto44×44pixel. Testo primario almeno14px e secondario12px; gli stati brevi possono usare11px.
- Flusso reale: anteprima auto bloccata senza cambiare auto in pista; motoreLv1 in anteprima gratuita; acquisto motore0→1 e alettone3, saldo2000→1805CR; chiusura e riapertura mantengono entrambi gli acquisti.

[Misure e stato finale](garage42/checks.json) · [Meccanica320](garage42/mechanics-320.png) · [Meccanica390](garage42/mechanics-390.png) · [Scuderia390](garage42/fleet-390.png) · [Ricambi320](garage42/parts-320.png) · [Ricambi landscape](garage42/parts-landscape.png)

Il controllo di questa modifica riguarda layout e flusso del garage; non certifica120fps o risoluzione4K, verificati separatamente dal renderer42. I primi screenshot sono stati eseguiti durante una breve sovrapposizione con un'altra sessione: nessun valoreFPS di quel giro viene utilizzato.

## Riproduzione

Eseguire node --test tests/garage42.test.js. Con il server locale sulla4173, PLAYWRIGHT_MODULE=/percorso/node_modules/playwright node scripts/qa-garage42.cjs verifica quattro viewport, anteprime e acquisti in un profilo browser isolato; SLOT08_URL permette di cambiare l'indirizzo. Le immagini del probe vengono scritte in /tmp/slot08-42-final-*.png. Le prove non modificano il profilo del browser dell'utente.

File principali: src/ui/workshop.js, src/ui/garage42.css. Markup e link stylesheet coordinati in index.html; macro3D collegata tramite l'API Scene3D42 del relativo autore. Nessuna modifica a prezzi, progressione o fisica.
