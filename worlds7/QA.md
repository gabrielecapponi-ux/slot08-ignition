# Worlds 7.0 — verifica del 29 novembre 2026

## Controlli automatici

La suite Node: **125 test superati su 125**, inclusi camera, terreno, fisica, imprevisti, rendering geometrico, input, audio, progresso e asset. Build statica e standalone ricostruiti con tutte le nuove risorse incorporate.

## Verifica nel browser

Chrome locale, contesti isolati senza modificare il profilo del browser dell’utente. Viewport 390×844, 844×390, 1440×900/1000; modalità singola e tre piloti locali. SCAMBIO sopra ACCELERA, pulsanti dentro lo schermo. Forest/coast/alpine e incidenti ispezionati in `docs/qa-v7/`.

Gare su server locale e standalone file:// avviate con input reali: nessun errore JS, due incidenti osservati per prova, zone acqua/olio/vento presenti, zero campioni con P1 fuori inquadratura. Camera misurata sul centro realmente trasformato del modello; errore prossimo alla precisione numerica dopo l’aggiornamento della matrice camera. La prova non equivale a verifica su un telefono fisico o su tutti i browser.

## Blender

Blender 5.2.1 LTS locale in background, render Cycles CPU ispezionati, export GLB e reimport dei sei root. `assets/realism-metrics.json`, `assets/REALISM_PROVENANCE.md`, `assets/realism-car-preview.png`. Master modificabile conservato. Nessun acquisto di asset.

## Texture fotografiche

Quattro mappe JPG originali da 1024×1024, diffuse e normali, scaricate da Poly Haven con licenza CC0: Leafy Grass e Aerial Beach 01. Totale 3.039.703 byte, hash verificati; fonti e autori in `assets/terrain/README.md` e `sources.json`. I file sono locali e incorporati nello standalone.

## After Effects

Bridge dell’app verificato, composizione dedicata da 256×256 a 24 fps creata con keyframe e salvata in `motion/SLOT08-Impact.aep`. Sedici fotogrammi esportati e ispezionati; atlante 4×4 usato nelle scene di incidente. Export raw con alfa conservato; `scripts/pack-impact.py` rifiuta i frame privi di trasparenza. Corretta e ricontrollata in browser la precedente conversione RGB che produceva riquadri neri.

## Limiti e distribuzione

La resa è più naturale e dettagliata ma resta stilizzata. La simulazione resta arcade: nessun urto auto-auto o deformazione permanente della carrozzeria. Gli imprevisti modificano aderenza, velocità e instabilità. Le ruote delle varianti acquistabili preesistenti restano statiche; le quattro ruote della GT stock sono animate. La verifica del 29 novembre è stata eseguita sulla build locale. Il 1 dicembre 2026 la suite completa è stata rieseguita: 125/125 test superati. La versione 7.0 viene distribuita dal branch main nella sottocartella worlds7/ di GitHub Pages, come edizione autonoma. La home conserva Club Championship 36.1.

Lo storico della precedente verifica è `docs/QA_WORLDS6.md`.
