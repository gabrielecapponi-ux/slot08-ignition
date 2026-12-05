# Ricambi e immagini di studio47

Il catalogo contiene **246 assemblaggi reali: 186 livelli meccanici (6 sistemi × 31) e 60 ricambi esterni (6 categorie × 10)**. Le forme e gli agganci della40 restano compatibili con le nove carrozzerie46. Nessun GLB di gara, pivot, dimensione o prezzo è stato cambiato da questo intervento.

## Diagnosi e correzioni

Il riflesso bianco identico per tutti i materiali smorzava il rame e rendeva la gomma lucida. `part-bench.js` ora illumina i metalli con un riflesso colorato dal materiale, distingue roughness e pigmento e usa le normali originali. La vernice della carrozzeria nell'anteprima segue il colore scelto senza modificare il materiale condiviso.

Il raster macro non gestiva l'opacità: ora ordina le superfici trasparenti, le confronta con la profondità delle parti opache e assegna ogni bordo condiviso a un solo triangolo, evitando una doppia banda scura lungo le diagonali. Una lieve occlusione di profondità rende più leggibili le cavità; le coppie opposte di campioni cancellano la pendenza di un piano ed escludono lo sfondo. È una tecnica per anteprime ferme, non un renderer fisicamente completo. Il percorso raster della gara resta invariato.

La macro del freno aveva un difetto indipendente dai materiali: le quattro pinze erano mostrate nelle posizioni delle ruote, diluendo la scheda su una grande area vuota. Sul banco le quattro pinze vengono soltanto traslate accanto alla scheda, mantenendo scala e forme originali; un testo spiega la disposizione. **Nell'auto rimangono nelle posizioni di montaggio reali.** Al livello20 la copertura aumenta da2.311 a28.510 pixel sul medesimo canvas400×260. Confronto: [prima](parts47-brake-before.png), [dopo](parts47-brake-after.png).

La pulizia di `SoftwareGarage` raccoglie geometrie e materiali temporanei in insiemi, così una risorsa condivisa da più oggetti viene eliminata una sola volta. I buffer del kit e della flotta non vengono eliminati dai consumatori.

## Prove e costo

- `tests/garage-materials47.test.js`: 6 prove su rame/gomma, trasparenze e diagonali, occlusione, tutti i 31 freni, vernice scelta e proprietà delle risorse.
- `tests/garage43.test.js`: 9 prove, incluse 54 anteprime stock e tutti i 246 ricambi, recupero asset, fallback e cicli di riapertura.
- I due test macro di `tests/workshop40.test.js`: unicità visiva di tutti i 60 esterni e 186 stati meccanici, differenze fra livelli e nessuna eliminazione del kit condiviso.
- Totale mirato: **17/17 passati**. La suite generale e la QA browser appartengono all'integrazione principale.

[Report riproducibile](parts47-render-report.json): 246/246 immagini uniche, tutte con pixel effettivi e margine dal bordo; 0 geometrie condivise eliminate. Mediana 3,957 ms e p95 7,394 ms a 256×192 in questa esecuzione CPU locale. Queste misure non sono un benchmark Safari o della gara.

Nessun contesto WebGL aggiuntivo, texture GPU o draw call in gara. Rimangono un buffer RGBA e uno Float32 di profondità per la macro: 8 byte/pixel, circa 4,69 MiB al limite 960×640, più vertici/facce del modello. Il costo dell'occlusione è limitato a quattro coppie di campioni e si paga durante la generazione della miniatura, non a ogni frame di gara. La cache UI esistente resta limitata a 24 miniature.

I sei atlanti meccanici di emergenza sono stati rigenerati dagli stessi 186 stati meccanici:126.054 byte complessivi, stesse dimensioni 768×288 e memoria decodificata. `preview-reference.js` usa la query 47 per invalidare la cache. Restano immagini esatte del livello scelto quando Canvas2D o il kit non sono disponibili.

## Blender, Studio3D e compositing

`blender/parts47_hero.py` importa il GT realmente distribuito (`assets/fleet-0.glb`) e `MECH_motor_20` dal kit40. Produce i due soggetti su trasparenza, più un passaggio ombra opzionale. Conserva il master `assets/studio47/studio47-master.blend`. Sono aggiunti soltanto per il render: grana microscopica degli pneumatici, bevel fini del telaio motore, filo di rame e terminali in silicone originali, supporto ceramico arancio. Questi dettagli non vengono dichiarati come nuovi buffer del gioco.

`blender/compose_studio47.py` riapre il banco realmente creato nel servizio Higgsfield Studio3D e scaricato in `assets/studio47/higgsfield-paddock.blend`. Appende soltanto le due collezioni dei modelli, senza duplicare camera, banco o luci. Le tre luci vengono convertite in softbox rettangolari stretti; il cobalto della vernice hero ha una frazione metallica moderata (.5), coat .22 ed esposizione −.60 per conservare il pigmento nell'ambiente chiaro. Questa finitura della scena promozionale non modifica la scelta colore o il materiale della gara.

Il master completo `assets/studio47/studio47-complete.blend` calcola in Cycles a 64 campioni le ombre e i riflessi sul vero banco della scena. Blender 5.2.1 LTS, Metal locale; nessun render concorrente al benchmark del gioco. Camera comune: posizione(.72,−1.05,.82)m, target(0,0,.55)m, lente 60 mm, sensore 36 mm. Piano del banco z=.50m. Il GT ha il punto inferiore a z=.49999997m; il supporto motore tocca z=.50m.

Consegne:

| File in `assets/studio47/` | Uso |
| --- | --- |
| `menu-hero.png` | Master 1920×1080 per After Effects, scena completa |
| `menu-hero.webp` | Stesso render 1920×1080, 99.936 byte per l'interfaccia |
| `gt46-aligned.png`, `motor20-aligned.png` | PNG RGBA 1920×1080, camera e posizione comuni |
| `gt46-hero.png`, `motor20-hero.png` | PNG RGBA 1600×1100, soggetti isolati con margini |
| `contact-shadow.png` | Ombra separata della prima scena neutra; il beauty finale contiene già ombre coerenti |
| `studio47-master.blend` | Soggetti originali e dettagli, modificabile |
| `studio47-complete.blend` | Banco Studio3D più modelli reali e luci finali, modificabile |
| `render-manifest.json`, `composition-manifest.json` | Provenienza, hash degli input e parametri |

Il master completo è stato riaperto in una nuova esecuzione Blender: 164 oggetti, una sola radice GT, una sola radice motore, un banco, tre luci, camera e quote corrette. [Verifica master](studio47-readback.json). I quattro PNG dei soggetti hanno alfa 0–255 e nessun bordo tagliato. [Verifica immagini](studio47-image-checks.json).

Questi sono render dei modelli originali, non fotografie di oggetti esistenti. La macro software conserva la geometria a budget mobile, mentre il render promozionale aggiunge dettagli di superficie dichiarati. Il montaggio e l'export After Effects sono documentati nella pipeline principale.

## Riproduzione

```sh
node --test tests/garage-materials47.test.js tests/garage43.test.js
node --test --test-name-pattern='macro|each mechanism' tests/workshop40.test.js
node scripts/probe-parts47.mjs
node scripts/build-garage-references.mjs
blender -b -P blender/parts47_hero.py -- preview CPU
blender -b -P blender/parts47_hero.py -- final METAL
blender -b -P blender/compose_studio47.py -- preview CPU
blender -b -P blender/compose_studio47.py -- final METAL
blender -b -P blender/verify_studio47.py
```

La copia WebP del PNG finale usa Pillow, qualità 90, metodo 6. Le fonti Studio3D vengono preservate e non sovrascritte dalla composizione locale.
