# Produzione Paddock 47

Direzione: officina da competizione luminosa, ceramica chiara e alluminio satinato, cobalto e arancio come accenti. Le vetture e i ricambi rappresentati sono quelli installati nel gioco. L'obiettivo AAA guida la cura di composizione, materiali, interazione e verifica; non costituisce una certificazione di fotorealismo o prestazioni universali.

## Scena comune

Studio 3D Higgsfield ospita il nuovo progetto privato «SLOT08 47 — Paddock e banco officina». Costruzione geometrica originale, scala in metri, senza noleggio GPU. Blender locale conserva e rende i modelli reali, il compositing e l'animazione di presentazione sono montati in After Effects.

Passaporto: ENV_bench e ENV_wall come supporto e sfondo; armadi e attrezzi di dettaglio sul piano posteriore, centro libero per HERO_GT. Camera a (0.72,-1.05,0.82), target (0,0,0.55), 60 mm, sensore36 mm, 1920×1080; piano a z0.50, auto a(+0.16,0,0.50). Area sinistra tranquilla, immagini ritagliabili senza testo incorporato. Base ceramica#eef2f4, struttura#17232c, cobalto#1260d6, arancio#f4491f, segnaletica#f8ce35.

Luce principale ampia dall'alto a sinistra, riempimento neutro più debole e bordo motivato dalle lampade dell'officina. I metalli riflettono sorgenti ampie mantenendo colore e geometria; nessuna emissione sulle carrozzerie. Una breve rivelazione porta al fotogramma finale fermo. Testo, navigazione e acquisti rimangono HTML interattivo, con movimento ridotto e video sospeso quando non visibile.

Accettazione: contatto ruote/piano, auto riconoscibile e intera, motore originale distinto, nessuna texture mancante, miniature leggibili a 320px, fonti editabili, export realmente verificato. Immagini e scene generate non vengono descritte come fotografie di prodotti reali.

## Produzione verificata

- Studio3D: [progetto modificabile](https://higgsfield.ai/3d-jutsu/8e33723e-6fde-487e-9aea-f9a9a7a5ca10), revisione 2. Anteprima 960×540 ispezionata; `.blend` e GLB scaricati. La scena online contiene l’officina; le auto effettive vengono aggiunte nella composizione Blender locale.
- Blender 5.2.1: camera condivisa, Cycles, 64 campioni, GT46 e MECH_motor_20. Ombre e riflessi calcolati sul piano della scena; render finale 1920×1080. Softbox rettangolari e vernice moderatamente metallica conservano il cobalto nel solo hero. Microdettagli aggiunti sono dichiarati nel manifest. Il gioco mantiene i propri modelli e materiali di gara.
- After Effects 27.0x78: composizione `SLOT08 47 — Paddock reveal`, 4 s, 30 fps. Due coppie di keyframe fanno arretrare dolcemente il render dal 103,5% al 100%, con il fotogramma finale corrispondente al poster. È un movimento 2D sul render 3D, non un’animazione della mesh.
- Export reale ProRes 1920×1080, 120 fotogrammi, verificato con ffprobe. Primo tentativo nella sessione AE senza composizione attiva ha restituito un contenitore vuoto: scartato. Dopo aver aperto la composizione nel viewer, render PNG e filmato sono riusciti. Il tentativo aerender isolato rimasto inattivo è stato terminato; non è il file distribuito.
- Copia H.264 yuv420p con faststart, CRF22: 513653 byte. Poster WebP: 99936 byte. Fotogrammi 0/54/119 decodificati dal file effettivo e ispezionati; nessun bordo vuoto o ritaglio di auto/motore. Il filmato non ha audio.

Sorgenti: `blender/studio47_blockout.py`, `studio47_detail.py`, `parts47_hero.py`, `compose_studio47.py`; master in `assets/studio47/`; progetto `motion/studio47/SLOT08-Paddock47.aep`. Il backup della precedente sessione AE rimane locale e non viene pubblicato. Il master ProRes è rigenerabile dal progetto; la distribuzione usa soltanto WebP e MP4.

Per esportare: aprire il progetto AE, attivare la composizione Paddock reveal, renderizzare 4 s a 30 fps con Alta qualità, quindi codificare il video con `ffmpeg -i menu-reveal-final.mov -map 0:v:0 -an -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -movflags +faststart menu-reveal.mp4`. La qualità effettiva del menu è 1080p, non un master 4K ingrandito.
