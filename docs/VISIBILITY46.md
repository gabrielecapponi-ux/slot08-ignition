# Profondità reale e HUD compatto — 46

L'auto veniva ridisegnata sopra la scena dopo `renderer.clearDepth()`. Nei loop e nei passaggi sovrapposti questo rendeva visibile la carrozzeria attraverso il carbonio, pur con materiali e profondità individuali corretti.

Ora il player viene disegnato nel normale passaggio della scena: ponte, loop, guardrail e rivali lo possono coprire secondo la geometria reale. Eliminati il secondo passaggio `carPass`, la relativa compilazione preventiva e i layer dedicati. Camera e fisica non sono state modificate; la minimappa esistente resta disponibile quando la pista nasconde l'auto. Nessuna sagoma aggiunta, nessun raycast per frame.

I riflessi delle auto conservano il loro passaggio e il proprio depth test. Il rendering dell'officina con AO resta invariato. La rimozione non introduce risorse da smaltire e non sposta il player tra scene.

La telemetria superiore passa da tre pannelli alti circa 52–56 px a tre letture su una riga di 30 px. Restano giro, tempo e posizione; il pulsante pausa conserva una superficie di 44×44 px. La scritta Tempo resta accessibile nel DOM, anche se visivamente il formato del cronometro è sufficiente. Nessun dato di gara viene rimosso. Comandi gas/corsia e pannello Dati e camera mantengono le loro posizioni.

Un sorpasso pulito appena confermato da `SkillRun.last.kind === 'pass'` produce inoltre un accento di 620 ms: due sottili luci sui bordi laterali, limitate alla fascia 30–66% dell'altezza. Non modifica camera, FOV, punteggio o fisica e non usa l'area superiore. È un solo nodo decorativo con animazione di opacità, senza timer o RAF aggiuntivi. La pausa congela l'animazione; incidente, nuova gara, menu, distruzione dell'HUD e preferenza movimento ridotto la cancellano. Eventi vecchi, normali messaggi, derapate e giri puliti non la attivano.

## Verifica

- 20 test CPU camera/preparazione/profondità passati, incluse quattro viste a 30/60/120 Hz sui cinque mondi e i reali salti Seaside.
- Prova GPU su mesh vere: in Orbital Chase il carbonio interrompe il raggio a 1,847 m, prima dell'auto a 2,603 m. Prima della correzione tutti i 121 pixel centrali cambiavano togliendo il player (differenza massima 179/255); dopo, nessun pixel cambia. La copertura è quindi reale.
- Stesso confronto nella spirale Underwater, con camera diagnostica dall'alto: 121 pixel cambiati prima, zero dopo. Nessun errore shader o JavaScript.
- 12 casi di layout HTML/CSS reale con gioco e GPU disabilitati: gara, countdown e tre piloti locali a 320×568, 390×844, 844×390 e 1440×900. Verificati numeri lunghi, assenza di overflow, pausa di almeno 44 px e corsia sopra acceleratore.
- 12 test observer SkillRun/feedback/pannelli passati: incluso sorpasso reale simulato fino alla conferma, evento ripetuto, pausa/ripresa, movimento ridotto, incidente, reset e rimozione del nodo. L'accento è successivo alle catture HUD qui allegate e non è stato ancora acquisito in una prova visiva GPU.

I dati compatti sono in [visibility46-checks.json](visibility46-checks.json). Le catture [prima](visibility46-loop-before.png) e [dopo](visibility46-loop-after.png) mostrano la stessa posizione del loop; l'HUD è documentato in [portrait](hud46-mobile.png) e [landscape](hud46-landscape.png).

Le prove usano Chrome e la GPU del computer, non un iPhone fisico. Il confronto pixel esclude temporaneamente i riflessi per isolare il depth buffer; le immagini HUD usano il normale rendering con riflessi. Non è un benchmark FPS, né una verifica con screen reader. Le catture precedono il distinto aggiornamento delle livree 46.

Per ripetere le prove, con il server locale attivo:

```sh
node --test tests/visibility46.test.js tests/webgl-preparation.test.js tests/camera43.test.js tests/camera45.test.js
node --test tests/pass-accent46.test.js tests/skill-run45.test.js tests/mobile-ui42.test.js
PLAYWRIGHT_MODULE=/percorso/playwright/index.js QA_EXPECT_OCCLUSION=1 node scripts/qa-visibility46.cjs
PLAYWRIGHT_MODULE=/percorso/playwright/index.js node scripts/qa-hud46.cjs
```
