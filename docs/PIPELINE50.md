# Introduzione della scuderia 50

La GT-08 Club effettivamente usata dal gioco è stata importata in Blender, con la stessa geometria e gli adesivi della flotta50. Il banco, le ruote e l’illuminazione sono salvati nel master `assets/studio50/GT0-beauty-master.blend`, con risorse incorporate. Il render è a1920×1080.

Il progetto `motion/studio50/SLOT08-NewCareer50.aep` contiene la composizione **SLOT08 50 — Nuova scuderia**: quattro secondi a30fps, con un lento avvicinamento e riposizionamento della scena renderizzata. È un movimento sul render, non un filmato3D della macchina in marcia. La composizione precedente è conservata; il gioco riproduce solo il nuovo export.

After Effects ha esportato120 fotogrammi H.264. Il file web viene ricompresso in H.264/yuv420p con fast-start e senza audio; il poster deriva dal primo fotogramma. Inizio, centro e fine vengono decodificati dal video esportato per controllare immagine e inquadratura. Il player mantiene riproduzione singola, stop all’uscita dalla home e rispetto del movimento ridotto.

Questi asset non sono dichiarati4K. I modelli utilizzano le basi e le attribuzioni riportate in [FLEET50.md](FLEET50.md). Higgsfield non è stato usato per generare la flotta o questo filmato.

Il master MP4 viene rimuxato senza metadati di percorso locale: i pacchetti video compressi hanno lo stesso hash prima e dopo. Il progetto AE editabile conserva i riferimenti alle risorse di lavoro; per aprirlo altrove può essere necessario ricollegare `assets/studio50/GT0-beauty.png`.
